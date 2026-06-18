import { describe, expect, test } from "vitest";
import {
  alchemyEquipped,
  awakenEquipped,
  craftEquipped,
  decorateEquipped,
  enhanceEquipped,
  engraveEquipped,
  extractEquipped,
  fuseEquipped,
  inscribeEquipped,
  offerCube,
  salvageEquipped,
  synthesizeStashItems,
} from "../src/sim/cube";
import { rarityRank } from "../src/data/items";
import { equipmentStats } from "../src/sim/items";
import type { EquipmentSlot, Item, ItemStats, SimState } from "../src/sim/types";
import { baseState } from "./support";

describe("cube item meta", () => {
  test("salvageEquipped removes gear and grants dust", () => {
    const state = equippedState("weapon", item("old-blade", "weapon", { power: 6 }));
    const next = salvageEquipped(state, 0, "weapon");

    expect(next.heroes[0].equipment?.weapon).toBeUndefined();
    expect(next.player.equipment?.weapon).toBeUndefined();
    expect(next.cube.dust).toBeGreaterThan(0);
    expect(next.cube.salvages).toBe(1);
  });

  test("enhanceEquipped spends dust and raises item stats", () => {
    const state = { ...equippedState("weapon", item("blade", "weapon", { power: 6, attackSpeed: 0.1 })), cube: cubeState(10) };
    const next = enhanceEquipped(state, 0, "weapon");
    const upgraded = next.heroes[0].equipment?.weapon;

    expect(next.cube.dust).toBe(6);
    expect(next.cube.enhancements).toBe(1);
    expect(upgraded?.upgrade).toBe(1);
    expect(upgraded?.stats.power).toBeGreaterThan(6);
    expect(upgraded?.stats.attackSpeed).toBeGreaterThan(0.1);
  });

  test("craftEquipped spends dust and creates the chosen slot", () => {
    const state = { ...baseState(31), cube: cubeState(12) };
    const next = craftEquipped(state, 0, "armor");

    expect(next.cube.dust).toBe(2);
    expect(next.cube.crafts).toBe(1);
    expect(next.heroes[0].equipment?.armor?.slot).toBe("armor");
    expect(next.player.equipment?.armor?.slot).toBe("armor");
  });

  test("crafting accessories records original craft achievement progress", () => {
    const state = { ...baseState(32), cube: cubeState(12) };
    const next = craftEquipped(state, 0, "accessory");
    const item = next.heroes[0].equipment?.accessory;

    expect(item?.slot).toBe("accessory");
    expect(next.cube.craftedAccessories).toBe(1);
    expect(next.cube.bestCraftedAccessoryRank).toBe(rarityRank(item?.rarity ?? "Common"));
  });

  test("cube weapon crafting excludes locked class weapons", () => {
    const crafted = new Set<string>();
    for (let seed = 1; seed <= 80; seed += 1) {
      const state = { ...baseState(seed), cube: cubeState(20) };
      const next = craftEquipped(state, 0, "weapon");
      const type = next.heroes[0].equipment?.weapon?.type;
      if (type) crafted.add(type);
    }

    expect(crafted).not.toContain("dagger");
    expect([...crafted]).toEqual(expect.arrayContaining(["sword", "axe", "bow", "staff"]));
  });

  test("fuseEquipped consumes a donor item and boosts the target", () => {
    const state = twoWeaponState();
    const next = fuseEquipped(state, 0, "weapon");
    const fused = next.heroes[0].equipment?.weapon;

    expect(next.cube.dust).toBe(6);
    expect(next.cube.fusions).toBe(1);
    expect(next.cube.bestFusionRank).toBeGreaterThanOrEqual(3);
    expect(next.heroes[1].equipment?.weapon).toBeUndefined();
    expect(fused?.power).toBeGreaterThan(state.heroes[0].equipment?.weapon?.power ?? 0);
    expect(fused?.stats.power).toBeGreaterThan(10);
  });

  test("synthesizeStashItems combines nine same-rarity stash items into a higher rarity reward", () => {
    const stashItems = Array.from({ length: 9 }, (_, index) => stashItem(`common-${index}`, "Common"));
    const state = { ...baseState(91), stash: { ...baseState(91).stash, items: stashItems, stored: 9 } };
    const next = synthesizeStashItems(state, "Common");
    const reward = next.stash.items[0];

    expect(next.stash.items).toHaveLength(1);
    expect(reward.rarity).toBe("Uncommon");
    expect(rarityRank(reward.rarity)).toBe(rarityRank("Common") + 1);
    expect(next.cube.fusions).toBe(1);
    expect(next.cube.bestFusionRank).toBe(rarityRank("Uncommon"));
    expect(next.achievements.obtainedRarities).toContain("Uncommon");
  });

  test("synthesizeStashItems waits until nine matching stash items exist", () => {
    const stashItems = Array.from({ length: 8 }, (_, index) => stashItem(`common-${index}`, "Common"));
    const state = { ...baseState(92), stash: { ...baseState(92).stash, items: stashItems, stored: 8 } };
    const next = synthesizeStashItems(state, "Common");

    expect(next.stash.items).toHaveLength(8);
    expect(next.cube.fusions).toBe(0);
    expect(next.achievements.obtainedRarities).not.toContain("Uncommon");
  });

  test("synthesizeStashItems never consumes locked stash gear", () => {
    const locked = { ...stashItem("locked-common", "Common"), locked: true };
    const open = Array.from({ length: 8 }, (_, index) => stashItem(`open-${index}`, "Common"));
    const state = { ...baseState(93), stash: { ...baseState(93).stash, items: [locked, ...open], stored: 9 } };
    const next = synthesizeStashItems(state, "Common");

    expect(next.stash.items.map((gear) => gear.id)).toContain("locked-common");
    expect(next.stash.items).toHaveLength(9);
    expect(next.cube.fusions).toBe(0);
  });

  test("legacy non-synth gear can receive cube options but cannot be fused", () => {
    const state = legacyNonSynthState();
    const fused = fuseEquipped(state, 0, "weapon");
    const next = inscribeEquipped(decorateEquipped(engraveEquipped(fused, 0, "weapon"), 0, "weapon"), 0, "weapon");
    const gear = next.heroes[0].equipment?.weapon;

    expect(fused.cube.fusions).toBe(0);
    expect(fused.heroes[1].equipment?.weapon).toBeTruthy();
    expect(gear?.synthesizable).toBe(false);
    expect(gear?.engraving?.power).toBeGreaterThan(0);
    expect(gear?.decoration?.critChance).toBeGreaterThan(0);
    expect(gear?.inscription?.elementalDamage).toBeGreaterThan(0);
  });

  test("awakenEquipped spends dust once and marks the item", () => {
    const state = { ...equippedState("weapon", item("blade", "weapon", { power: 8 })), cube: cubeState(24) };
    const next = awakenEquipped(state, 0, "weapon");
    const again = awakenEquipped(next, 0, "weapon");

    expect(next.cube.dust).toBe(6);
    expect(next.cube.awakenings).toBe(1);
    expect(next.heroes[0].equipment?.weapon?.awakened).toBe(true);
    expect(next.heroes[0].equipment?.weapon?.stats.power).toBeGreaterThan(8);
    expect(again.cube).toEqual(next.cube);
  });

  test("engrave decorate and inscribe add real equipment stats", () => {
    const state = { ...equippedState("weapon", item("blade", "weapon", { power: 6 })), cube: { ...cubeState(48), level: 50 } };
    const engraved = engraveEquipped(state, 0, "weapon");
    const decorated = decorateEquipped(engraved, 0, "weapon");
    const inscribed = inscribeEquipped(decorated, 0, "weapon");
    const gear = inscribed.heroes[0].equipment?.weapon;
    const stats = equipmentStats(inscribed.heroes[0]);

    expect(inscribed.cube.engravings).toBe(1);
    expect(inscribed.cube.decorations).toBe(1);
    expect(inscribed.cube.inscriptions).toBe(1);
    expect(inscribed.cube.bestEngravingTier).toBe(5);
    expect(inscribed.cube.bestDecorationTier).toBe(5);
    expect(inscribed.cube.bestInscriptionTier).toBe(5);
    expect(inscribed.cube.level).toBeGreaterThanOrEqual(state.cube.level);
    expect(gear?.engraving?.power).toBeGreaterThan(0);
    expect(gear?.decoration?.critChance).toBeGreaterThan(0);
    expect(gear?.inscription?.elementalDamage).toBeGreaterThan(0);
    expect(stats.power).toBeGreaterThan(6);
  });

  test("engraving and decoration fill two option slots and then stop", () => {
    const state = { ...equippedState("armor", item("plate", "armor", { defense: 5 })), cube: cubeState(40) };
    const once = decorateEquipped(state, 0, "armor");
    const twice = decorateEquipped(once, 0, "armor");
    const blocked = decorateEquipped(twice, 0, "armor");

    expect(once.cube.decorations).toBe(1);
    expect(twice.cube.decorations).toBe(2);
    expect(twice.heroes[0].equipment?.armor?.decorationCount).toBe(2);
    expect(blocked.cube).toEqual(twice.cube);
    expect(blocked.heroes[0].equipment?.armor?.decoration).toEqual(twice.heroes[0].equipment?.armor?.decoration);
  });

  test("engrave decorate and inscribe can complete 2/2/2 gear slots", () => {
    const state = { ...equippedState("weapon", item("blade", "weapon", { power: 6 })), cube: { ...cubeState(80), level: 50 } };
    const next = completeGearOptions(state);
    const gear = next.heroes[0].equipment?.weapon;

    expect(gear?.engravingCount).toBe(2);
    expect(gear?.decorationCount).toBe(2);
    expect(gear?.inscriptionCount).toBe(2);
    expect(next.cube.engravings).toBe(2);
    expect(next.cube.decorations).toBe(2);
    expect(next.cube.inscriptions).toBe(2);
  });

  test("inscribeEquipped can repeat on the same item for original achievement progress", () => {
    const state = { ...equippedState("weapon", item("blade", "weapon", { power: 6 })), cube: cubeState(2400) };
    const next = repeatInscribe(state, 100);
    const gear = next.heroes[0].equipment?.weapon;

    expect(gear?.id).toBe("blade");
    expect(gear?.inscriptionCount).toBe(2);
    expect(gear?.inscriptionAttempts).toBe(100);
    expect(next.cube.inscriptions).toBe(100);
    expect(next.cube.bestSameItemInscriptions).toBe(100);
  });

  test("alchemyEquipped removes gear and converts it into gold", () => {
    const state = equippedState("armor", item("plate", "armor", { defense: 5 }));
    const next = alchemyEquipped({ ...state, cube: cubeState(0), player: { ...state.player, gold: 3 } }, 0, "armor");

    expect(next.heroes[0].equipment?.armor).toBeUndefined();
    expect(next.player.equipment?.armor).toBeUndefined();
    expect(next.player.gold).toBeGreaterThan(3);
    expect(next.cube.alchemies).toBe(1);
    expect(next.cube.alchemyGold).toBe(next.player.gold - 3);
  });

  test("alchemyEquipped applies gold rune bonus to its visible gold", () => {
    const state = equippedState("armor", item("plate", "armor", { defense: 5 }));
    const plain = alchemyEquipped({ ...state, cube: cubeState(0), player: { ...state.player, gold: 3 } }, 0, "armor");
    const boosted = alchemyEquipped(alchemyRuneState(state), 0, "armor");

    expect(boosted.cube.alchemyGold).toBeGreaterThan(plain.cube.alchemyGold);
    expect(boosted.player.gold - 3).toBe(boosted.cube.alchemyGold);
    expect(boosted.events?.[0]?.text).toBe(`+${boosted.cube.alchemyGold}G`);
  });

  test("extractEquipped removes one cube option and lowers effective stats", () => {
    const gear = { ...item("blade", "weapon", { power: 6 }), engraving: { power: 4 } };
    const state = { ...equippedState("weapon", gear), cube: { ...cubeState(20), level: 10 }, player: { ...baseState(41).player, gold: 1200 } };
    const before = equipmentStats(state.heroes[0]).power ?? 0;
    const next = extractEquipped(state, 0, "weapon", "engraving");
    const after = equipmentStats(next.heroes[0]).power ?? 0;

    expect(next.player.gold).toBeLessThan(state.player.gold);
    expect(next.cube.extractions).toBe(1);
    expect(next.heroes[0].equipment?.weapon?.engraving).toBeUndefined();
    expect(after).toBeLessThan(before);
  });

  test("offerCube spends gold and creates a reward item", () => {
    const state = { ...baseState(42), cube: { ...cubeState(0), level: 20 }, player: { ...baseState(42).player, gold: 4000 } };
    const next = offerCube(state, "accessory");

    expect(next.player.gold).toBeLessThan(state.player.gold);
    expect(next.cube.offerings).toBe(1);
    expect(next.cube.offeringGold).toBeGreaterThan(0);
    expect(next.heroes[0].equipment?.accessory?.slot).toBe("accessory");
    expect(next.player.equipment?.accessory?.slot).toBe("accessory");
  });
});

