import { describe, expect, test } from "bun:test";
import { toPlainText } from "../src/lib/text";
import { buildToc } from "../src/lib/toc";

describe("text", () => {
  test("Markdown 記法を除き、本文とコードを分ける", () => {
    const { text, prose } = toPlainText("## 見出し\n\n[リンク](https://example.com)と**強調**。\n\n```sh\nbun install\n```\n");
    expect(text).toBe("見出し リンクと強調。 bun install");
    expect(prose).toBe("リンクと強調。");
  });

  test("MDX のコンポーネントの中身と title を含み、タグ名は含まない", () => {
    const { text } = toPlainText('<Box title="メモ">\n  中身です。\n</Box>\n', true);
    expect(text).toBe("メモ 中身です。");
  });
});

describe("toc", () => {
  test("脚注の見出しは目次に出さない", () => {
    expect(buildToc([{ depth: 2, slug: "footnote-label", text: "Footnotes" }])).toEqual([]);
  });

  test("h2 の下に h3 をまとめ、h1 と h4 は除く", () => {
    const h = (depth: number, slug: string) => ({ depth, slug, text: slug });
    const toc = buildToc([h(1, "t"), h(3, "a"), h(2, "b"), h(3, "c"), h(4, "d"), h(2, "e")]);
    expect(toc.map((n) => [n.slug, n.children.map((c) => c.slug)])).toEqual([["a", []], ["b", ["c"]], ["e", []]]);
  });
});
