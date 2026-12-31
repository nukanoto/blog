/**
 * 番号を書かない脚注 `本文^[脚注の中身]`（Zenn、Pandoc、markdown-it と同じ書き方）。
 * GFM の `[^1]` と同じノードに置き換えるので、番号や末尾の一覧は共通になる。
 */
import { defineMdastPlugin } from "satteri";

interface Node {
  type: string;
  value?: unknown;
  children?: unknown;
}

/**
 * 裸の URL の直後に `]` があると、GFM は `]` 以降も URL に含める。
 * 対応する `[` のない `]` の手前で、リンクと文章に分ける。
 */
function splitAutolink(node: Node & { url?: unknown }): Node[] {
  const [text, ...others] = (node.children ?? []) as Node[];
  if (node.type !== "link" || others.length || text?.type !== "text") return [node];
  const value = String(text.value);
  if (!String(node.url).startsWith("http") || !value.startsWith("http")) return [node];
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "[") depth++;
    else if (value[i] === "]" && depth-- === 0) {
      const url = value.slice(0, i);
      return [
        { type: "link", url, children: [{ type: "text", value: url }] } as Node,
        { type: "text", value: value.slice(i) },
      ];
    }
  }
  return [node];
}

/** 段落などの子ノードから `^[…]` を取り出す。閉じていないものは本文のまま残す。 */
export function splitInlineNotes<T extends Node>(children: readonly T[]): { children: T[]; notes: T[][] } {
  // `^` と `[` が別のテキストノードに分かれることがあるので、先につなげる
  const queue: Node[] = [];
  for (const child of children.flatMap(splitAutolink)) {
    const last = queue.at(-1);
    if (child.type === "text" && last?.type === "text") last.value = `${last.value}${child.value}`;
    else queue.push(child.type === "text" ? { type: "text", value: child.value } : child);
  }

  const body: Node[] = [];
  const notes: Node[][] = [];
  let note: Node[] | undefined;
  let opened = "";
  let depth = 0;
  const push = (node: Node) => (note ?? body).push(node);
  const pushText = (value: string) => value && push({ type: "text", value });

  for (const node of queue) {
    if (node.type !== "text") {
      push(node);
      continue;
    }
    let rest = String(node.value);
    while (rest) {
      if (!note) {
        const start = rest.indexOf("^[");
        if (start < 0) break;
        pushText(rest.slice(0, start));
        rest = rest.slice(start + 2);
        opened = "^[";
        note = [];
        depth = 1;
        continue;
      }
      // 中にある角かっこの組は、脚注の一部として数える
      let end = 0;
      for (; end < rest.length && depth > 0; end++) {
        if (rest[end] === "[") depth++;
        else if (rest[end] === "]") depth--;
      }
      if (depth > 0) break;
      pushText(rest.slice(0, end - 1));
      rest = rest.slice(end);
      // 元からある footnoteReference と区別する仮の目印
      body.push({ type: "inlineNote", index: notes.length } as Node);
      notes.push(note);
      note = undefined;
    }
    pushText(rest);
  }
  if (note) body.push({ type: "text", value: opened }, ...note);
  return { children: body as T[], notes: notes as T[][] };
}

// 識別子はファイル内で重ならなければよいので、プラグインは変換のたびに作る
export const inlineFootnotePlugin = () => {
  let count = 0;
  const convert = (node: any, context: any) => {
    const { children, notes } = splitInlineNotes<any>(node.children);
    if (!notes.length) return;
    let root = node;
    while (context.parent(root)) root = context.parent(root);
    const ids = notes.map((note) => {
      const identifier = `inline-${++count}`;
      context.appendChild(root, {
        type: "footnoteDefinition",
        identifier,
        label: identifier,
        children: [{ type: "paragraph", children: note }],
      });
      return identifier;
    });
    context.setProperty(
      node,
      "children",
      children.map((child: any) =>
        child.type === "inlineNote"
          ? { type: "footnoteReference", identifier: ids[child.index], label: ids[child.index] }
          : child,
      ),
    );
  };
  return defineMdastPlugin({
    name: "inline-footnote",
    paragraph: convert,
    tableCell: convert,
    emphasis: convert,
    strong: convert,
    delete: convert,
  });
};
