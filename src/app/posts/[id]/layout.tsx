import { getPostIds } from "@/lib/posts";

export async function generateStaticParams() {
  const postIds = await getPostIds();
  return postIds.map((postId) => ({ id: String(postId) }));
}

export default function PostLayout({ children }: LayoutProps<"/posts/[id]">) {
  return children;
}
