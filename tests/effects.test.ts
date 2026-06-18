import { describe, expect, test } from "vitest";
import { collectEffects } from "../src/render/events";
import { baseState } from "./support";

const bossPatterns = [
  "crusher", "duelist", "bulwark", "sniper",
  "rusher", "hexer", "reaver", "warden",
  "summoner", "bombardier", "frostbinder", "executioner",
] as const;
const newClassSkills = [
  "knight_bash", "knight_guard", "knight_linebreak",
  "ranger_quickshot", "ranger_volley", "ranger_snare",
  "sorcerer_chain", "sorcerer_orb", "sorcerer_field",
  "paladin_strike", "paladin_heal", "paladin_aegis",
  "druid_thorns", "druid_roots", "druid_bloom",
] as const;

describe("boss visual effects", () => {
  test("each boss pattern maps to a distinct effect sprite", () => {
    const sprites = bossPatterns.map((pattern) => bossSprite(pattern));

    expect(new Set(sprites).size).toBe(bossPatterns.length);
    expect(sprites).not.toContain("spark");
  });

  test("new class active skills use visible class-specific effects", () => {
    const sprites = newClassSkills.flatMap((skillId) => skillSprites(skillId));

    expect(sprites).not.toContain("spark");
    expect(new Set(sprites).size).toBeGreaterThanOrEqual(8);
    expect(newClassSkills.every((skillId) => skillSprites(skillId).length >= 2)).toBe(true);
  });

  test("ranged attacks use projectile sprites instead of melee slashes", () => {
    expect(skillSprites("basic_arrow_archer")).toContain("projectile_arrow");
    expect(skillSprites("archer_pierce")).toContain("projectile_arrow");
    expect(skillSprites("archer_pierce")).not.toContain("slash_curve");
    expect(skillSprites("ranger_quickshot")).toContain("projectile_arrow");
    expect(skillSprites("basic_magic_mage")).toContain("projectile_magic");
  });
});

function bossSprite(pattern: (typeof bossPatterns)[number]) {
  const base = baseState(41);
  const next = { ...base, events: [bossEvent(pattern)] };
  return collectEffects(base, next, 1)[0]?.sprite;
}

function bossEvent(pattern: string) {
  return { text: pattern, x: 0, y: 0, color: "#fff", skillId: `boss_${pattern}`, targetX: 4, targetY: 0 };
}

function skillSprites(skillId: string) {
  const base = baseState(41);
  const next = { ...base, events: [skillEvent(skillId)] };
  return collectEffects(base, next, 1).map((effect) => effect.sprite);
}

function skillEvent(skillId: string) {
  return { text: skillId, x: 0, y: 0, color: "#fff", skillId, targetX: 4, targetY: 0 };
}
