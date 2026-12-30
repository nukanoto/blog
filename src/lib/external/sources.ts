import { EXTERNAL_ACCOUNTS, EXTRA_FEEDS } from "../../config/external";

export interface FeedSource {
  label: string;
  url: string;
}

export function buildSources(
  accounts: typeof EXTERNAL_ACCOUNTS = EXTERNAL_ACCOUNTS,
  extra: FeedSource[] = EXTRA_FEEDS,
): FeedSource[] {
  const zenn = accounts.zenn.trim();
  const speakerdeck = accounts.speakerdeck.trim();
  return [
    // ?all=1 を付けないと直近 20 件しか返らない
    ...(zenn ? [{ label: "Zenn", url: `https://zenn.dev/${encodeURIComponent(zenn)}/feed?all=1` }] : []),
    ...(speakerdeck
      ? [{ label: "Speaker Deck", url: `https://speakerdeck.com/${encodeURIComponent(speakerdeck)}.atom` }]
      : []),
    ...extra.filter((feed) => feed.url.trim()),
  ];
}
