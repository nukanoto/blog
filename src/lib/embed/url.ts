/** 埋め込みにする URL の判別。Markdown の変換と抜粋の生成で同じ判定を使う。 */
import { httpUrl } from "../url";

interface Positioned {
  position?: { start: { line: number }; end: { line: number } } | undefined;
}

/**
 * 段落が URL だけの 1 行なら、その URL を返す。`[テキスト](URL)` は対象外。
 * GFM の自動リンクは末尾の `_` などを落とすので、ノードではなく元の行を見る。
 */
export function standaloneUrl(paragraph: Positioned, lines: string[]): string | undefined {
  const { position } = paragraph;
  if (!position || position.start.line !== position.end.line) return undefined;
  const line = (lines[position.start.line - 1] ?? "").trim().replace(/^<(.*)>$/, "$1");
  return /^https?:\/\/[^\s<>"。、）」]+$/i.test(line) ? httpUrl(line) : undefined;
}

export type EmbedTarget =
  | { kind: "youtube"; src: string }
  | { kind: "speakerdeck" }
  | { kind: "tweet"; href: string }
  | { kind: "card" };

/** `90` `90s` `1m30s` のような開始位置を秒にする */
function seconds(value: string | null): number {
  const match = value?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!match) return 0;
  const [, h = 0, m = 0, s = 0] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

export function classifyUrl(value: string): EmbedTarget {
  const url = new URL(value);
  const host = url.hostname.replace(/^(www|m)\./, "");
  let video: string | null | undefined;
  if (host === "youtu.be") video = url.pathname.slice(1);
  else if (host === "youtube.com" && url.pathname === "/watch") video = url.searchParams.get("v");

  if (video && /^[\w-]{11}$/.test(video)) {
    const start = seconds(url.searchParams.get("t"));
    return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${video}${start ? `?start=${start}` : ""}` };
  }
  // /ユーザー/スライド の形だけがスライドのページ
  if (host === "speakerdeck.com" && /^\/(?!player\/)[^/]+\/[^/]+\/?$/.test(url.pathname)) {
    return { kind: "speakerdeck" };
  }
  const tweet = url.pathname.match(/^\/(\w+)\/status\/(\d+)\/?$/);
  if (tweet && (host === "x.com" || host === "twitter.com" || host === "mobile.twitter.com")) {
    // 共有時に付くクエリは落とす
    return { kind: "tweet", href: `https://twitter.com/${tweet[1]}/status/${tweet[2]}` };
  }
  return { kind: "card" };
}
