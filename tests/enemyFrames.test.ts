import { describe, expect, test } from "vitest";
import { enemyFrameFor, monsterFamily } from "../src/render/enemyFrames";
import { petMonsterFamily } from "../src/render/petVisuals";
import { petDefs, supporterPetDefs } from "../src/sim/pets";

describe("enemy animation frames", () => {
  test("maps monster variants to animated family sheets", () => {
    expect(monsterFamily("ancient-goblin")).toBe("goblin");
    expect(enemyFrameFor("ancient-goblin", "walk", 0)?.sheet).toBe("goblin");
    expect(enemyFrameFor("abyss-skeleton", "walk", 0)?.sheet).toBe("undead");
    expect(enemyFrameFor("venom-ghost", "walk", 0)?.sheet).toBe("ghost");
    expect(enemyFrameFor("ancient-frostturtle", "walk", 0)?.sheet).toBe("frostturtle");
  });

  test("walk animations advance frames without changing cell size", () => {
    const first = enemyFrameFor("slime", "walk", 0);
    const next = enemyFrameFor("slime", "walk", 8);

    expect(first?.frame).toBe(0);
    expect(next?.frame).toBe(1);
    expect(next?.cell.w).toBe(first?.cell.w);
  });

  test("all visible families have runtime animation sheets", () => {
    const families = monsterFamilies();
    const sheets = families.map((family) => enemyFrameFor(family, "walk", 9)?.sheet);

    expect(sheets.every(Boolean)).toBe(true);
    expect(new Set(sheets).size).toBeGreaterThanOrEqual(13);
    expect(enemyFrameFor("skeleton", "walk", 0)?.profile).toBe("skeleton");
    expect(enemyFrameFor("skeleton", "dead", 16)?.cell.h).toBe(48);
  });

  test("every buyable pet resolves to an animated companion family", () => {
    const sheets = petDefs.map((pet) => enemyFrameFor(petMonsterFamily(pet.id), "walk", 9)?.sheet);

    expect(sheets.every(Boolean)).toBe(true);
    expect(new Set(sheets).size).toBeGreaterThanOrEqual(4);
  });

  test("supporter pets also resolve to visible runtime sprites", () => {
    const sheets = supporterPetDefs.map((pet) => enemyFrameFor(petMonsterFamily(pet.id), "walk", 9)?.sheet);

    expect(sheets.every(Boolean)).toBe(true);
    expect(new Set(sheets).size).toBeGreaterThanOrEqual(2);
  });

  test("small enemy families stay readable at runtime scale", () => {
    const families = monsterFamilies();
    const heights = families.map((family) => {
      const frame = enemyFrameFor(family, "walk", 0);
      return Math.round((frame?.cell.h ?? 0) * (frame?.scale ?? 0) * 0.9);
    });

    expect(Math.min(...heights)).toBeGreaterThanOrEqual(34);
  });

  test("boss patterns use dedicated motion profiles and non-idle damage frames", () => {
    const patterns = [
      "crusher",
      "duelist",
      "bulwark",
      "sniper",
      "rusher",
      "hexer",
      "reaver",
      "warden",
      "summoner",
      "bombardier",
      "frostbinder",
      "executioner",
    ];
    const frames = patterns.map((pattern) => enemyFrameFor("ancient-goblin", "attack", 0, pattern));
    const hit = enemyFrameFor("ancient-goblin", "hit", 1, "crusher");
    const dead = enemyFrameFor("ancient-goblin", "dead", 2, "crusher");

    expect(new Set(frames.map((frame) => frame?.profile)).size).toBe(patterns.length);
    expect(frames.every((frame) => frame?.profile.startsWith("boss-"))).toBe(true);
    expect(hit?.cell).not.toEqual(enemyFrameFor("ancient-goblin", "idle", 0)?.cell);
    expect(dead?.cell).not.toEqual(enemyFrameFor("ancient-goblin", "idle", 0)?.cell);
  });
});

function monsterFamilies(): string[] {
  return [
    "slime", "bat", "goblin", "skeleton", "orc", "demon", "zombie", "spider", "ghost", "witch", "brute",
    "beetle", "cactus", "crystal", "eyerock", "flameeye", "frostturtle",
  ];
}
