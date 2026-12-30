import { describe, expect, spyOn, test } from "bun:test";
import { fetchFeeds } from "../src/lib/external/fetch";
import { parseFeed } from "../src/lib/external/parse";
import { buildSources } from "../src/lib/external/sources";

const fixture = (name: string) => Bun.file(new URL(`./fixtures/${name}`, import.meta.url)).text();

describe("parseFeed", () => {
  test("Zenn の RSS 2.0", async () => {
    const entries = parseFeed(await fixture("zenn.xml"));
    expect(entries).toHaveLength(2); // http(s) でないリンクは捨てる
    expect(entries[0]).toEqual({
      title: "型 と & の話",
      url: "https://zenn.dev/sample/articles/one",
      date: new Date("2026-12-30T05:09:42Z"),
      description: "本文の冒頭です。 改行があります...",
      thumbnail: "https://res.cloudinary.com/zenn/image/upload/one.png",
    });
    expect(entries[1]?.thumbnail).toBeUndefined();
  });

  test("Speaker Deck の Atom", async () => {
    expect(parseFeed(await fixture("speakerdeck.atom"))).toEqual([
      {
        title: "Sample & Deck",
        url: "https://speakerdeck.com/sample/deck",
        date: new Date("2023-04-25T01:41:00Z"),
        description: "説明文 リンク & 続き",
        thumbnail: "https://files.speakerdeck.com/presentations/x/preview_slide_0.jpg?1",
      },
    ]);
  });

  test("フィードでない文書は例外", () => {
    expect(() => parseFeed("<html></html>")).toThrow();
  });
});

describe("fetchFeeds", () => {
  test("ユーザー ID が空なら何も取得しない", () => {
    expect(buildSources({ zenn: "", speakerdeck: " " }, [])).toEqual([]);
  });

  test("ユーザー ID からフィード URL を組み立てる", () => {
    expect(buildSources({ zenn: "a", speakerdeck: "b" }, []).map((s) => s.url)).toEqual([
      "https://zenn.dev/a/feed?all=1",
      "https://speakerdeck.com/b.atom",
    ]);
  });

  test("失敗した媒体は警告して、残りを返す", async () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    const xml = await fixture("speakerdeck.atom");
    const posts = await fetchFeeds(
      [
        { label: "落ちる", url: "https://example.invalid/a" },
        { label: "404", url: "https://example.invalid/b" },
        { label: "Speaker Deck", url: "https://example.invalid/c" },
      ],
      async (url) => {
        if (url.endsWith("a")) throw new Error("network");
        return new Response(url.endsWith("b") ? "" : xml, { status: url.endsWith("b") ? 404 : 200 });
      },
    );
    expect(posts.map((p) => p.source)).toEqual(["Speaker Deck"]);
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});
