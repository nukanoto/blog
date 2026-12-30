/**
 * 本文の画像の表示幅をブラウザに伝える。指定がないと画面全幅とみなされ、
 * PC では必要より大きい画像が読み込まれる。
 */
import { defineMdastPlugin } from "satteri";

export const imageSizesPlugin = defineMdastPlugin({
  name: "image-sizes",
  image(node, context) {
    // 列の幅は src/layouts/Base.module.css の 740px
    context.setProperty(node, "data", { hProperties: { sizes: "(min-width: 780px) 740px, 100vw" } });
  },
});
