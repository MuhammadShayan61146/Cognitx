"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { visibleNavLinks } from "@/lib/utils/navigation";

/**
 * Minimal, text-only navigation per Phase C §12 — a research
 * instrument doesn't need an icon-heavy app-style nav bar.
 *
 * Client component only because it reads the current route: links to
 * researcher-only pages (Results) are not rendered on participant
 * surfaces (/lab, /experiment/*) — see lib/utils/navigation.ts.
 */
export function SiteNav() {
  const links = visibleNavLinks(usePathname());

  return (
    <header className="border-b border-border bg-panel">
      <div className="mx-auto flex max-w-[960px] items-center justify-between px-4 py-3">
        <Link
          href="/"
          className="text-h2 font-semibold text-navy no-underline"
        >
          CognitX
        </Link>
        <nav aria-label="Primary" className="flex gap-6">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-body text-text-muted no-underline hover:text-text"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
