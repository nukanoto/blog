export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

export interface TocNode extends Heading {
  children: Heading[];
}

/** h2 / h3 だけを 2 階層にまとめる。先頭の h3 は第 1 階層に置く。 */
export function buildToc(headings: Heading[]): TocNode[] {
  const tree: TocNode[] = [];
  for (const heading of headings) {
    if (heading.depth !== 2 && heading.depth !== 3) continue;
    // 脚注の欄に自動で付く見出しは目次に出さない
    if (heading.slug === "footnote-label") continue;
    const parent = tree.at(-1);
    if (heading.depth === 3 && parent?.depth === 2) parent.children.push(heading);
    else tree.push({ ...heading, children: [] });
  }
  return tree;
}
