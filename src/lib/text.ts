import { markdownToMdast, mdxToMdast } from "satteri";
import { figureParts } from "./caption";
import { standaloneUrl } from "./embed/url";
import { splitInlineNotes } from "./footnote";
import { collapseWhitespace, stripHtml } from "./html";

interface AnyNode {
  type: string;
  value?: unknown;
  alt?: unknown;
  position?: { start: { line: number }; end: { line: number } };
  attributes?: { name?: string; value?: unknown }[];
  children?: AnyNode[];
}

const BLOCKS = new Set([
  "paragraph", "heading", "code", "tableRow", "listItem", "blockquote", "mdxJsxFlowElement", "html",
]);
const SKIPPED = new Set(["mdxjsEsm", "mdxFlowExpression", "mdxTextExpression", "yaml", "toml", "definition", "footnoteDefinition"]);

/** Markdown / MDX の本文を、抜粋に使うプレーンテキストにする。 */
export function toPlainText(source: string, mdx = false): { text: string; prose: string } {
  const root = (mdx ? mdxToMdast(source) : markdownToMdast(source)) as unknown as AnyNode;
  const all: string[] = [];
  const prose: string[] = [];
  const lines = source.split("\n");

  const visit = (node: AnyNode, inHeading = false) => {
    if (SKIPPED.has(node.type) || figureParts(node)) return;
    // prose は概要の自動生成に使うので、コードと見出しを含めない
    const heading = inHeading || node.type === "heading";
    const push = (value: string) => {
      all.push(value);
      if (node.type !== "code" && !heading) prose.push(value);
    };
    if (node.type === "html") push(stripHtml(String(node.value ?? "")));
    else if (typeof node.value === "string") push(node.value);
    if (typeof node.alt === "string") push(node.alt);
    // <Figure title="..."> のような文字列属性も本文として扱う
    for (const attribute of node.attributes ?? []) {
      if (attribute.name === "title" && typeof attribute.value === "string") push(` ${attribute.value} `);
    }
    // 脚注の中身は本文の文章に数えない
    if (node.children) splitInlineNotes(node.children).children.forEach((child) => visit(child, heading));
    if (node.type === "tableCell") push(" ");
    if (BLOCKS.has(node.type) || node.type === "break") {
      all.push("\n");
      prose.push("\n");
    }
  };
  // 埋め込みになる URL だけの段落は、本文の文章に数えない
  root.children?.forEach((child) => {
    if (child.type !== "paragraph" || !standaloneUrl(child, lines)) visit(child);
  });

  return { text: collapseWhitespace(all.join("")), prose: collapseWhitespace(prose.join("")) };
}

export function truncate(value: string, length: number): string {
  const chars = [...value];
  return chars.length <= length ? value : `${chars.slice(0, length).join("")}…`;
}
