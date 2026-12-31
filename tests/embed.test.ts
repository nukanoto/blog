import { describe, expect, test } from "bun:test";
import { markdownToHtml, mdxToJs } from "satteri";
import { fetchPage, fetchSpeakerDeck, fetchTweet, parsePage } from "../src/lib/embed/fetch";
import { card, embedPlugin } from "../src/lib/embed/plugin";
import { classifyUrl } from "../src/lib/embed/url";
import { toPlainText } from "../src/lib/text";

describe("classifyUrl", () => {
  test("YouTube はプレーヤーの URL にする", () => {
    const src = "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ";
    expect(classifyUrl("https://www.youtube.com/watch?v=aqz-KE-bpKQ")).toEqual({ kind: "youtube", src });
    expect(classifyUrl("https://youtu.be/aqz-KE-bpKQ?t=1m30s")).toEqual({ kind: "youtube", src: `${src}?start=90` });
  });

  test("Speaker Deck はスライドのページだけ", () => {
    expect(classifyUrl("https://speakerdeck.com/user/deck").kind).toBe("speakerdeck");
    expect(classifyUrl("https://speakerdeck.com/user").kind).toBe("card");
  });

  test("X のポストは twitter.com の URL に揃える", () => {
    const href = "https://twitter.com/jack/status/20";
    for (const url of [href, "https://x.com/jack/status/20?s=20"]) {
      expect(classifyUrl(url)).toEqual({ kind: "tweet", href });
    }
  });

  test("ほかはリンクカード", () => {
    for (const url of ["https://x.com/a", "https://youtube.com/watch?v=short", "https://notyoutu.be/aqz-KE-bpKQ"]) {
      expect(classifyUrl(url).kind).toBe("card");
    }
  });
});

describe("parsePage", () => {
  test("OGP を読み、相対 URL を解決する", () => {
    const html = `<head><!-- <meta property="og:title" content="偽"> -->
      <title>ページ</title>
      <meta content='A &amp; B > C' property='og:title'>
      <meta name="description" content="説明">
      <meta property="og:image" content="/og.png">
      <link rel="shortcut icon" href="favicon.ico"></head>`;
    expect(parsePage(html, "https://example.com/a/b")).toEqual({
      title: "A & B > C",
      description: "説明",
      image: "https://example.com/og.png",
      siteName: undefined,
      icon: "https://example.com/a/favicon.ico",
    });
  });

  test("http(s) 以外の画像 URL は捨てる", () => {
    const page = parsePage(
      `<title>t</title><meta property="og:image" content="javascript:alert(1)"><link rel="icon" href="data:,x">`,
      "https://example.com/",
    );
    expect(page.title).toBe("t");
    expect(page.image).toBeUndefined();
    expect(page.icon).toBeUndefined();
  });
});

describe("取得", () => {
  test("meta の charset で読む", async () => {
    // Shift_JIS の「あ」
    const body = Buffer.concat([Buffer.from('<meta charset="shift_jis"><title>'), Buffer.from([0x82, 0xa0]), Buffer.from("</title>")]);
    const page = await fetchPage("https://example.com/", async () => new Response(body, { headers: { "content-type": "text/html" } }));
    expect(page.title).toBe("あ");
  });

  test("HTTP エラーと HTML 以外は失敗にする", async () => {
    expect(fetchPage("https://example.com/", async () => new Response("", { status: 404 }))).rejects.toThrow("404");
    expect(fetchPage("https://example.com/", async () => Response.json({}))).rejects.toThrow("HTML");
  });

  test("Speaker Deck は oEmbed のプレーヤーだけを使う", async () => {
    const respond = (src: string) => async () =>
      Response.json({ title: "t", html: `<iframe src="${src}"></iframe>`, width: 710, height: 399 });
    expect(await fetchSpeakerDeck("https://speakerdeck.com/u/d", respond("https://speakerdeck.com/player/0a1b"))).toEqual({
      src: "https://speakerdeck.com/player/0a1b",
      title: "t",
      width: 710,
      height: 399,
    });
    expect(fetchSpeakerDeck("https://speakerdeck.com/u/d", respond("https://evil.example/"))).rejects.toThrow();
  });
});

describe("X のポスト", () => {
  test("oEmbed から本文と投稿者を取り出す", async () => {
    const html = '<blockquote><p lang="en">a &amp; b<br>c</p>&mdash; n <a href="x">date</a></blockquote>';
    const tweet = await fetchTweet("https://twitter.com/a/status/1", async () => Response.json({ author_name: "n", html }));
    expect(tweet).toEqual({ text: "a & b c", author: "n" });
  });
});

describe("Markdown の変換", () => {
  const url = "https://youtu.be/aqz-KE-bpKQ";
  const convert = (source: string) => markdownToHtml(source, { mdastPlugins: [embedPlugin] });

  test("URL だけの段落を .md と .mdx で埋め込みにする", async () => {
    expect((await convert(`本文\n\n${url}\n`)).html).toContain('<div data-embed="youtube"><iframe');
    expect((await mdxToJs(`${url}\n`, { mdastPlugins: [embedPlugin] })).code).toContain('"data-embed": "youtube"');
  });

  test("文中、リンク記法、引用やリストの中は変えない", async () => {
    for (const source of [`見て ${url}`, `[${url}](${url})`, `> ${url}`, `- ${url}`, `本文\n${url}`]) {
      expect((await convert(source)).html).not.toContain("data-embed");
    }
  });

  test("取得した文字列はエスケープする", async () => {
    const plugin = {
      name: "card",
      paragraph: () => card("https://example.com/", { title: `<script>alert("x")</script>` }) as never,
    };
    const { html } = markdownToHtml("x", { mdastPlugins: [plugin] });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  test("抜粋に単独行の URL を含めない", () => {
    expect(toPlainText("前\n\nhttps://example.com/a_b_\n\n後").text).toBe("前 後");
    expect(toPlainText("見て https://example.com/").text).toContain("https://example.com/");
  });
});
