import { describe, expect, it } from "vitest";
import { luceraPois } from "./lucera.js";
import { luceraContent, luceraContentFor } from "./luceraContent.js";

describe("Lucera content", () => {
  it("has content for every POI and no content for unknown POIs", () => {
    const ids = new Set(luceraPois.map((p) => p.id));
    for (const p of luceraPois) expect(luceraContentFor(p.id), p.id).toBeDefined();
    for (const c of luceraContent) expect(ids.has(c.poiId), c.poiId).toBe(true);
  });

  it("has well-formed questions: unique ids, three options, a valid answer", () => {
    const seen = new Set<string>();
    for (const c of luceraContent) {
      for (const q of c.quiz) {
        expect(seen.has(q.id), q.id).toBe(false);
        seen.add(q.id);
        expect(q.id.startsWith(`${c.poiId}-`)).toBe(true);
        expect(q.options).toHaveLength(3);
        expect(new Set(q.options).size).toBe(3);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(q.explanation.length).toBeGreaterThan(0);
      }
    }
  });

  it("does not put the correct answer always in the same position", () => {
    const positions = new Set(luceraContent.flatMap((c) => c.quiz.map((q) => q.answer)));
    expect(positions.size).toBeGreaterThan(1);
  });

  it("ships only content the team has checked against its sources", () => {
    for (const c of luceraContent) expect(c.verified).toBe(true);
  });

  it("gives every photo a licence, an author and a source", () => {
    for (const c of luceraContent) {
      if (!c.photo) continue;
      expect(c.photo.author.length).toBeGreaterThan(0);
      expect(c.photo.licence.length).toBeGreaterThan(0);
      expect(c.photo.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      expect(c.photo.alt.length).toBeGreaterThan(0);
    }
  });
});
