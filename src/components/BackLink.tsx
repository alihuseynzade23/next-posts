import Link from "next/link";
import { textLink } from "./ui";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-1 text-sm ${textLink}`}>
      <span aria-hidden="true">←</span>
      {children}
    </Link>
  );
}
