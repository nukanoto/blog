import { XMLParser } from "fast-xml-parser";
import { collapseWhitespace, stripHtml } from "../html";
import { httpUrl } from "../url";

export interface FeedEntry {
  title: string;
  url: string;
  date: Date;
  description: string;
  thumbnail?: string;
}

type Node = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  // 説明文にエスケープされた HTML を含むフィードは実体参照が多くなる
  processEntities: { enabled: true, maxTotalExpansions: 1_000_000, maxExpandedLength: 20_000_000 },
});

const list = (value: unknown): unknown[] => (value === undefined ? [] : Array.isArray(value) ? value : [value]);
const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null;

function text(value: unknown): string {
  const first = list(value)[0];
  if (typeof first === "string") return first;
  if (isNode(first) && typeof first["#text"] === "string") return first["#text"];
  return "";
}

const attr = (value: unknown, name: string): string | undefined => {
  if (!isNode(value)) return undefined;
  const found = value[`@_${name}`];
  return typeof found === "string" ? found : undefined;
};

function thumbnailOf(item: Node): string | undefined {
  for (const thumb of list(item["media:thumbnail"])) {
    const url = httpUrl(attr(thumb, "url"));
    if (url) return url;
  }
  for (const media of [...list(item["media:content"]), ...list(item.enclosure)]) {
    const type = attr(media, "type") ?? "";
    const url = httpUrl(attr(media, "url"));
    // Zenn の enclosure は type="false" なので、MIME タイプでない場合は URL で判断する
    const isImage =
      type.startsWith("image/") ||
      attr(media, "medium") === "image" ||
      (!type.includes("/") && /\.(png|jpe?g|webp|gif)(\?|$)|\/image\/upload\//i.test(url ?? ""));
    if (isImage && url) return url;
  }
  return undefined;
}

function toEntry(item: Node, url: string | undefined, date: string, description: string): FeedEntry | null {
  const title = collapseWhitespace(stripHtml(text(item.title)));
  const parsed = new Date(date);
  if (!title || !url || Number.isNaN(parsed.getTime())) return null;
  const thumbnail = thumbnailOf(item);
  return {
    title,
    url,
    date: parsed,
    description: collapseWhitespace(stripHtml(description)),
    ...(thumbnail ? { thumbnail } : {}),
  };
}

/** RSS 2.0 と Atom を読む。どちらでもない文書は例外にする。 */
export function parseFeed(xml: string): FeedEntry[] {
  const doc = parser.parse(xml) as Node;
  let entries: (FeedEntry | null)[];

  if (isNode(doc.rss) && isNode(doc.rss.channel)) {
    entries = list(doc.rss.channel.item)
      .filter(isNode)
      .map((item) =>
        toEntry(item, httpUrl(text(item.link)), text(item.pubDate) || text(item["dc:date"]), text(item.description)),
      );
  } else if (isNode(doc.feed)) {
    entries = list(doc.feed.entry)
      .filter(isNode)
      .map((entry) => {
        const link = list(entry.link).find((l) => (attr(l, "rel") ?? "alternate") === "alternate");
        return toEntry(
          entry,
          httpUrl(attr(link, "href")),
          text(entry.published) || text(entry.updated),
          text(entry.summary) || text(entry.content),
        );
      });
  } else {
    throw new Error("RSS / Atom として解釈できませんでした");
  }

  return entries.filter((entry): entry is FeedEntry => entry !== null);
}
