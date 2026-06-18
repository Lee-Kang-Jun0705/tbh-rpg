import { describe, expect, test } from "vitest";
import { itemCatalog } from "../src/data/itemCatalog";
import { rarities, rarityRank } from "../src/data/items";
import { createHero, heroStats, withPrimary } from "../src/sim/heroes";
import { createRng, type Rng } from "../src/sim/rng";
import { activeSetBonuses, autoEquipBest, equipmentStats, itemScore, makeItem, makeItemAtLeastRarity, monsterLootBias, pickRarity, tryDropItem } from "../src/sim/items";
import { partySynergyStats } from "../src/sim/partySynergy";
import type { Entity, Item, ItemStats } from "../src/sim/types";
import { baseState } from "./support";

describe("items", () => {
  test("makeItem is deterministic from injected rng", () => {
    const first = makeItem(createRng(123), 12, 0.05);
    const second = makeItem(createRng(123), 12, 0.05);

    expect(first).toEqual(second);
  });

  test("item catalog meets 500+ original parity target", () => {
    const unique = new Set(itemCatalog.map((item) => item.id));

    expect(itemCatalog.length).toBeGreaterThanOrEqual(500);
    expect(rarities).toEqual(["Common", "Uncommon", "Rare", "Legendary", "Immortal", "Arcana", "Beyond", "Celestial", "Divine", "Cosmic"]);
    expect(unique.size).toBe(itemCatalog.length);
  });

  test("makeItem records the catalog template it used", () => {
    const rolled = makeItem(createRng(77), 20, 0, "weapon");
    const template = itemCatalog.find((item) => item.id === rolled.templateId);

    expect(template).toBeTruthy();
    expect(template?.slot).toBe(rolled.slot);
    expect(template?.rarity).toBe(rolled.rarity);
  });

  test("pickRarity falls back away from the top rarity", () => {
    expect(pickRarity(0, 1.2, 0)).toBe("Common");
  });

  test("makeItem rolls rarity-scaled affixes", () => {
    const rolled = makeItem(fixedRng([0.93, 0, 0, 0, 0, 0, 0]), 1, 0);

    expect(rolled.rarity).toBe("Legendary");
    expect(rolled.affixes.length).toBeGreaterThanOrEqual(2);
    expect(rolled.affixes.length).toBeLessThanOrEqual(3);
  });

  test("makeItem can roll set gear on rare items", () => {
    const rolled = makeItem(fixedRng([0.93, 0, 0, 0, 0, 0, 0]), 8, 0, "weapon");

    expect(rolled.rarity).toBe("Legendary");
    expect(rolled.setId).toBe("vanguard");
    expect(rolled.name).toContain("선봉");
  });

  test("high threat can produce original top rarity gear", () => {
    const rolled = makeItem(fixedRng([0.9999, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 100, 0, "weapon");

    expect(rolled.rarity).toBe("Cosmic");
    expect(rarityRank(rolled.rarity)).toBeGreaterThan(rarityRank("Divine"));
    expect(rolled.affixes.length).toBe(7);
  });

  test("makeItemAtLeastRarity preserves chase rolls while flooring bad rolls", () => {
    const low = makeItemAtLeastRarity(fixedRng([0.01, 0, 0, 0, 0, 0]), 1, "Immortal", 0, "weapon");
    const high = makeItemAtLeastRarity(fixedRng([0.9999, 0, 0, 0, 0, 0, 0]), 100, "Immortal", 0, "weapon");

    expect(low.rarity).toBe("Immortal");
    expect(high.rarity).toBe("Cosmic");
  });

  test("equipmentStats applies two-piece set bonuses", () => {
    const hero = createHero("warrior", 0);
    const weapon = { ...item("storm-blade", "weapon", { power: 3 }), setId: "storm" as const };
    const armor = { ...item("storm-plate", "armor", { defense: 2 }), setId: "storm" as const };

    expect(equipmentStats({ ...hero, equipment: { weapon, armor } }).attackSpeed).toBe(0.1);
  });

  test("equipmentStats exposes active three-piece set bonuses", () => {
    const hero = createHero("warrior", 0);
    const equipment = {
      weapon: { ...item("storm-blade", "weapon", { power: 3 }), setId: "storm" as const },
      armor: { ...item("storm-plate", "armor", { defense: 2 }), setId: "storm" as const },
      accessory: { ...item("storm-ring", "accessory", { maxHp: 5 }), setId: "storm" as const },
    };

    expect(equipmentStats({ ...hero, equipment }).critChance).toBe(0.08);
    expect(activeSetBonuses(equipment)).toEqual([{ id: "storm", pieces: 3, stats: { attackSpeed: 0.1, critChance: 0.08 } }]);
  });

  test("passive class skills contribute to derived combat stats", () => {
    expect(equipmentStats(createHero("mage", 0)).power).toBe(5);
    expect(equipmentStats(createHero("warrior", 0)).defense).toBe(4);
    expect(equipmentStats(createHero("archer", 0)).critChance).toBe(0.08);
    expect(equipmentStats(createHero("rogue", 0)).attackSpeed).toBe(0.15);
    expect(equipmentStats(createHero("priest", 0)).maxHp).toBe(20);
    expect(equipmentStats(createHero("knight", 0)).defense).toBe(6);
    expect(equipmentStats(createHero("ranger", 0)).attackSpeed).toBe(0.12);
    expect(equipmentStats(createHero("sorcerer", 0)).elementalDamage).toBe(0.2);
    expect(equipmentStats(createHero("paladin", 0)).maxHp).toBe(24);
    expect(equipmentStats(createHero("druid", 0)).lifeSteal).toBe(0.05);
  });

  test("passive core stats are applied to synced party heroes", () => {
    const heroes = [createHero("mage", 0), createHero("warrior", 1), createHero("archer", 2)];
    const state = { ...baseState(21), heroes, player: { ...heroes[0], exp: 0, gold: 0 } };
    const synced = withPrimary(state);
    const synergy = partySynergyStats(heroes.map((hero) => hero.cls));

    expect(synced.heroes[0].power).toBe(heroStats("mage", 1).power + 5 + (synergy.power ?? 0));
    expect(synced.heroes[1].defense).toBe(heroStats("warrior", 1).defense + 4);
  });

  test("autoEquipBest replaces only a weaker same-slot item", () => {
    const hero = createHero("warrior", 0);
    const weak = item("weak", "weapon", { power: 1 });
    const strong = item("strong", "weapon", { power: 8 });
    const equipped = autoEquipBest([{ ...hero, equipment: { weapon: weak } }], strong);

    expect(equipped[0].equipment?.weapon?.id).toBe("strong");
    expect(itemScore(strong)).toBeGreaterThan(itemScore(weak));
  });

  test("autoEquipBest keeps a stronger equipped item", () => {
    const hero = createHero("warrior", 0);
    const strong = item("strong", "weapon", { power: 8 });
    const weak = item("weak", "weapon", { power: 1 });
    const equipped = autoEquipBest([{ ...hero, equipment: { weapon: strong } }], weak);

    expect(equipped[0].equipment?.weapon?.id).toBe("strong");
  });

  test("item find controls real combat drop chance", () => {
    expect(tryDropItem(fixedRng([0.1]), enemy(), 0)).toBeUndefined();
    expect(tryDropItem(fixedRng([0.1, 0, 0, 0, 0, 0, 0]), enemy(), 0.2)).toBeTruthy();
  });

  test("monster families bias drops toward varied equipment", () => {
    const skeletonDrop = tryDropItem(fixedRng([0, 0, 0, 0, 0, 0, 0]), enemy("ancient-skeleton"), 0);
    const ghostDrop = tryDropItem(fixedRng([0, 0, 0, 0, 0, 0, 0]), enemy("venom-ghost"), 0);

    expect(monsterLootBias(enemy("spider"))).toEqual({ slot: "armor", types: ["boots", "gloves"] });
    expect(skeletonDrop?.slot).toBe("weapon");
    expect(["sword", "axe"]).toContain(skeletonDrop?.type);
    expect(ghostDrop?.slot).toBe("accessory");
    expect(["ring", "amulet"]).toContain(ghostDrop?.type);
  });
});

function fixedRng(values: number[]): Rng {
  let index = 0;
  const rng = (() => {
    rng.calls += 1;
    return values[index++] ?? 0;
  }) as Rng;
  rng.seed = 0;
  rng.calls = 0;
  return rng;
}

function item(id: string, slot: Item["slot"], stats: ItemStats): Item {
  return {
    id,
    name: id,
    slot,
    stats,
    rarity: "Common",
    affixes: [],
    level: 1,
    power: 0,
  };
}

function enemy(monster?: string): Entity {
  return { ...createHero("warrior", 0), id: "enemy-1", kind: "enemy", level: 1, pos: { x: 0, y: 0 }, monster };
}
