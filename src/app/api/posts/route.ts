import type { NextRequest } from "next/server";
import { POSTS_PAGE_SIZE } from "@/lib/feed";
import { getPostsPage } from "@/lib/posts";
import { parsePositiveInteger } from "@/lib/routes";

const CACHE_CONTROL = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

export async function GET(request: NextRequest) {
  const page = parsePositiveInteger(request.nextUrl.searchParams.get("page") ?? "1");
  if (page === null) {
    return Response.json({ error: "`page` must be a positive integer." }, { status: 400 });
  }

  try {
    const firstPage = await getPostsPage(1);
    const lastPage = Math.max(1, Math.ceil(firstPage.total / POSTS_PAGE_SIZE));
    if (page > lastPage) {
      return Response.json({ error: `There are only ${lastPage} pages.` }, { status: 404 });
    }
    const postsPage = page === 1 ? firstPage : await getPostsPage(page);
    return Response.json(postsPage, { headers: { "Cache-Control": CACHE_CONTROL } });
  } catch (error) {
    console.error(`Failed to load posts page ${page}`, error);
    return Response.json({ error: "The posts service is unavailable." }, { status: 502 });
  }
}
