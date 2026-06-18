import { describe, expect, test } from "vitest";
import { nextRegionFor, regionFor, regionRoute } from "../src/data/regions";
import { backgroundThemeId, backgroundThemeIds, backgroundThemeIndex } from "../src/render/backgroundThemes";
import type { ProgressState } from "../src/sim/types";

describe("background themes", () => {
  test("defines ten generated scrolling themes", () => {
    expect(backgroundThemeIds).toHaveLength(10);
    expect(new Set(backgroundThemeIds).size).toBe(10);
  });

  test("maps act and stage progress to a repeatable theme", () => {
    const progress: ProgressState = { difficulty: 1, act: 2, stage: 3, stageKills: 0, bossKills: 12, stageStartedTick: 0 };

    expect(backgroundThemeIndex(progress)).toBe(2);
    expect(backgroundThemeId(progress)).toBe("emerald-forest");
  });

  test("exposes the current and next region for progression UI", () => {
    const progress: ProgressState = { difficulty: 1, act: 1, stage: 10, stageKills: 0, bossKills: 9, stageStartedTick: 0 };

    expect(regionRoute(progress)).toBe("T1 A1-10");
    expect(regionFor(progress).name).toBe("상아 성채");
    expect(nextRegionFor(progress).name).toBe("새벽 폐허");
  });
});
