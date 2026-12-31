import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { SITE } from "../config/site";
import { getPosts } from "../lib/posts";

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: SITE.url,
    customData: `<language>${SITE.lang}</language>`,
    items: posts.map((post) => ({
      title: post.title,
      link: post.url,
      pubDate: post.date,
      description: post.description,
    })),
  });
};
