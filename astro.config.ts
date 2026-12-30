import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import solid from "@astrojs/solid-js";
import { defineConfig } from "astro/config";
import { SITE } from "./src/config/site";
import { captionPlugin } from "./src/lib/caption";
import { embedPlugin } from "./src/lib/embed/plugin";
import { inlineFootnotePlugin } from "./src/lib/footnote";

export default defineConfig({
  site: SITE.url,
  integrations: [solid(), mdx(), sitemap()],
  markdown: {
    processor: satteri({ mdastPlugins: [embedPlugin, captionPlugin, inlineFootnotePlugin] }),
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark-dimmed" },
      defaultColor: false,
    },
  },
  // 旧 Hugo の記事一覧 URL
  redirects: { "/posts": "/" },
});
