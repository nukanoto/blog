import { getImage } from "astro:assets";
import { getCollection, type CollectionEntry } from "astro:content";
import { formatDate } from "./date";
import { getExternalPosts, type ExternalPost } from "./external/fetch";
import { toPlainText, truncate } from "./text";
import { generatedImagePath, generatedThumbnail, THUMBNAIL_WIDTHS, type Thumbnail } from "./thumbnail";

export interface Post {
  entry: CollectionEntry<"posts">;
  url: string;
  title: string;
  date: Date;
  description: string;
  thumbnail: Thumbnail;
  /** SNS 向けは対応の広い PNG にする */
  ogImage: string;
  draft: boolean;
}

export interface ListItem {
  url: string;
  title: string;
  date: string;
  isoDate: string;
  description: string;
  thumbnail: Thumbnail;
  /** 外部記事のみ。媒体名 */
  source?: string;
  draft?: boolean;
}

async function toPost(entry: CollectionEntry<"posts">): Promise<Post> {
  const { title, date, description, thumbnail: custom, draft } = entry.data;
  const plain = toPlainText(entry.body ?? "", entry.filePath?.endsWith(".mdx"));
  const name = `posts/${entry.id}`;
  let thumbnail = generatedThumbnail(name);
  let ogImage = generatedImagePath(name);
  if (custom) {
    const size = { src: custom, width: 2400, height: 1260, fit: "cover" } as const;
    const [responsive, og] = await Promise.all([
      getImage({ ...size, widths: [...THUMBNAIL_WIDTHS], format: "webp" }),
      // 写真は PNG だと X の上限（5MB）を超えることがあるので JPEG にする
      getImage({ ...size, format: "jpeg", quality: 85 }),
    ]);
    thumbnail = { src: responsive.src, srcset: responsive.srcSet.attribute };
    ogImage = og.src;
  }
  return {
    entry,
    url: `/posts/${entry.id}/`,
    title,
    date,
    description: description ?? truncate(plain.prose || plain.text, 110),
    thumbnail,
    ogImage,
    draft,
  };
}

/** 新しい順。下書きは開発サーバーでだけ含める。 */
export async function getPosts(): Promise<Post[]> {
  const entries = await getCollection("posts", ({ data }) => !import.meta.env.PROD || !data.draft);
  const posts = await Promise.all(entries.map(toPost));
  return posts.sort((a, b) => b.date.getTime() - a.date.getTime());
}

/** 画像のない外部記事に割り当てる生成画像の名前 */
export function externalImageId(post: ExternalPost): string {
  let hash = 0x811c9dc5;
  for (const char of post.url) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  return hash.toString(16).padStart(8, "0");
}

/** 自分の記事と外部記事を日付順に混ぜた一覧 */
export async function getItems(): Promise<ListItem[]> {
  const [posts, external] = await Promise.all([getPosts(), getExternalPosts()]);
  const own = posts.map((post) => ({
    url: post.url,
    title: post.title,
    date: formatDate(post.date),
    isoDate: post.date.toISOString(),
    description: post.description,
    thumbnail: post.thumbnail,
    ...(post.draft ? { draft: true } : {}),
  }));
  const others: ListItem[] = external.map((post) => ({
    url: post.url,
    title: post.title,
    date: formatDate(post.date),
    isoDate: post.date.toISOString(),
    description: truncate(post.description, 110),
    thumbnail: post.thumbnail ? { src: post.thumbnail } : generatedThumbnail(`external/${externalImageId(post)}`),
    source: post.source,
  }));
  return [...own, ...others].sort((a, b) => b.isoDate.localeCompare(a.isoDate));
}
