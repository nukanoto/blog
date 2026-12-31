import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import solid from "@astrojs/solid-js";
import { defineConfig, sharpImageService } from "astro/config";
import { SITE } from "./src/config/site";
import { captionPlugin } from "./src/lib/caption";
import { imageSizesPlugin } from "./src/lib/image-sizes";
import { embedPlugin } from "./src/lib/embed/plugin";
import { inlineFootnotePlugin } from "./src/lib/footnote";

export default defineConfig({
  site: SITE.url,
  // 本文の画像は、画面に合わせて選べる複数の大きさを作る
  // 図や文字がぼけないように、WebP の画質は既定（80）より上げる
  image: { layout: "constrained", service: sharpImageService({ webp: { quality: 90 } }) },
  integrations: [solid(), mdx(), sitemap()],
  markdown: {
    processor: satteri({ mdastPlugins: [embedPlugin, captionPlugin, inlineFootnotePlugin, imageSizesPlugin] }),
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark-dimmed" },
      defaultColor: false,
    },
  },
  // 旧 Hugo の記事一覧 URL
  redirects: { "/posts": "/" },
});
