import type { APIRoute, GetStaticPaths } from "astro";
import { SITE } from "../../config/site";
import { formatDate } from "../../lib/date";
import { getExternalPosts } from "../../lib/external/fetch";
import { renderOgImage } from "../../lib/og";
import { externalImageId, getPosts } from "../../lib/posts";
import { generatedImagePath, OG_WIDTH, THUMBNAIL_WIDTHS } from "../../lib/thumbnail";

interface Props {
  title: string;
  meta?: string;
  width: number;
}

/** 1 枚の画像を、一覧で使う大きさの数だけ用意する */
const sizes = (name: string, title: string, meta: string) =>
  THUMBNAIL_WIDTHS.map((width) => ({
    params: { path: generatedImagePath(name, width).slice("/og/".length, -".png".length) },
    props: { title, meta, width },
  }));

export const getStaticPaths = (async () => {
  const [posts, external] = await Promise.all([getPosts(), getExternalPosts()]);
  return [
    { params: { path: "default" }, props: { title: SITE.name, meta: SITE.description, width: OG_WIDTH } },
    ...posts
      .filter((post) => !post.entry.data.thumbnail)
      .flatMap((post) => sizes(`posts/${post.entry.id}`, post.title, `${SITE.name} ・ ${formatDate(post.date)}`)),
    ...external
      .filter((post) => !post.thumbnail)
      .flatMap((post) => sizes(`external/${externalImageId(post)}`, post.title, `${post.source} ・ ${formatDate(post.date)}`)),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = async ({ props }) =>
  new Response(await renderOgImage(props.title, props.meta, props.width), { headers: { "Content-Type": "image/png" } });
