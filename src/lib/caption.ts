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

const isNewline = (node: Node) =>
  node.type === "text" && String(node.value).trim() === "" && String(node.value).includes("\n");

/** 段落が「画像（複数なら 1 行に 1 つ）、改行、強調」だけなら、画像とキャプションを返す */
export function figureParts<T extends Node>(paragraph: { type: string; children?: readonly T[] }) {
  const children = paragraph.children ?? [];
  if (paragraph.type !== "paragraph" || children.length < 3 || children.length % 2 === 0) return undefined;
  const caption = children.at(-1)!;
  const rest = children.slice(0, -1);
  // 画像と改行が交互に並ぶ
  if (caption.type !== "emphasis") return undefined;
  if (!rest.every((node, i) => (i % 2 === 0 ? isImage(node) : isNewline(node)))) return undefined;
  return { images: rest.filter(isImage) as T[], caption };
}

export const captionPlugin = defineMdastPlugin({
  name: "caption",
  paragraph(node, context) {
    const parts = figureParts(node as any);
    if (!parts) return;
    // 画像のノードはそのまま残し、Astro の画像最適化が効くようにする
    context.setProperty(parts.caption as any, "data", { hName: "figcaption" });
    context.setProperty(node, "data", { hName: "figure" });
    context.setProperty(node, "children", [...parts.images, parts.caption] as any);
  },
});
