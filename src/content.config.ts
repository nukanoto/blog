import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      /** 省略すると本文の冒頭を使う */
      description: z.string().optional(),
      /** サムネイル兼 OG 画像（記事ファイルからの相対パス）。省略するとタイトルから生成する */
      thumbnail: image().optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { posts };
