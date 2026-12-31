import { parseFeed, type FeedEntry } from "./parse";
import { buildSources, type FeedSource } from "./sources";

export type ExternalPost = FeedEntry & { source: string };

/** 失敗した媒体は警告して飛ばす。ビルドは止めない。 */
export async function fetchFeeds(
  sources: FeedSource[],
  fetcher: (url: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<ExternalPost[]> {
  const results = await Promise.all(
    sources.map(async (source) => {
      try {
        const response = await fetcher(source.url, { signal: AbortSignal.timeout(10_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return parseFeed(await response.text()).map((entry) => ({ ...entry, source: source.label }));
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        console.warn(`[external] ${source.label} (${source.url}) を取得できませんでした: ${reason}`);
        return [];
      }
    }),
  );
  return results.flat();
}

let cache: Promise<ExternalPost[]> | undefined;

export function getExternalPosts(): Promise<ExternalPost[]> {
  cache ??= fetchFeeds(buildSources());
  return cache;
}
