import { describe, expect, test } from "vitest";
import { heroClasses } from "../src/data/classes";
import { classBuildPlan, gearFit, preferredTypes } from "../src/sim/classBuilds";
import { createHero } from "../src/sim/heroes";
import { autoEquipBest } from "../src/sim/items";
import type { EquipmentSlot, Item, ItemStats, ItemType } from "../src/sim/types";

describe("class build guidance", () => {
  test("each mercenary has slot and stat recommendations", () => {
    expect(preferredTypes("mage", "weapon")).toContain("staff");
    expect(preferredTypes("rogue", "weapon")).toContain("dagger");
    expect(preferredTypes("ranger", "weapon")).toContain("bow");
    expect(preferredTypes("paladin", "weapon")).toContain("sword");
    expect(classBuildPlan("archer").stats).toEqual(expect.arrayContaining(["penetration", "critChance"]));
    for (const cls of heroClasses) {
      expect(classBuildPlan(cls).weapon.length).toBeGreaterThan(0);
      expect(classBuildPlan(cls).armor.length).toBeGreaterThan(0);
      expect(classBuildPlan(cls).stats.length).toBeGreaterThanOrEqual(4);
    }
  });

  test("gearFit scores matching class equipment higher than mismatched gear", () => {
    const good = { ...createHero("mage", 0), equipment: { weapon: gear("staff", "weapon", { elementalDamage: 1 }), accessory: gear("amulet", "accessory", { cooldownReduction: 0.1 }) } };
    const bad = { ...createHero("mage", 0), equipment: { weapon: gear("dagger", "weapon", { attackSpeed: 0.2 }), armor: gear("gloves", "armor", { defense: 1 }) } };

    expect(gearFit(good).score).toBeGreaterThan(gearFit(bad).score);
    expect(gearFit(good).missing).not.toContain("elementalDamage");
  });

  test("autoEquipBest prefers class matching gear over raw score traps", () => {
    const bow = gear("bow", "weapon", { power: 220, attackSpeed: 0.2 }, "old-bow", 220);
    const staff = gear("staff", "weapon", { power: 160, elementalDamage: 1, cooldownReduction: 0.3 }, "mage-staff", 160);
    const mage = { ...createHero("mage", 0), equipment: { weapon: bow } };
    const archer = { ...createHero("archer", 1), equipment: { weapon: gear("bow", "weapon", { power: 190 }, "archer-bow", 190) } };
    const next = autoEquipBest([mage, archer], staff);

    expect(next[0].equipment?.weapon?.id).toBe("mage-staff");
    expect(next[1].equipment?.weapon?.id).toBe("archer-bow");
  });
});

function gear(type: ItemType, slot: EquipmentSlot, stats: ItemStats, id = `${type}-${slot}`, power = 10): Item {
  return { id, name: `${type}`, slot, type, rarity: "Rare", level: 10, power, stats, affixes: [] };
}
