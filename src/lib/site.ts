export const site = {
  name: "Placeholder Posts",
  description:
    "Posts and comments from JSONPlaceholder, rendered with the Next.js App Router.",
  url: process.env.SITE_URL ?? "http://localhost:3000",
} as const;

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString();
}
