import { describe, expect, it } from "vitest";
import { isParticipantSurface, visibleNavLinks } from "@/lib/utils/navigation";

const hrefs = (pathname: string | null) => visibleNavLinks(pathname).map((l) => l.href);

describe("participant surfaces never link to researcher pages", () => {
  it("/lab (experiment launcher) hides the Results link", () => {
    expect(hrefs("/lab")).not.toContain("/results");
  });

  it("the live task route hides the Results link", () => {
    expect(hrefs("/experiment/login-task")).not.toContain("/results");
  });

  it("an unknown route fails safe (treated as participant-facing)", () => {
    expect(isParticipantSurface(null)).toBe(true);
    expect(hrefs(null)).not.toContain("/results");
  });
});

describe("researcher pages stay reachable from non-participant pages", () => {
  it.each([["/"], ["/results"], ["/results/trial_abc"], ["/methodology"], ["/about"]])("%s shows Results", (path) => {
    expect(hrefs(path)).toContain("/results");
  });

  it("neutral links (Lab, Methodology, About) are always shown", () => {
    for (const path of ["/lab", "/experiment/login-task", "/results"]) {
      expect(hrefs(path)).toContain("/lab");
      expect(hrefs(path)).toContain("/methodology");
      expect(hrefs(path)).toContain("/about");
    }
  });
});
