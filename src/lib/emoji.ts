/** Twemoji の SVG のファイル名。ZWJ でつながない絵文字は、異体字セレクタ（FE0F）を除く */
export function twemojiName(segment: string): string {
  const chars = segment.includes("\u200d") ? segment : segment.replaceAll("\ufe0f", "");
  return [...chars].map((char) => char.codePointAt(0)!.toString(16)).join("-");
}
