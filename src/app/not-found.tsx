import { BackLink } from "@/components/BackLink";
import { routes } from "@/lib/routes";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-2xl py-10">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted">
        Posts live at addresses like <code className="font-mono">/post-1</code> and their
        discussions at <code className="font-mono">/post-1-comments</code>.
      </p>
      <div className="mt-6">
        <BackLink href={routes.home}>Back to all posts</BackLink>
      </div>
    </section>
  );
}
