import type { MetadataRoute } from "next";
import { getPostIds } from "@/lib/posts";
import { routes } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const postIds = await getPostIds();
  return [
    { url: absoluteUrl(routes.home) },
    ...postIds.flatMap((postId) => [
      { url: absoluteUrl(routes.post(postId)) },
      { url: absoluteUrl(routes.postComments(postId)) },
    ]),
  ];
}
