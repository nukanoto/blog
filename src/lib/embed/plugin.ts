/** URL だけの段落を、リンクカードか埋め込みプレーヤーにする Sätteri プラグイン。 */
import { defineMdastPlugin } from "satteri";
import { fetchPage, fetchSpeakerDeck, fetchTweet, type PageInfo, type Player, type Tweet } from "./fetch";
import { classifyUrl, standaloneUrl } from "./url";

/** `data.hName` で任意の要素になる mdast ノード。文字列は変換時にエスケープされる */
type Node =
  | { type: "text"; value: string }
  | { type: "embed"; data: { hName: string; hProperties: Record<string, string | boolean> }; children: Node[] };

const element = (hName: string, hProperties: Record<string, string | boolean>, ...children: Node[]): Node => ({
  type: "embed",
  data: { hName, hProperties },
  children,
});
const text = (value: string): Node => ({ type: "text", value });

const image = (className: string, src: string): Node =>
  element("img", { className, src, alt: "", loading: "lazy", decoding: "async", referrerPolicy: "no-referrer" });

export function card(url: string, page: PageInfo = {}): Node {
  const site = page.siteName ?? new URL(url).hostname;
  return element(
    "a",
    { "data-embed": "card", href: url },
    element(
      "span",
      { className: "card-body" },
      element("span", { className: "card-title" }, text(page.title ?? url)),
      ...(page.description ? [element("span", { className: "card-description" }, text(page.description))] : []),
      element(
        "span",
        { className: "card-site" },
        ...(page.icon ? [image("card-icon", page.icon)] : []),
        element("span", {}, text(site)),
      ),
    ),
    ...(page.image ? [image("card-image", page.image)] : []),
  );
}

function frame(kind: "youtube" | "speakerdeck", { src, title, width, height }: Player): Node {
  return element(
    "div",
    { "data-embed": kind },
    element("iframe", {
      src,
      title,
      style: `aspect-ratio: ${width} / ${height}`,
      loading: "lazy",
      referrerPolicy: "strict-origin-when-cross-origin",
      allow: "fullscreen; encrypted-media; picture-in-picture",
      allowFullScreen: true,
    }),
  );
}

/** 記事を開いたときに X のスクリプトが置き換える（src/scripts/article.ts） */
function tweet(href: string, { text: body, author }: Tweet): Node {
  return element(
    "div",
    { "data-embed": "tweet" },
    element(
      "blockquote",
      { className: "twitter-tweet", "data-dnt": "true", "data-align": "center" },
      element("p", {}, text(body)),
      element("a", { href }, text(`${author} のポスト`)),
    ),
  );
}

async function build(url: string): Promise<Node> {
  const target = classifyUrl(url);
  if (target.kind === "youtube") {
    return frame("youtube", { src: target.src, title: "YouTube の動画", width: 16, height: 9 });
  }
  try {
    if (target.kind === "speakerdeck") return frame("speakerdeck", await fetchSpeakerDeck(url));
    if (target.kind === "tweet") return tweet(target.href, await fetchTweet(target.href));
    return card(url, await fetchPage(url));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[embed] ${url} の情報を取得できませんでした: ${reason}`);
    return card(url);
  }
}

// 同じ URL は 1 回だけ取得する
const cache = new Map<string, Promise<Node>>();

// 行はファイルごとに必要なので、プラグインは変換のたびに作る
export const embedPlugin = () => {
  let lines: string[] | undefined;
  return defineMdastPlugin({
    name: "embed",
    options: { position: true },
    async paragraph(node, context) {
      if (context.parent(node)?.type !== "root") return;
      lines ??= context.source.split("\n");
      const url = standaloneUrl(node, lines);
      if (!url) return;
      let result = cache.get(url);
      if (!result) cache.set(url, (result = build(url)));
      context.replaceNode(node, (await result) as never);
    },
  });
};
