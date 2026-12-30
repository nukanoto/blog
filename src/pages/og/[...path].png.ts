import type { APIRoute, GetStaticPaths } from "astro";
import { SITE } from "../../config/site";
import { formatDate } from "../../lib/date";
import { getExternalPosts } from "../../lib/external/fetch";
import { renderOgImage } from "../../lib/og";
import { externalImageId, getPosts } from "../../lib/posts";

interface Props {
  title: string;
  meta?: string;
}

export const getStaticPaths = (async () => {
  const [posts, external] = await Promise.all([getPosts(), getExternalPosts()]);
  return [
    { params: { path: "default" }, props: { title: SITE.name, meta: SITE.description } },
    ...posts
      .filter((post) => !post.entry.data.image)
      .map((post) => ({ params: { path: `posts/${post.entry.id}` }, props: { title: post.title, meta: `${SITE.name} ・ ${formatDate(post.date)}` } })),
    ...external
      .filter((post) => !post.thumbnail)
      .map((post) => ({
        params: { path: `external/${externalImageId(post)}` },
        props: { title: post.title, meta: `${post.source} ・ ${formatDate(post.date)}` },
      })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = async ({ props }) =>
  new Response(await renderOgImage(props.title, props.meta), { headers: { "Content-Type": "image/png" } });
