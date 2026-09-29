/**
 * Site navigation rules — pure, so they are unit-testable.
 *
 * Participant surfaces (the experiment launcher and the live task)
 * must not offer a path to researcher-only pages. Researcher pages
 * remain reachable from every non-participant page (landing,
 * methodology, about, results themselves).
 */
export interface NavLink {
  href: string;
  label: string;
  /** "researcher" links are hidden on participant surfaces. */
  audience: "all" | "researcher";
}

export const NAV_LINKS: NavLink[] = [
  { href: "/lab", label: "Lab", audience: "all" },
  { href: "/results", label: "Results", audience: "researcher" },
  { href: "/methodology", label: "Methodology", audience: "all" },
  { href: "/about", label: "About", audience: "all" },
];

/** True for the experiment launcher and any live-task route. */
export function isParticipantSurface(pathname: string | null): boolean {
  if (pathname === null) return true; // fail safe: unknown route is treated as participant-facing
  return pathname === "/lab" || pathname.startsWith("/lab/") || pathname === "/experiment" || pathname.startsWith("/experiment/");
}

export function visibleNavLinks(pathname: string | null): NavLink[] {
  const participantSurface = isParticipantSurface(pathname);
  return NAV_LINKS.filter((link) => !(participantSurface && link.audience === "researcher"));
}
