/**
 * 画像のすぐ下の行に `*…*` を書くと、キャプションになる（Zenn と同じ書き方）。
 * 対応していない表示でも、画像の下の斜体になるだけで崩れない。
 */
import { defineMdastPlugin } from "satteri";

interface Node {
  type: string;
  value?: unknown;
  children?: unknown;
}

const isImage = (node: Node): boolean => {
  if (node.type === "image" || node.type === "imageReference") return true;
  // リンク付きの画像
  const children = node.children as Node[] | undefined;
  return node.type === "link" && children?.length === 1 && isImage(children[0]!);
};

/** 段落が「画像、改行、強調」だけなら、画像とキャプションを返す */
export function figureParts<T extends Node>(paragraph: { type: string; children?: readonly T[] }) {
  if (paragraph.type !== "paragraph" || paragraph.children?.length !== 3) return undefined;
  const [image, newline, caption] = paragraph.children as [T, T, T];
  if (!isImage(image) || caption.type !== "emphasis") return undefined;
  if (newline.type !== "text" || String(newline.value).trim() !== "" || !String(newline.value).includes("\n")) {
    return undefined;
  }
  return { image, caption };
}

export const captionPlugin = defineMdastPlugin({
  name: "caption",
  paragraph(node, context) {
    const parts = figureParts(node as any);
    if (!parts) return;
    // 画像のノードはそのまま残し、Astro の画像最適化が効くようにする
    context.setProperty(parts.caption as any, "data", { hName: "figcaption" });
    context.setProperty(node, "data", { hName: "figure" });
    context.setProperty(node, "children", [parts.image, parts.caption] as any);
  },
});
