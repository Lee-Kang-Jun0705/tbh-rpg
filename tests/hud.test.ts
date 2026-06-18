import { describe, expect, test } from "vitest";
import { combatStatus } from "../src/render/hud";
import { baseState } from "./support";

describe("hud", () => {
  test("combat status shows pending act boss chest gate", () => {
    const state = baseState(9);
    const progress = { ...state.progress, stage: 10, stageKills: 10 };
    const rewards = { ...state.rewards, chests: 1, actBossChests: 1 };

    expect(combatStatus({ ...state, progress, rewards })).toBe("ACT 상자 대기");
  });
});
