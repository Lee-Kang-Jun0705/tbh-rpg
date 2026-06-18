import { describe, expect, test } from "vitest";
import { manualStrike, manualStrikeCooldownTicks, manualStrikeWait } from "../src/sim/manual";
import type { Entity } from "../src/sim/types";
import { baseState } from "./support";

describe("manual combat", () => {
  test("manual strike damages a real enemy and starts cooldown", () => {
    const state = withEnemy(baseState(31), enemy("mob", 80));
    const struck = manualStrike(state);
    const blocked = manualStrike(struck);

    expect(struck.enemies[0].hp).toBeLessThan(80);
    expect(struck.manual.strikes).toBe(1);
    expect(manualStrikeWait(struck)).toBe(manualStrikeCooldownTicks);
    expect(blocked.enemies[0].hp).toBe(struck.enemies[0].hp);
  });

  test("manual strike prioritizes bosses and builds combo after cooldown", () => {
    const state = withEnemy(baseState(32), enemy("mob", 80), { ...enemy("boss", 200), boss: true });
    const first = manualStrike(state);
    const ready = { ...first, tick: first.tick + manualStrikeCooldownTicks };
    const second = manualStrike(ready);

    expect(first.enemies.find((item) => item.id === "boss")?.hp).toBeLessThan(200);
    expect(second.manual.combo).toBe(2);
    expect(second.manual.strikes).toBe(2);
  });
});

function withEnemy(state: ReturnType<typeof baseState>, ...enemies: Entity[]) {
  return { ...state, enemies };
}

function enemy(id: string, hp: number): Entity {
  return { id, kind: "enemy", cls: "warrior", level: 1, hp, maxHp: hp, power: 1, defense: 0, range: 12, pos: { x: 20, y: 0 }, facing: -1, cooldown: 0, motion: "idle" };
}
