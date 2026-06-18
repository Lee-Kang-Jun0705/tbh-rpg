import { describe, expect, test } from "vitest";
import { monsterKinds } from "../src/data/monsters";
import { createRng, type Rng } from "../src/sim/rng";
import { spawnBoss, spawnEnemy } from "../src/sim/spawn";
import { step } from "../src/sim/tick";
import type { Entity } from "../src/sim/types";
import { baseState } from "./support";

describe("spawn", () => {
  test("spawnEnemy is deterministic for same state and seed", () => {
    const a = spawnEnemy(baseState(11), createRng(11));
    const b = spawnEnemy(baseState(11), createRng(11));

    expect(a).toEqual(b);
  });

  test("spawned enemy uses next enemy id", () => {
    const state = { ...baseState(1), nextEnemyId: 9 };
    const enemy = spawnEnemy(state, createRng(1));

    expect(enemy.id).toBe("enemy-9");
    expect(enemy.kind).toBe("enemy");
  });

  test("monster roster meets 50+ original parity target", () => {
    const unique = new Set(monsterKinds.map((kind) => kind.id));

    expect(monsterKinds.length).toBeGreaterThanOrEqual(50);
    expect(unique.size).toBe(monsterKinds.length);
  });

  test("high level spawn uses broad monster roster", () => {
    const state = { ...baseState(2), player: { ...baseState(2).player, level: 80 } };
    const seen = new Set(Array.from({ length: 200 }, (_, i) => spawnEnemy(state, createRng(i + 1)).monster));

    expect(seen.size).toBeGreaterThanOrEqual(20);
  });

  test("high level spawn can create elite enemy with gameplay metadata", () => {
    const base = baseState(8);
    const state = { ...base, player: { ...base.player, level: 80 } };
    const enemy = spawnEnemy(state, sequenceRng([0.5, 0.5, 0.5, 0, 0, 0]));

    expect(enemy.eliteAffix).toBe("frenzy");
    expect(enemy.eliteTitle).toBe("광분");
    expect(enemy.eliteRewardMul).toBeGreaterThan(1);
  });

  test("late difficulty monsters become staged threats", () => {
    const early = spawnEnemy(baseState(12), createRng(12));
    const base = baseState(12);
    const progress = { act: 3, stage: 10, difficulty: 4, stageKills: 10, bossKills: 0, stageStartedTick: 0 };
    const state = { ...base, progress, player: { ...base.player, level: 110 } };
    const late = spawnEnemy(state, createRng(12));

    expect(late.level).toBeGreaterThanOrEqual(119);
    expect(late.maxHp).toBeGreaterThan(early.maxHp * 40);
    expect(late.power).toBeGreaterThan(early.power * 40);
  });

  test("late normal waves spawn as role-based packs", () => {
    const base = baseState(21);
    const progress = { act: 3, stage: 9, difficulty: 4, stageKills: 0, bossKills: 0, stageStartedTick: 0 };
    const next = step({ ...base, progress, player: { ...base.player, level: 120 }, enemies: [] }, 0);
    const ranges = new Set(next.enemies.map((enemy) => enemy.range));
    const levels = next.enemies.map((enemy) => enemy.level);
    const xSpread = Math.max(...next.enemies.map((enemy) => enemy.pos.x)) - Math.min(...next.enemies.map((enemy) => enemy.pos.x));

    expect(next.enemies).toHaveLength(4);
    expect(ranges.size).toBeGreaterThan(1);
    expect(Math.max(...levels) - Math.min(...levels)).toBeGreaterThanOrEqual(2);
    expect(xSpread).toBeGreaterThanOrEqual(24);
    expect(next.nextEnemyId).toBe(base.nextEnemyId + 4);
  });

  test("late wave replenishment keeps missing pack roles", () => {
    const base = baseState(22);
    const progress = { act: 3, stage: 9, difficulty: 4, stageKills: 0, bossKills: 0, stageStartedTick: 0 };
    const wave = step({ ...base, progress, player: { ...base.player, level: 120 }, enemies: [] }, 0);
    const survivor = { ...wave.enemies[0], cooldown: 99 };
    const heroes = wave.heroes.map((hero) => ({ ...hero, cooldown: 99 }));
    const next = step({ ...wave, heroes, player: { ...heroes[0], exp: wave.player.exp, gold: wave.player.gold }, enemies: [survivor] }, 0);
    const added = next.enemies.filter((enemy) => enemy.id !== survivor.id);

    expect(added).toHaveLength(3);
    expect(added.map((enemy) => enemy.packRoleIndex)).toEqual([1, 2, 3]);
    expect(added.map((enemy) => enemy.range)).toEqual([16, 28, 18]);
    expect(new Set(added.map((enemy) => enemy.pos.x)).size).toBe(3);
    expect(next.nextEnemyId).toBe(wave.nextEnemyId + 3);
  });

  test("late wave replenishment restores missing backline role", () => {
    const base = baseState(23);
    const progress = { act: 3, stage: 9, difficulty: 4, stageKills: 0, bossKills: 0, stageStartedTick: 0 };
    const wave = step({ ...base, progress, player: { ...base.player, level: 120 }, enemies: [] }, 0);
    const survivors = [wave.enemies[0], wave.enemies[1], wave.enemies[3]].map(freezeEnemy);
    const heroes = wave.heroes.map((hero) => ({ ...hero, cooldown: 99 }));
    const next = step({ ...wave, heroes, player: { ...heroes[0], exp: wave.player.exp, gold: wave.player.gold }, enemies: survivors }, 0);
    const survivorIds = new Set(survivors.map((enemy) => enemy.id));
    const added = next.enemies.filter((enemy) => !survivorIds.has(enemy.id));

    expect(added).toHaveLength(1);
    expect(added[0].packRoleIndex).toBe(2);
    expect(added[0].range).toBe(28);
    expect(next.nextEnemyId).toBe(wave.nextEnemyId + 1);
  });

  test("late wave replenishment ignores survivor array order", () => {
    const base = baseState(24);
    const progress = { act: 3, stage: 9, difficulty: 4, stageKills: 0, bossKills: 0, stageStartedTick: 0 };
    const wave = step({ ...base, progress, player: { ...base.player, level: 120 }, enemies: [] }, 0);
    const survivors = [wave.enemies[3], wave.enemies[0]].map(freezeEnemy);
    const heroes = wave.heroes.map((hero) => ({ ...hero, cooldown: 99 }));
    const next = step({ ...wave, heroes, player: { ...heroes[0], exp: wave.player.exp, gold: wave.player.gold }, enemies: survivors }, 0);
    const survivorIds = new Set(survivors.map((enemy) => enemy.id));
    const added = next.enemies.filter((enemy) => !survivorIds.has(enemy.id));

    expect(added.map((enemy) => enemy.packRoleIndex)).toEqual([1, 2]);
    expect(added.map((enemy) => enemy.range)).toEqual([16, 28]);
    expect(next.nextEnemyId).toBe(wave.nextEnemyId + 2);
  });

  test("late bosses inherit the staged threat curve", () => {
    const earlyBoss = spawnBoss({ ...baseState(15), progress: { ...baseState(15).progress, stageKills: 10 } });
    const base = baseState(15);
    const progress = { act: 3, stage: 10, difficulty: 4, stageKills: 10, bossKills: 0, stageStartedTick: 0 };
    const lateBoss = spawnBoss({ ...base, progress, player: { ...base.player, level: 120 } });

    expect(lateBoss.maxHp).toBeGreaterThan(earlyBoss.maxHp * 50);
    expect(lateBoss.power).toBeGreaterThan(earlyBoss.power * 50);
  });
});

function sequenceRng(values: number[]): Rng {
  let index = 0;
  const rng = (() => {
    rng.calls += 1;
    return values[index++] ?? 0;
  }) as Rng;
  rng.seed = 0;
  rng.calls = 0;
  return rng;
}

function freezeEnemy(enemy: Entity): Entity {
  return { ...enemy, cooldown: 99 };
}
