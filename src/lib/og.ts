import { Resvg } from "@resvg/resvg-js";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import satori from "satori";
import { SITE } from "../config/site";
import { twemojiName } from "./emoji";
import { OG_WIDTH } from "./thumbnail";

const FONT_DIR = "node_modules/@fontsource/noto-sans-jp/files";

const loadFont = async (subset: "latin" | "japanese", name: string) => ({
  name,
  data: await readFile(resolve(FONT_DIR, `noto-sans-jp-${subset}-700-normal.woff`)),
  weight: 700 as const,
  style: "normal" as const,
});

let fonts: ReturnType<typeof loadFont>[] | undefined;

const EMOJI_DIR = "node_modules/@twemoji/svg";

/** satori がフォントで描けない絵文字に、Twemoji の画像を渡す。該当がなければ文字のまま */
const loadEmoji = async (code: string, segment: string) => {
  if (code !== "emoji") return [];
  const svg = await readFile(resolve(EMOJI_DIR, `${twemojiName(segment)}.svg`)).catch(() => undefined);
  return svg ? `data:image/svg+xml;base64,${svg.toString("base64")}` : [];
};

const box = (style: Record<string, unknown>, children: unknown) => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

const INK = "#16181d";

// 右下で立ち気味に種を抱えたハムスター（斜め後ろから肩ごしに顔を向けた姿）。
// 描いた座標は右向きで、置くときに左右反転してタイトルの方を向かせる
// 100x90 の座標で描いて拡大する。線の太さはすべて同じ
const LINE = "#aab1b7";
const SCALE = 4.4;
const path = (d: string, fill = "none") =>
  `<path d="${d}" fill="${fill}" stroke="${LINE}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${LINE}"/>`;
// 横長の手。原点が指先で、白く塗って種の手前に置く
const hand = (x: number, y: number, deg: number) =>
  `<g transform="translate(${x} ${y}) rotate(${deg})">${path("M-11 -4 C-4 -7 3 -4 2 1 C1 6 -6 6 -11 3", "#fff")}</g>`;

const hamster = [
  // 起こした背中、左右の耳、ほお、おなか側
  path("M30 86 C18 70 20 34 44 22 C42 8 60 8 59 20 C63 20 67 22 70 24 C75 11 92 19 82 33 C90 40 90 52 80 57 C85 66 83 78 76 86"),
  // しっぽ
  path("M23.8 71 C15 69 14 81 26 80"),
  eye(61, 34, 2.8),
  eye(77, 38, 2.4),
  path("M66 43 Q68 46 70 44 Q71 47 74 45"),
  // 卵形の種
  path("M66 53 C72 54 77 59 77 65 C77 72 72 76 66 76 C60 76 55 72 55 65 C55 59 60 54 66 53Z", "#fff"),
  path("M66 61 L66.1 68"),
  hand(57, 65, 8),
  hand(76, 66, 172),
].join("");

// 左右反転して置く。下半身は画面の外にはみ出させる（y=80 が画像の下端）
const artwork = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
<g transform="translate(${1140 + 15 * SCALE} ${630 - 80 * SCALE}) scale(${-SCALE} ${SCALE})">${hamster}</g>
</svg>`;
const artworkUrl = `data:image/svg+xml;base64,${Buffer.from(artwork).toString("base64")}`;

export async function renderOgImage(title: string, meta: string = SITE.name, width = OG_WIDTH): Promise<Uint8Array<ArrayBuffer>> {
  fonts ??= [loadFont("latin", "Latin"), loadFont("japanese", "Japanese")];
  // 左の列（幅 660px）に 4 行まで収める
  const length = [...title].length;
  const fontSize = length > 40 ? 48 : length > 18 ? 56 : 72;

  const tree = box(
    { position: "relative", width: "100%", height: "100%", backgroundColor: "#ffffff", color: INK, fontFamily: "Latin, Japanese" },
    [
      { type: "img", props: { src: artworkUrl, width: 1200, height: 630, style: { position: "absolute", top: 0, left: 0 } } },
      box({ position: "absolute", top: 60, left: 80, width: 660, height: 420, flexDirection: "column", justifyContent: "center" }, {
        type: "div",
        props: {
          style: { display: "block", lineClamp: 4, fontSize, lineHeight: 1.42, wordBreak: "break-word", textWrap: "balance" },
          children: title,
        },
      }),
      box({ position: "absolute", left: 82, bottom: 72, fontSize: 32, color: "#8c8985" }, meta),
    ],
  );

  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: await Promise.all(fonts),
    loadAdditionalAsset: loadEmoji,
  });
  // レイアウトは 1200x630 のまま、指定の幅で描き出す（OG 画像は Retina 向けに 2 倍）
  const png = new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
  return new Uint8Array(png);
}
