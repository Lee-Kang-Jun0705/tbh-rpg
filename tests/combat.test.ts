import { describe, expect, test } from "vitest";
import { dist, hit, isDead, nearest } from "../src/sim/combat";
import type { Entity } from "../src/sim/types";

function entity(id: string, x: number, y = 0): Entity {
  return {
    id,
    kind: "enemy",
    cls: "warrior",
    level: 1,
    hp: 10,
    maxHp: 10,
    power: 3,
    defense: 1,
    range: 12,
    pos: { x, y },
    facing: 1,
    cooldown: 0,
    motion: "idle",
  };
}

describe("combat", () => {
  test("hit has a minimum damage boundary", () => {
    const attacker = { ...entity("a", 0), power: 1 };
    const defender = { ...entity("d", 0), defense: 99 };

    expect(hit(attacker, defender)).toBe(1);
  });

  test("nearest uses earlier index as deterministic tie-break", () => {
    const from = entity("from", 0);
    const first = entity("first", 5);
    const second = entity("second", -5);

    expect(nearest(from, [first, second])).toBe(first);
  });

  test("dist and isDead expose simple boundaries", () => {
    expect(dist(entity("a", 0), entity("b", 3, 4))).toBe(5);
    expect(isDead({ ...entity("dead", 0), hp: 0 })).toBe(true);
  });
});
