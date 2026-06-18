import { describe, expect, test } from "vitest";
import { advanceRuntime } from "../src/render/game";
import type { GameRuntime } from "../src/render/types";
import { baseState } from "./support";

describe("render game runtime", () => {
  test("pause freezes simulation and background animation", () => {
    const runtime = pausedRuntime();
    const tick = runtime.state.tick;
    const worldX = runtime.worldX;

    advanceRuntime(runtime, 1);

    expect(runtime.state.tick).toBe(tick);
    expect(runtime.worldX).toBe(worldX);
    expect(runtime.frameTime).toBe(0);
  });
});

function pausedRuntime(): GameRuntime {
  return {
    state: baseState(78),
    assets: {} as GameRuntime["assets"],
    audio: { apply: () => undefined, play: () => undefined, debug: () => ({}) },
    floats: [],
    effects: [],
    worldX: 12,
    frameTime: 0,
    paused: true,
    floatId: 1,
    effectId: 1,
  };
}
