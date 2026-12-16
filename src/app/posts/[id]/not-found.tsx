import { BackLink } from "@/components/BackLink";
import { routes } from "@/lib/routes";

export default function PostNotFound() {
  return (
    <section className="mx-auto max-w-2xl py-10">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">This post doesn&apos;t exist</h1>
      <p className="mt-3 text-muted">It may have been removed, or the link has a typo.</p>
      <div className="mt-6">
        <BackLink href={routes.home}>Back to all posts</BackLink>
      </div>
    </section>
  );
}
