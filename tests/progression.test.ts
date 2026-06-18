import { describe, expect, test } from "vitest";
import { enemyPowerStage, enemyStatAt, expForLevel, gainExp } from "../src/sim/progression";
import type { PlayerEntity } from "../src/sim/types";

function player(): PlayerEntity {
  return {
    id: "player",
    kind: "player",
    cls: "mage",
    level: 1,
    hp: 30,
    maxHp: 30,
    power: 5,
    defense: 1,
    range: 58,
    pos: { x: 0, y: 0 },
    facing: 1,
    cooldown: 0,
    motion: "idle",
    exp: 0,
    gold: 0,
  };
}

describe("progression", () => {
  test("expForLevel is strictly increasing", () => {
    expect(expForLevel(2)).toBeGreaterThan(expForLevel(1));
    expect(expForLevel(10)).toBeGreaterThan(expForLevel(9));
  });

  test("enemyStatAt grows monotonically", () => {
    const low = enemyStatAt(1);
    const high = enemyStatAt(5);

    expect(high.maxHp).toBeGreaterThanOrEqual(low.maxHp);
    expect(high.power).toBeGreaterThanOrEqual(low.power);
  });

  test("enemyStatAt uses staged threat spikes after early game", () => {
    const mid = enemyStatAt(40);
    const late = enemyStatAt(90);

    expect(enemyPowerStage(1)).toMatchObject({ stage: 1, minLevel: 1, hpMul: 1.08, powerMul: 1.08 });
    expect(enemyPowerStage(31)).toMatchObject({ stage: 4, minLevel: 31 });
    expect(mid.maxHp).toBeGreaterThan((14 + 40 * 6) * 1.8);
    expect(late.power).toBeGreaterThan((3 + 90 * 2) * 2.6);
  });

  test("enemy rewards grow slower than threat stats", () => {
    const early = enemyStatAt(10);
    const late = enemyStatAt(90);
    const threatGrowth = late.maxHp / early.maxHp;
    const rewardGrowth = late.exp / early.exp;

    expect(enemyPowerStage(1).rewardMul).toBeLessThan(1);
    expect(threatGrowth).toBeGreaterThan(rewardGrowth * 2.4);
  });

  test("gainExp levels up and keeps remaining exp", () => {
    const gained = gainExp(player(), expForLevel(1) + 3);

    expect(gained.level).toBe(2);
    expect(gained.exp).toBe(3);
    expect(gained.hp).toBe(gained.maxHp);
  });
});
