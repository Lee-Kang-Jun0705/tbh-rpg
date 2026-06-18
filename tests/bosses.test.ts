import { describe, expect, test } from "vitest";
import { bossForProgress } from "../src/data/bosses";
import { evaluateAchievements } from "../src/sim/achievements";
import { spawnBoss } from "../src/sim/spawn";
import { step } from "../src/sim/tick";
import type { ProgressState } from "../src/sim/types";
import { baseState } from "./support";

describe("boss campaign", () => {
  test("maps the full 3 act x 10 stage x 4 tier campaign to distinct bosses", () => {
    const bosses = campaign().map(bossForProgress);
    const ids = new Set(bosses.map((boss) => boss.id));
    const patterns = new Set(bosses.map((boss) => boss.pattern));
    const lootLabels = new Set(bosses.map((boss) => boss.loot.label));

    expect(ids.size).toBe(120);
    expect(patterns.size).toBeGreaterThanOrEqual(12);
    expect(lootLabels.size).toBeGreaterThanOrEqual(10);
    expect(bosses.every((boss) => boss.loot.types.length > 0)).toBe(true);
  });

  test("spawnBoss applies boss title, pattern, and late-tier scaling", () => {
    const early = spawnBoss({ ...baseState(1), progress: progress(1, 1, 1) });
    const late = spawnBoss({ ...baseState(1), progress: progress(4, 3, 10) });

    expect(early.bossId).toBe("tier1-act1-stage1-crusher");
    expect(early.bossTitle).toContain("A1-1");
    expect(early.bossLootLabel).toBeTruthy();
    expect(late.bossId).not.toBe(early.bossId);
    expect(late.maxHp).toBeGreaterThan(early.maxHp);
  });

  test("difficulty clear achievements use recorded clear history", () => {
    const state = { ...baseState(2), achievements: { ...baseState(2).achievements, clearedDifficulties: [1, 2] } };
    const next = evaluateAchievements(state);

    expect(next.achievements.unlocked).toContain("difficulty-normal");
    expect(next.achievements.unlocked).toContain("difficulty-nightmare");
    expect(next.achievements.unlocked).not.toContain("difficulty-hell");
  });

  test("crusher boss pattern applies real splash damage and event", () => {
    const state = bossFight("crusher", 200);
    const next = step(state, 0);

    expect(next.heroes.every((hero) => hero.hp < 100)).toBe(true);
    expect(next.events?.some((event) => event.skillId === "boss_crusher")).toBe(true);
  });

  test("reaver boss pattern heals from its strike", () => {
    const state = bossFight("reaver", 100);
    const next = step(state, 0);

    expect(next.enemies[0].hp).toBeGreaterThan(100);
    expect(next.events?.some((event) => event.skillId === "boss_reaver")).toBe(true);
  });

  test("spike boss patterns leave a first-hit response window", () => {
    for (const pattern of ["executioner", "bombardier"]) {
      const next = step(bossFight(pattern, 200, 24), 0);

      expect(next.heroes[0].hp).toBeGreaterThanOrEqual(Math.ceil(next.heroes[0].maxHp * 0.15));
      expect(next.events?.some((event) => event.skillId === `boss_${pattern}`)).toBe(true);
    }
  });
});

function campaign(): ProgressState[] {
  return Array.from({ length: 4 }, (_, tier) => tier + 1).flatMap((difficulty) =>
    Array.from({ length: 3 }, (_, act) => act + 1).flatMap((act) =>
      Array.from({ length: 10 }, (_, stage) => progress(difficulty, act, stage + 1)),
    ),
  );
}

function progress(difficulty: number, act: number, stage: number): ProgressState {
  return { difficulty, act, stage, stageKills: 10, bossKills: 0, stageStartedTick: 0 };
}

function bossFight(pattern: string, bossHp: number, power = 20) {
  const state = baseState(5);
  const heroes = state.heroes.map((hero, index) => ({ ...hero, hp: 100, maxHp: 100, cooldown: 9, pos: { x: index * 10, y: 0 } }));
  const boss = { ...state.player, id: `boss-${pattern}`, kind: "enemy" as const, boss: true, bossPattern: pattern, hp: bossHp, maxHp: 200, power, defense: 0, range: 120, pos: { x: 5, y: 0 }, cooldown: 0 };
  return { ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [boss] };
}
