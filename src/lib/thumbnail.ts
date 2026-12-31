/** サムネイルの大きさ。画面に合わせてブラウザが選べるように複数用意する */
export const THUMBNAIL_WIDTHS = [600, 1200, 2400] as const;

export const OG_WIDTH = 2400;

export interface Thumbnail {
  src: string;
  srcset?: string;
}

/** タイトルから生成する画像。`/og/<name>.png` が OG 画像で、小さいものは `<name>.<幅>.png` */
export const generatedImagePath = (name: string, width: number = OG_WIDTH) =>
  width === OG_WIDTH ? `/og/${name}.png` : `/og/${name}.${width}.png`;

export function generatedThumbnail(name: string): Thumbnail {
  return {
    src: generatedImagePath(name),
    srcset: THUMBNAIL_WIDTHS.map((width) => `${generatedImagePath(name, width)} ${width}w`).join(", "),
  };
}
