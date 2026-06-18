import { describe, expect, test } from "vitest";
import { addStashItem, equipRecommendedStashSet, equipStashItem, initialStash, listRecommendedStashItemsOnShip, listStashItemOnShip, processStashAutoShip, salvageStashItem, sellStashItem, setStashAutoSalvageRank, setStashFilter, setStashSort, stashAutoEquipPlan, stashEquippedItem, stashItemAdvice, stashRecommendedAction, stashViewItems, toggleStashAutoSalvage, toggleStashAutoShip, toggleStashLock } from "../src/sim/stash";
import { marketQuoteForState, tradeShipSlots } from "../src/sim/market";
import type { EquipmentSlot, Item, ItemRarity } from "../src/sim/types";
import { baseState } from "./support";

describe("stash", () => {
  test("stores items and supports sell and salvage actions", () => {
    const state = addStashItem(baseState(61), item("stash-low", 4));
    const sold = sellStashItem(state, "stash-low");
    const salvaged = salvageStashItem(addStashItem(baseState(62), item("stash-dust", 30)), "stash-dust");

    expect(state.stash.items).toHaveLength(1);
    expect(sold.player.gold).toBeGreaterThan(0);
    expect(sold.stash.sold).toBe(1);
    expect(salvaged.cube.dust).toBeGreaterThan(0);
    expect(salvaged.stash.salvaged).toBe(1);
  });

  test("equips a useful stash item and removes it from storage", () => {
    const base = { ...baseState(63), stash: initialStash() };
    const state = addStashItem(base, item("stash-strong", 999));
    const equipped = equipStashItem(state, "stash-strong");

    expect(equipped.heroes.some((hero) => hero.equipment?.weapon?.id === "stash-strong")).toBe(true);
    expect(equipped.stash.items).toHaveLength(0);
  });

  test("locked stash items are not auto-equipped", () => {
    const base = { ...baseState(76), stash: initialStash() };
    const state = addStashItem(base, { ...item("locked-strong", 999), locked: true });
    const equipped = equipStashItem(state, "locked-strong");

    expect(equipped.heroes.some((hero) => hero.equipment?.weapon?.id === "locked-strong")).toBe(false);
    expect(equipped.stash.items.map((gear) => gear.id)).toContain("locked-strong");
  });

  test("equips a lower raw-score item when build strategy improves", () => {
    const base = baseState(79);
    const mageIndex = base.heroes.findIndex((hero) => hero.cls === "mage");
    const heroes = base.heroes.map((hero, index) => ({ ...hero, equipment: { weapon: index === mageIndex ? item("generic-sword", 90) : item(`held-${index}`, 50) } }));
    const staff = item("mage-fit-staff", 35, "Rare", "weapon", { elementalDamage: 0.2, cooldownReduction: 0.05 }, "staff");
    const equipped = equipStashItem(addStashItem({ ...base, heroes, stash: initialStash() }, staff), "mage-fit-staff");

    expect(equipped.heroes[mageIndex].equipment?.weapon?.id).toBe("mage-fit-staff");
    expect(equipped.stash.items.map((gear) => gear.id)).toContain("generic-sword");
  });

  test("batch equips the best stash set across party slots", () => {
    const base = { ...baseState(80), stash: initialStash() };
    const filled = [item("mage-staff", 40, "Rare", "weapon", { elementalDamage: 0.2 }, "staff"), item("warrior-body", 45, "Rare", "armor", { defense: 20 }, "body"), item("hunter-ring", 35, "Rare", "accessory", { penetration: 3 }, "ring")].reduce(addStashItem, base);
    const before = stashAutoEquipPlan(filled);
    const equipped = equipRecommendedStashSet(filled);
    const after = stashAutoEquipPlan(equipped);

    expect(before.count).toBeGreaterThanOrEqual(3);
    expect(before.totalGain).toBeGreaterThan(0);
    expect(equipped.heroes.some((hero) => hero.equipment?.weapon?.id === "mage-staff")).toBe(true);
    expect(equipped.heroes.some((hero) => hero.equipment?.armor?.id === "warrior-body")).toBe(true);
    expect(equipped.heroes.some((hero) => hero.equipment?.accessory?.id === "hunter-ring")).toBe(true);
    expect(equipped.stash.items.map((gear) => gear.id)).not.toEqual(expect.arrayContaining(["mage-staff", "warrior-body", "hunter-ring"]));
    expect(after.count).toBe(0);
  });

  test("batch equip ignores locked items", () => {
    const base = { ...baseState(81), stash: initialStash() };
    const state = addStashItem(base, { ...item("locked-staff", 500, "Rare", "weapon", { elementalDamage: 0.3 }, "staff"), locked: true });
    const equipped = equipRecommendedStashSet(state);

    expect(equipped.heroes.some((hero) => hero.equipment?.weapon?.id === "locked-staff")).toBe(false);
    expect(equipped.stash.items.map((gear) => gear.id)).toContain("locked-staff");
    expect(stashAutoEquipPlan(state).count).toBe(0);
  });

  test("returns replaced gear to stash when equipping a better item", () => {
    const base = baseState(66);
    const old = item("old-staff", 20, "Common", "weapon", { elementalDamage: 0.04 }, "staff");
    const next = item("next-staff", 999, "Rare", "weapon", { elementalDamage: 0.2 }, "staff");
    const heroes = base.heroes.map((hero, index) => ({ ...hero, equipment: { weapon: index === 0 ? old : item(`held-${index}`, 20) } }));
    const equipped = equipStashItem(addStashItem({ ...base, heroes, stash: initialStash() }, next), "next-staff");

    expect(equipped.heroes[0].equipment?.weapon?.id).toBe("next-staff");
    expect(equipped.stash.items.map((gear) => gear.id)).toEqual(["old-staff"]);
  });

  test("moves equipped gear into stash without losing it", () => {
    const base = baseState(82);
    const gear = item("held-staff", 90, "Rare", "weapon", { elementalDamage: 0.2 }, "staff");
    const heroes = base.heroes.map((hero, index) => (index === 0 ? { ...hero, equipment: { weapon: gear } } : hero));
    const moved = stashEquippedItem({ ...base, heroes, player: { ...base.player, equipment: { weapon: gear } }, stash: initialStash() }, 0, "weapon");

    expect(moved.heroes[0].equipment?.weapon).toBeUndefined();
    expect(moved.player.equipment?.weapon).toBeUndefined();
    expect(moved.stash.items.map((item) => item.id)).toEqual(["held-staff"]);
  });

  test("keeps equipped gear when stash has no room", () => {
    const base = baseState(83);
    const gear = item("held-full", 90, "Rare", "weapon", { power: 90 }, "sword");
    const full = fullStash({ ...base, heroes: [{ ...base.heroes[0], equipment: { weapon: gear } }, ...base.heroes.slice(1)] }, (index) => item(`full-${index}`, 40));
    const moved = stashEquippedItem({ ...full, player: { ...full.player, equipment: { weapon: gear } } }, 0, "weapon");

    expect(moved.heroes[0].equipment?.weapon?.id).toBe("held-full");
    expect(moved.stash.items.map((item) => item.id)).not.toContain("held-full");
  });

  test("auto-salvages low rarity drops when the stash policy is enabled", () => {
    const state = toggleStashAutoSalvage({ ...baseState(64), stash: initialStash() });
    const next = addStashItem(state, { ...item("common-trash", 12, "Common"), synthesizable: false });

    expect(next.stash.items).toHaveLength(0);
    expect(next.stash.salvaged).toBe(1);
    expect(next.cube.dust).toBeGreaterThan(state.cube.dust);
  });

  test("auto-salvage ignores locked incoming gear", () => {
    const state = toggleStashAutoSalvage({ ...baseState(77), stash: initialStash() });
    const next = addStashItem(state, { ...item("locked-common", 1, "Common"), locked: true, synthesizable: false });

    expect(next.stash.items.map((gear) => gear.id)).toEqual(["locked-common"]);
    expect(next.stash.salvaged).toBe(state.stash.salvaged);
  });

  test("keeps synthesis fodder before auto-salvaging overflow drops", () => {
    const state = setStashAutoSalvageRank(toggleStashAutoSalvage({ ...baseState(67), stash: initialStash() }), "Common");
    const filled = Array.from({ length: 10 }, (_, index) => item(`common-${index}`, 10)).reduce(addStashItem, state);

    expect(filled.stash.items).toHaveLength(9);
    expect(filled.stash.salvaged).toBe(1);
  });

  test("keeps stronger drops when stash is full and removes the weakest item", () => {
    const full = fullStash(baseState(68), (index) => item(`weak-${index}`, index + 1));
    const next = addStashItem(full, item("rare-upgrade", 500, "Rare"));

    expect(next.stash.items.map((gear) => gear.id)).toContain("rare-upgrade");
    expect(next.stash.items.map((gear) => gear.id)).not.toContain("weak-0");
    expect(next.stash.items).toHaveLength(full.stash.capacity);
    expect(next.stash.discarded).toBe(full.stash.discarded + 1);
  });

  test("rejects weaker drops when stash is full", () => {
    const full = fullStash(baseState(69), (index) => item(`kept-${index}`, 200 + index));
    const next = addStashItem(full, item("weak-overflow", 1));

    expect(next.stash.items.map((gear) => gear.id)).not.toContain("weak-overflow");
    expect(next.stash.items).toHaveLength(full.stash.capacity);
    expect(next.stash.discarded).toBe(full.stash.discarded + 1);
  });

  test("keeps build-fit drops over generic same-rarity overflow gear", () => {
    const full = fullStash(baseState(70), (index) => item(`generic-sword-${index}`, 100, "Rare"));
    const staff = item("mage-staff-fit", 80, "Rare", "weapon", { cooldownReduction: 0.05, elementalDamage: 0.2 }, "staff");
    const next = addStashItem(full, staff);

    expect(next.stash.items.map((gear) => gear.id)).toContain("mage-staff-fit");
    expect(next.stash.items.map((gear) => gear.id)).not.toContain("generic-sword-0");
  });

  test("replaces disposable overflow before protected synthesis fodder", () => {
    const fodder = Array.from({ length: 9 }, (_, index) => item(`fodder-${index}`, 1));
    const trash = Array.from({ length: 3 }, (_, index) => ({ ...item(`trash-${index}`, 1), synthesizable: false }));
    const full = { ...baseState(71), stash: { ...initialStash(), items: [...fodder, ...trash], stored: 12 } };
    const next = addStashItem(full, item("rare-keeper", 300, "Rare"));
    const ids = next.stash.items.map((gear) => gear.id);

    expect(ids.filter((id) => id.startsWith("fodder-"))).toHaveLength(9);
    expect(ids).toContain("rare-keeper");
    expect(ids).not.toContain("trash-0");
  });

  test("locked stash items cannot be sold or salvaged", () => {
    const locked = toggleStashLock(addStashItem(baseState(73), item("keeper", 100)), "keeper");
    const sold = sellStashItem(locked, "keeper");
    const salvaged = salvageStashItem(locked, "keeper");

    expect(locked.stash.items[0].locked).toBe(true);
    expect(sold.stash.items.map((gear) => gear.id)).toContain("keeper");
    expect(sold.stash.sold).toBe(locked.stash.sold);
    expect(salvaged.stash.items.map((gear) => gear.id)).toContain("keeper");
    expect(salvaged.stash.salvaged).toBe(locked.stash.salvaged);
  });

  test("ships stash gear directly without equipping first", () => {
    const gear = item("stash-ship", 180, "Legendary");
    const state = addStashItem({ ...baseState(82), tick: 30, stash: initialStash() }, gear);
    const shipped = listStashItemOnShip(state, "stash-ship");

    expect(shipped.stash.items.map((stored) => stored.id)).not.toContain("stash-ship");
    expect(shipped.market.shipListings[0]).toMatchObject({ item: gear, price: marketQuoteForState(state, gear).shipPrice, seller: "player", shipSlot: 0 });
    expect(shipped.market.listed).toBe(state.market.listed + 1);
    expect(shipped.rewards.history[0]).toMatchObject({ source: "ship", title: "선적 등록" });
  });

  test("stash direct ship respects locks and full trade slots", () => {
    const locked = toggleStashLock(addStashItem(baseState(83), item("locked-ship", 80)), "locked-ship");
    const blocked = listStashItemOnShip(locked, "locked-ship");
    const full = fillShipSlots(addStashItem(baseState(84), item("open-ship", 80)));
    const noSlot = listStashItemOnShip(full, "open-ship");

    expect(blocked.stash.items.map((gear) => gear.id)).toContain("locked-ship");
    expect(blocked.market.shipListings).toHaveLength(0);
    expect(noSlot.stash.items.map((gear) => gear.id)).toContain("open-ship");
    expect(noSlot.market.shipListings).toHaveLength(tradeShipSlots);
  });

  test("batch ships recommended stash gear by demand and value", () => {
    const base = { ...baseState(115), tick: 0, stash: initialStash() };
    const locked = { ...item("locked-demand", 999, "Legendary", "weapon"), locked: true };
    const demand = item("open-demand", 180, "Legendary", "weapon");
    const armor = item("open-armor", 520, "Legendary", "armor");
    const accessory = item("open-ring", 90, "Rare", "accessory");
    const state = { ...base, stash: { ...base.stash, items: [locked, armor, accessory, demand], stored: 4 } };
    const shipped = listRecommendedStashItemsOnShip(state);
    const listedIds = shipped.market.shipListings.map((listing) => listing.item.id);

    expect(shipped.stash.items.map((gear) => gear.id)).toEqual(["locked-demand"]);
    expect(listedIds).toHaveLength(3);
    expect(listedIds[0]).toBe("open-demand");
    expect(shipped.market.shipListings[0]).toMatchObject({ item: demand, price: marketQuoteForState(state, demand).shipPrice, seller: "player", shipSlot: 0 });
    expect(shipped.market.listed).toBe(state.market.listed + 3);
  });

  test("batch stash ship respects locks and full trade slots", () => {
    const locked = { ...item("locked-batch", 999, "Legendary", "weapon"), locked: true };
    const open = item("open-batch", 120, "Rare", "armor");
    const blocked = listRecommendedStashItemsOnShip({ ...baseState(116), stash: { ...initialStash(), items: [locked], stored: 1 } });
    const full = fillShipSlots({ ...baseState(117), stash: { ...initialStash(), items: [open], stored: 1 } });
    const noSlot = listRecommendedStashItemsOnShip(full);

    expect(blocked.stash.items.map((gear) => gear.id)).toEqual(["locked-batch"]);
    expect(blocked.market.shipListings).toHaveLength(0);
    expect(noSlot.stash.items.map((gear) => gear.id)).toEqual(["open-batch"]);
    expect(noSlot.market.shipListings).toHaveLength(tradeShipSlots);
  });

  test("auto ship toggles safe idle stash shipping", () => {
    const state = toggleStashAutoShip({ ...baseState(118), stash: initialStash() });

    expect(state.stash.autoShip).toBe(true);
    expect(toggleStashAutoShip(state).stash.autoShip).toBe(false);
  });

  test("auto ship lists safe non-upgrade stash gear while preserving locks", () => {
    const base = strongEquipped({ ...baseState(119), tick: 0 });
    const safe = { ...item("auto-ship-safe", 70, "Rare", "weapon", {}, "sword"), synthesizable: false };
    const locked = { ...item("auto-ship-locked", 90, "Rare", "weapon"), locked: true };
    const state = toggleStashAutoShip({ ...base, stash: { ...initialStash(), items: [locked, safe], stored: 2 } });
    const shipped = processStashAutoShip(state);

    expect(shipped.market.shipListings.map((listing) => listing.item.id)).toEqual(["auto-ship-safe"]);
    expect(shipped.stash.items.map((gear) => gear.id)).toEqual(["auto-ship-locked"]);
    expect(shipped.rewards.history[0]).toMatchObject({ source: "ship", title: "선적 등록" });
  });

  test("auto ship keeps upgrade candidates and synthesis fodder", () => {
    const upgrade = item("auto-keep-upgrade", 999, "Rare", "weapon", { elementalDamage: 0.3 }, "staff");
    const fodder = Array.from({ length: 9 }, (_, index) => item(`auto-fodder-${index}`, 2));
    const state = toggleStashAutoShip({ ...baseState(120), tick: 0, stash: { ...initialStash(), items: [upgrade, ...fodder], stored: 10 } });
    const shipped = processStashAutoShip(state);

    expect(shipped.market.shipListings).toHaveLength(0);
    expect(shipped.stash.items.map((gear) => gear.id)).toEqual(["auto-keep-upgrade", ...fodder.map((gear) => gear.id)]);
  });

  test("full stash overflow never removes locked items first", () => {
    const full = fullStash(baseState(74), (index) => ({ ...item(`lock-test-${index}`, index + 1), locked: index === 0, synthesizable: false }));
    const next = addStashItem(full, item("rare-overflow-lock-safe", 400, "Rare"));
    const ids = next.stash.items.map((gear) => gear.id);

    expect(ids).toContain("lock-test-0");
    expect(ids).toContain("rare-overflow-lock-safe");
    expect(ids).not.toContain("lock-test-1");
  });

  test("locked incoming overflow gear replaces an unlocked candidate", () => {
    const full = fullStash(baseState(78), (index) => ({ ...item(`overflow-open-${index}`, 300), synthesizable: false }));
    const next = addStashItem(full, { ...item("locked-arrival", 1), locked: true, synthesizable: false });
    const ids = next.stash.items.map((gear) => gear.id);

    expect(ids).toContain("locked-arrival");
    expect(ids).not.toContain("overflow-open-0");
    expect(next.stash.items).toHaveLength(full.stash.capacity);
  });

  test("locked items stay pinned in stash view", () => {
    const base = { ...baseState(75), stash: initialStash() };
    const filled = [item("strong", 999), { ...item("locked-low", 1), locked: true }].reduce(addStashItem, base);

    expect(stashViewItems(filled.stash).map((gear) => gear.id)).toEqual(["locked-low", "strong"]);
  });

  test("explains stash upgrade advice with class fit and stat deltas", () => {
    const base = baseState(72);
    const heroes = base.heroes.map((hero) => ({ ...hero, equipment: {} }));
    const staff = item("cooldown-staff", 100, "Rare", "weapon", { cooldownReduction: 0.05, elementalDamage: 0.2 }, "staff");
    const advice = stashItemAdvice({ ...base, heroes }, staff);

    expect(["mage", "priest", "sorcerer", "paladin", "druid"]).toContain(advice.hero?.cls);
    expect(advice.reasons).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "preferred" })]));
    expect(advice.reasons).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "stat", stat: "cooldownReduction" })]));
  });

  test("stash upgrade advice names the replaced gear and raw score gain", () => {
    const base = baseState(73);
    const old = item("old-staff", 20, "Common", "weapon", { cooldownReduction: 0.01 }, "staff");
    const next = item("arcana-staff", 180, "Arcana", "weapon", { elementalDamage: 0.3 }, "staff");
    const heroes = base.heroes.map((hero) => ({ ...hero, equipment: { weapon: old } }));
    const advice = stashItemAdvice({ ...base, heroes }, next);

    expect(advice.currentItem?.id).toBe("old-staff");
    expect(advice.rawGain).toBeGreaterThan(0);
    expect(advice.score).toBeGreaterThan(advice.current);
  });

  test("stash recommended action reuses equip and ship decisions", () => {
    const base = baseState(74);
    const upgrade = item("arcana-staff", 180, "Arcana", "weapon", { elementalDamage: 0.3 }, "staff");
    const fodder = item("ship-fodder", 2, "Common", "accessory", {}, "ring");
    const upgradeState = addStashItem({ ...base, stash: initialStash() }, upgrade);
    const shipState = addStashItem(strongEquipped({ ...base, stash: initialStash() }), fodder);

    expect(stashRecommendedAction(upgradeState, upgrade).kind).toBe("equip");
    expect(stashRecommendedAction(shipState, fodder).kind).toBe("ship");
  });

  test("filters and sorts stash items for farming decisions", () => {
    const base = { ...baseState(65), stash: initialStash() };
    const filled = [item("old-common", 8), item("rare-armor", 30, "Rare", "armor"), item("rare-sword", 20, "Rare")].reduce(addStashItem, base);
    const sorted = setStashSort(setStashFilter(filled, "weapon"), "rarity");

    expect(stashViewItems(sorted.stash).map((gear) => gear.id)).toEqual(["rare-sword", "old-common"]);
  });
});

