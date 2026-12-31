import { collapseWhitespace, decodeEntities, stripHtml } from "../html";
import { httpUrl } from "../url";

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export interface PageInfo {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  icon?: string;
}

export interface Player {
  src: string;
  title: string;
  width: number;
  height: number;
}

const MAX_BYTES = 2_000_000;
const TAG = /<(meta|link|title)\b((?:[^>"']|"[^"]*"|'[^']*')*)>(?:([^<]*)<\/title>)?/gi;
const ATTRIBUTE = /([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g;

const clean = (value: string | undefined): string | undefined =>
  value === undefined ? undefined : collapseWhitespace(decodeEntities(value)) || undefined;

/** HTML の OGP などを読む。相対 URL は `base` を基準にする。 */
export function parsePage(html: string, base: string): PageInfo {
  // コメントやスクリプト内の文字列をタグとして読まない
  const source = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, "");
  const meta = new Map<string, string>();
  let title: string | undefined;
  let icon: string | undefined;

  for (const [, tag = "", rawAttributes = "", text] of source.matchAll(TAG)) {
    const attributes: Record<string, string> = {};
    for (const [, name = "", double, single, bare] of rawAttributes.matchAll(ATTRIBUTE)) {
      attributes[name.toLowerCase()] = double ?? single ?? bare ?? "";
    }
    if (tag.toLowerCase() === "title") {
      title ??= clean(text);
    } else if (tag.toLowerCase() === "meta") {
      const key = (attributes.property ?? attributes.name)?.toLowerCase();
      const content = clean(attributes.content);
      if (key && content && !meta.has(key)) meta.set(key, content);
    } else if (attributes.rel?.toLowerCase().split(/\s+/).includes("icon")) {
      icon ??= httpUrl(clean(attributes.href), base);
    }
  }

  return {
    title: meta.get("og:title") ?? title,
    description: meta.get("og:description") ?? meta.get("description"),
    image: httpUrl(meta.get("og:image"), base),
    siteName: meta.get("og:site_name"),
    icon,
  };
}

async function request(url: string, fetcher: Fetcher): Promise<Response> {
  const response = await fetcher(url, {
    signal: AbortSignal.timeout(10_000),
    headers: { "user-agent": "Mozilla/5.0 (compatible; link-card-bot)", accept: "text/html,application/json" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

/** 先頭から `MAX_BYTES` までを、ページの文字コードで読む */
async function readHtml(response: Response): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    chunks.push(chunk);
    size += chunk.length;
    if (size >= MAX_BYTES) break;
  }
  const bytes = Buffer.concat(chunks);
  const charset = (response.headers.get("content-type") + bytes.subarray(0, 2048).toString("latin1")).match(
    /charset\s*=\s*["']?([\w-]+)/i,
  )?.[1];
  try {
    return new TextDecoder(charset ?? "utf-8").decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

export async function fetchPage(url: string, fetcher: Fetcher = fetch): Promise<PageInfo> {
  const response = await request(url, fetcher);
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("html")) throw new Error(`HTML ではありません (${type})`);
  return parsePage(await readHtml(response), response.url || url);
}

/** Speaker Deck のプレーヤーの URL はページの URL から作れないので oEmbed で調べる */
export async function fetchSpeakerDeck(url: string, fetcher: Fetcher = fetch): Promise<Player> {
  const response = await request(`https://speakerdeck.com/oembed.json?url=${encodeURIComponent(url)}`, fetcher);
  const data = (await response.json()) as { title?: unknown; html?: unknown; width?: unknown; height?: unknown };
  const src = String(data.html).match(/src="(https:\/\/speakerdeck\.com\/player\/[0-9a-f]+)"/)?.[1];
  if (!src) throw new Error("プレーヤーの URL が見つかりません");
  return {
    src,
    title: typeof data.title === "string" ? data.title : "Speaker Deck",
    width: Number(data.width) || 16,
    height: Number(data.height) || 9,
  };
}

export interface Tweet {
  text: string;
  author: string;
}

/** X のポストの本文。スクリプトが動かないときに表示する分をビルド時に取っておく */
export async function fetchTweet(href: string, fetcher: Fetcher = fetch): Promise<Tweet> {
  const response = await request(`https://publish.x.com/oembed?omit_script=1&url=${encodeURIComponent(href)}`, fetcher);
  const data = (await response.json()) as { author_name?: unknown; html?: unknown };
  const body = String(data.html).match(/<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1];
  const text = body && collapseWhitespace(stripHtml(body));
  if (!text || typeof data.author_name !== "string") throw new Error("ポストの本文が見つかりません");
  return { text, author: data.author_name };
}
