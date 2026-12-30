import { getImage } from "astro:assets";
import { getCollection, type CollectionEntry } from "astro:content";
import { formatDate } from "./date";
import { getExternalPosts, type ExternalPost } from "./external/fetch";
import { toPlainText, truncate } from "./text";

export interface Post {
  entry: CollectionEntry<"posts">;
  url: string;
  title: string;
  date: Date;
  description: string;
  thumbnail: string;
  draft: boolean;
}

export interface ListItem {
  url: string;
  title: string;
  date: string;
  isoDate: string;
  description: string;
  thumbnail: string;
  /** 外部記事のみ。媒体名 */
  source?: string;
  draft?: boolean;
}

async function toPost(entry: CollectionEntry<"posts">): Promise<Post> {
  const { title, date, description, image, draft } = entry.data;
  const plain = toPlainText(entry.body ?? "", entry.filePath?.endsWith(".mdx"));
  const thumbnail = image
    ? (await getImage({ src: image, width: 1200, height: 630, fit: "cover", format: "png" })).src
    : `/og/posts/${entry.id}.png`;
  return {
    entry,
    url: `/posts/${entry.id}/`,
    title,
    date,
    description: description ?? truncate(plain.prose || plain.text, 110),
    thumbnail,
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
    thumbnail: post.thumbnail ?? `/og/external/${externalImageId(post)}.png`,
    source: post.source,
  }));
  return [...own, ...others].sort((a, b) => b.isoDate.localeCompare(a.isoDate));
}