function item(id: string, power: number, rarity: ItemRarity = "Common", slot: EquipmentSlot = "weapon", stats: Item["stats"] = {}, type?: Item["type"]): Item {
  const fallback = slot === "armor" ? "body" : slot === "accessory" ? "ring" : "sword";
  return { id, name: id, slot, type: type ?? fallback, rarity, level: 1, power, stats: { power, ...stats }, affixes: [] };
}

function fullStash(state: ReturnType<typeof baseState>, make: (index: number) => Item) {
  const stash = initialStash();
  return { ...state, stash: { ...stash, items: Array.from({ length: stash.capacity }, (_, index) => make(index)), stored: stash.capacity } };
}

function strongEquipped(state: ReturnType<typeof baseState>) {
  const heroes = state.heroes.map((hero, index) => ({
    ...hero,
    equipment: {
      weapon: item(`strong-weapon-${index}`, 5000, "Legendary", "weapon", {}, hero.cls === "mage" ? "staff" : "sword"),
      armor: item(`strong-armor-${index}`, 5000, "Legendary", "armor"),
      accessory: item(`strong-ring-${index}`, 5000, "Legendary", "accessory"),
    },
  }));
  return { ...state, heroes, player: { ...heroes[0], exp: state.player.exp, gold: state.player.gold } };
}

function fillShipSlots(state: ReturnType<typeof baseState>) {
  const shipListings = Array.from({ length: tradeShipSlots }, (_, index) => ({
    id: `ship-full-${index}`,
    item: item(`listed-${index}`, 10 + index),
    price: 100 + index,
    seller: "player" as const,
    listedTick: 0,
    readyTick: 60,
    shipSlot: index,
  }));
  return { ...state, market: { ...state.market, shipListings } };
}
