import { describe, expect, test } from "vitest";
import { visibleStats } from "../src/sim/stats";
import { baseState } from "./support";

describe("visible stats", () => {
  test("summarizes progression, economy, and manual combat", () => {
    const state = {
      ...baseState(51),
      tick: 1800,
      manual: { strikes: 4, combo: 2, lastStrikeTick: 10 },
      achievements: { ...baseState(51).achievements, kills: 12, bossKills: 2, goldEarned: 300, obtainedRarities: ["Legendary"] },
    };

    const stats = visibleStats(state);
    const text = stats.map((item) => `${item.title} ${item.value} ${item.detail}`).join(" ");

    expect(stats).toHaveLength(8);
    expect(text).toContain("전투 12");
    expect(text).toContain("Legendary");
    expect(text).toContain("강타 4");
  });
});
