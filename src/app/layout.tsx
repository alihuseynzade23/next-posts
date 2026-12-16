import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { focusRing, textLink } from "@/components/ui";
import { routes } from "@/lib/routes";
import { site } from "@/lib/site";
import "./globals.css";

export const ensureStatic = "navigation";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: site.name,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  openGraph: {
    siteName: site.name,
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#content"
          className={`sr-only rounded-md bg-accent px-3 py-2 text-accent-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3 ${focusRing}`}
        >
          Skip to content
        </a>
        <header className="border-b border-border bg-surface/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <Link
              href={routes.home}
              className={`flex items-center gap-2 rounded-md text-base font-semibold tracking-tight ${focusRing}`}
            >
              <span
                aria-hidden="true"
                className="grid size-7 place-items-center rounded-md bg-accent font-mono text-xs text-accent-foreground"
              >
                {"{}"}
              </span>
              {site.name}
            </Link>
            <a
              href="https://jsonplaceholder.typicode.com/"
              className={`text-sm ${textLink}`}
              target="_blank"
              rel="noreferrer"
            >
              Data source
            </a>
          </div>
        </header>
        <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
          {children}
        </main>
        <footer className="border-t border-border">
          <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted sm:px-6">
            Data from JSONPlaceholder. Built with the Next.js App Router.
          </p>
        </footer>
      </body>
    </html>
  );
}
