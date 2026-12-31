import { describe, expect, test } from "bun:test";
import { markdownToHtml } from "satteri";
import { captionPlugin } from "../src/lib/caption";
import { toPlainText } from "../src/lib/text";

const render = (source: string) => (markdownToHtml(source, { mdastPlugins: [captionPlugin] }) as { html: string }).html;

describe("caption", () => {
  test("画像の下の行の強調をキャプションにする", () => {
    const html = render("![説明](/a.png)\n*図1: **全体**の構成*\n");
    expect(html).toContain('<figure><img src="/a.png" alt="説明"');
    expect(html).toContain("<figcaption>図1: <strong>全体</strong>の構成</figcaption></figure>");
  });

  test("リンク付きの画像にも付く", () => {
    expect(render("[![a](/a.png)](https://example.com)\n*図*\n")).toContain("<figcaption>図</figcaption>");
  });

  test("続けて並べた画像は 1 つの図にする", () => {
    const html = render("![a](/a.png)\n![b](/b.png)\n*図*\n");
    expect(html.match(/<figure>/g)).toHaveLength(1);
    expect(html.match(/<img/g)).toHaveLength(2);
    expect(html).toContain("<figcaption>図</figcaption>");
  });

  test("同じ行、空行あり、後ろに文章がある場合は変えない", () => {
    for (const source of ["![a](/a.png) *図*", "![a](/a.png)\n\n*図*", "![a](/a.png)\n*図* の説明"]) {
      expect(render(source)).not.toContain("<figure");
    }
  });

  test("概要には図を入れない", () => {
    expect(toPlainText("本文。\n\n![説明](/a.png)\n*図*\n").prose).toBe("本文。");
  });
});
