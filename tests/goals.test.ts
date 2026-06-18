import { describe, expect, test } from "vitest";
import { visibleGoals } from "../src/sim/goals";
import { baseState } from "./support";

describe("late progression goals", () => {
  test("summarizes the next stage boss and long boss ladder", () => {
    const state = { ...baseState(41), progress: { ...baseState(41).progress, stageKills: 6, bossKills: 42 } };
    const goals = visibleGoals(state);

    expect(goals[0]).toMatchObject({ id: "next-boss", progress: 6, total: 10 });
    expect(goals[0].detail).toContain("파밍 목표");
    expect(goals[0].detail).toContain("드랍");
    expect(goals[0].detail).toContain("새벽 폐허");
    expect(goals[1]).toMatchObject({ id: "boss-ladder", progress: 42, total: 120 });
  });

  test("points late players at the next missing gear tier", () => {
    const state = {
      ...baseState(42),
      achievements: { ...baseState(42).achievements, obtainedRarities: ["Arcana", "Beyond", "Celestial", "Divine"] },
    };
    const goals = visibleGoals(state);

    expect(goals.some((goal) => goal.detail.includes("Cosmic"))).toBe(true);
  });

  test("surfaces boss pity progress on the next gear goal", () => {
    const state = { ...baseState(43), rewards: { ...baseState(43).rewards, bossPity: 5 } };
    const goals = visibleGoals(state);
    const gear = goals.find((goal) => goal.id === "gear-tier");

    expect(gear).toBeTruthy();
    expect(gear?.detail).toContain("보스 보정 5/6");
  });

  test("keeps boss farming plan explicit even before pity starts", () => {
    const state = { ...baseState(44), rewards: { ...baseState(44).rewards, bossPity: 0 } };
    const goals = visibleGoals(state);

    expect(goals[0].detail).toContain("파밍 목표");
    expect(goals[0].detail).toContain("보스 보정 0/6");
    expect(goals[0].detail).toContain("추천");
  });

  test("rotates cube progress into visible goals when boss pity stalls", () => {
    const state = { ...baseState(45), cube: { ...baseState(45).cube, level: 12 }, rewards: { ...baseState(45).rewards, bossPity: 5 } };
    const goals = visibleGoals(state);

    expect(goals.map((goal) => goal.id)).toEqual(["next-boss", "gear-tier", "cube-level"]);
  });
});
