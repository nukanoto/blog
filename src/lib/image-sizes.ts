/**
 * 本文の画像の表示幅をブラウザに伝える。指定がないと画面全幅とみなされ、
 * PC では必要より大きい画像が読み込まれる。
 * タイトルを "=250x" にすると、その幅で表示する（Zenn の ![](url =250x) に当たる）。
 */
import { defineMdastPlugin } from "satteri";

export const imageSizesPlugin = defineMdastPlugin({
  name: "image-sizes",
  image(node, context) {
    const width = /^=(\d+)x$/.exec(node.title ?? "")?.[1];
    if (width) {
      context.setField(node, "title", null);
      context.setProperty(node, "data", { hProperties: { width: Number(width), sizes: `${width}px` } });
      return;
    }
    // SVG はどの大きさでも同じファイルなので、複数の大きさを作らない
    if (node.url.endsWith(".svg")) {
      context.setProperty(node, "data", { hProperties: { layout: "none" } });
      return;
    }
    // 列の幅は src/layouts/Base.module.css の 740px
    context.setProperty(node, "data", { hProperties: { sizes: "(min-width: 780px) 740px, 100vw" } });
  },
});
