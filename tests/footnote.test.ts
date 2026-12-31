import { describe, expect, test } from "bun:test";
import { markdownToHtml } from "satteri";
import { inlineFootnotePlugin } from "../src/lib/footnote";
import { toPlainText } from "../src/lib/text";

const render = (source: string) =>
  (markdownToHtml(source, { mdastPlugins: [inlineFootnotePlugin] }) as { html: string }).html;

describe("inline footnote", () => {
  test("GFM の脚注と同じ一覧にまとめ、中の記法も変換する", () => {
    const html = render("甲^[**強調**と [リンク](https://example.com)]、乙[^a]、丙^[配列は a[0] です]。\n\n[^a]: 番号の形\n");
    expect(html.match(/data-footnote-ref/g)).toHaveLength(3);
    expect(html).toContain("<strong>強調</strong>");
    expect(html).toContain('<a href="https://example.com">リンク</a>');
    expect(html).toContain("配列は a[0] です");
    expect(html).not.toContain("^[");
  });

  test("裸の URL の直後で閉じられる", () => {
    const html = render("甲^[参考: https://example.com/a/1]。\n");
    expect(html).toContain('<a href="https://example.com/a/1">https://example.com/a/1</a>');
    expect(html).toContain("甲<sup>");
    expect(html).not.toContain("^[");
  });

  test("コードの中と閉じていないものは変換しない", () => {
    const html = render("`^[code]` と ^[閉じていない\n\n```\n^[block]\n```\n");
    expect(html).not.toContain("data-footnote");
    expect(html).toContain("^[閉じていない");
  });

  test("概要には脚注の中身を入れない", () => {
    expect(toPlainText("本文^[脚注]です。").prose).toBe("本文です。");
  });
});