function equippedState(slot: EquipmentSlot, gear: Item): SimState {
  const state = baseState(24);
  const heroes = state.heroes.map((hero, i) => (i === 0 ? { ...hero, equipment: { [slot]: gear } } : hero));
  return { ...state, heroes, player: { ...state.player, equipment: { [slot]: gear } } };
}

function item(id: string, slot: EquipmentSlot, stats: ItemStats): Item {
  return { id, name: id, slot, type: "sword", rarity: "희귀", level: 5, power: 10, stats, affixes: [] };
}

function stashItem(id: string, rarity: Item["rarity"]): Item {
  return { id, name: id, slot: "weapon", type: "sword", rarity, level: 1, power: 4, stats: { power: 4 }, affixes: [] };
}

function twoWeaponState(): SimState {
  const state = equippedState("weapon", item("main", "weapon", { power: 10 }));
  const heroes = state.heroes.map((hero, i) => (i === 1 ? { ...hero, equipment: { weapon: item("donor", "weapon", { power: 5 }) } } : hero));
  return { ...state, heroes, cube: cubeState(12) };
}

function legacyNonSynthState(): SimState {
  const state = equippedState("weapon", legacyItem("legacy-main", { power: 10 }));
  const heroes = state.heroes.map((hero, i) => (i === 1 ? { ...hero, equipment: { weapon: legacyItem("legacy-donor", { power: 5 }) } } : hero));
  return { ...state, heroes, cube: cubeState(40) };
}

function legacyItem(id: string, stats: ItemStats): Item {
  return { ...item(id, "weapon", stats), templateId: undefined, synthesizable: false } as Item;
}

function cubeState(dust: number): SimState["cube"] {
  return {
    dust,
    level: 1,
    crafts: 0,
    salvages: 0,
    enhancements: 0,
    fusions: 0,
    awakenings: 0,
    engravings: 0,
    decorations: 0,
    inscriptions: 0,
    bestFusionRank: 0,
    bestDecorationTier: 0,
    bestEngravingTier: 0,
    bestInscriptionTier: 0,
    bestSameItemInscriptions: 0,
    craftedAccessories: 0,
    bestCraftedAccessoryRank: 0,
    alchemies: 0,
    alchemyGold: 0,
    extractions: 0,
    offerings: 0,
    offeringGold: 0,
  };
}

function alchemyRuneState(state: SimState): SimState {
  const runes = { ...state.runes, ranks: { "gold-vein": 2 } };
  return { ...state, runes, cube: cubeState(0), player: { ...state.player, gold: 3 } };
}

function repeatInscribe(state: SimState, times: number): SimState {
  let next = state;
  for (let i = 0; i < times; i += 1) next = inscribeEquipped(next, 0, "weapon");
  return next;
}

function completeGearOptions(state: SimState): SimState {
  let next = state;
  next = engraveEquipped(next, 0, "weapon");
  next = engraveEquipped(next, 0, "weapon");
  next = decorateEquipped(next, 0, "weapon");
  next = decorateEquipped(next, 0, "weapon");
  next = inscribeEquipped(next, 0, "weapon");
  return inscribeEquipped(next, 0, "weapon");
}
