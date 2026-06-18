import { rarityRank } from "../data/items";
import { classBuildPlan } from "./classBuilds";
import { activeSetBonuses, isSynthesizableItem, itemScore, itemTotalStats, normalizeItem } from "./items";
import { withPrimary } from "./heroes";
import { canListItemOnShip, listItemOnShip, marketDemandEvent, marketQuoteForState } from "./market";
import type { Equipment, EquipmentSlot, HeroEntity, Item, ItemStatKey, OriginalItemRarity, SimState, StashFilter, StashSort, StashState } from "./types";

export const baseStashCapacity = 12;
const synthesisReserveCount = 9;
const filters: StashFilter[] = ["all", "weapon", "armor", "accessory"];
const sorts: StashSort[] = ["new", "score", "rarity"];
const autoRanks: OriginalItemRarity[] = ["Common", "Uncommon", "Rare"];

export type StashAdviceReason = {
  kind: "preferred" | "stat" | "set" | "score";
  stat?: ItemStatKey;
  delta?: number;
  value?: string;
};

export type StashItemAdvice = {
  gain: number;
  current: number;
  rawGain: number;
  score: number;
  fit: number;
  reasons: StashAdviceReason[];
  hero?: HeroEntity;
  currentItem?: Item;
};

export type StashAutoEquipPlan = {
  count: number;
  totalGain: number;
  heroes: string[];
  items: string[];
};

export type StashShipPlan = {
  count: number;
  totalValue: number;
  hotSlot: Item["slot"];
  items: string[];
};

export type StashRecommendedAction = {
  kind: "equip" | "ship" | "keep";
  value: number;
};

type StashUpgradeCandidate = {
  itemId: string;
  heroIndex: number;
  heroClass: string;
  gain: number;
  rawGain: number;
  current: number;
  currentItem?: Item;
  score: number;
  fit: number;
  reasons: StashAdviceReason[];
};

export function initialStash(): StashState {
  return normalizeStash();
}

export function normalizeStash(value?: Partial<StashState>): StashState {
  const capacity = Math.max(baseStashCapacity, whole(value?.capacity ?? baseStashCapacity));
  return {
    items: (value?.items ?? []).map(normalizeItem).filter((item): item is Item => Boolean(item)).slice(0, capacity),
    capacity,
    stored: whole(value?.stored),
    sold: whole(value?.sold),
    salvaged: whole(value?.salvaged),
    discarded: whole(value?.discarded),
    autoSalvage: value?.autoSalvage === true,
    autoShip: value?.autoShip === true,
    autoSalvageMaxRank: autoRank(value?.autoSalvageMaxRank),
    filter: filters.includes(value?.filter as StashFilter) ? (value?.filter as StashFilter) : "all",
    sort: sorts.includes(value?.sort as StashSort) ? (value?.sort as StashSort) : "score",
  };
}

export function stashUnequippedItem(state: SimState, item: Item): SimState {
  if (state.heroes.some((hero) => hero.equipment?.[item.slot]?.id === item.id)) return { ...state, stash: normalizeStash(state.stash) };
  return addStashItem(state, item);
}

export function addStashItem(state: SimState, item: Item): SimState {
  const stash = normalizeStash(state.stash);
  if (shouldAutoSalvage(stash, item)) return autoSalvageItem(state, stash, item);
  if (stash.items.length >= stash.capacity) return addOverflowItem(state, stash, item);
  return { ...state, stash: { ...stash, items: [item, ...stash.items], stored: stash.stored + 1 } };
}

export function stashItemAdvice(state: SimState, item: Item): StashItemAdvice {
  if (item.locked) return { gain: 0, current: itemScore(item), rawGain: 0, score: itemScore(item), fit: 0, reasons: [] };
  const best = bestUpgradeForItem(state, item);
  return {
    gain: Math.max(0, Math.round(best?.gain ?? 0)),
    current: best?.current ?? 0,
    rawGain: Math.round(best?.rawGain ?? 0),
    score: best?.score ?? itemScore(item),
    fit: best?.fit ?? 0,
    reasons: best?.reasons ?? [],
    hero: best ? state.heroes[best.heroIndex] : undefined,
    currentItem: best?.currentItem,
  };
}

export function stashAutoEquipPlan(state: SimState): StashAutoEquipPlan {
  const steps = buildAutoEquipPlan(state);
  return {
    count: steps.length,
    totalGain: Math.round(steps.reduce((sum, step) => sum + step.gain, 0)),
    heroes: [...new Set(steps.map((step) => step.heroClass))],
    items: steps.map((step) => step.itemId),
  };
}

export function stashRecommendedAction(state: SimState, item: Item): StashRecommendedAction {
  if (item.locked) return { kind: "keep", value: 0 };
  const advice = stashItemAdvice(state, item);
  if (advice.gain > 0) return { kind: "equip", value: advice.gain };
  const ship = stashShipPlan(state);
  if (ship.items.includes(item.id)) return { kind: "ship", value: marketQuoteForState(state, item).shipPrice };
  return { kind: "keep", value: 0 };
}

export function toggleStashAutoSalvage(state: SimState): SimState {
  const stash = normalizeStash(state.stash);
  return { ...state, stash: { ...stash, autoSalvage: !stash.autoSalvage } };
}

export function toggleStashAutoShip(state: SimState): SimState {
  const stash = normalizeStash(state.stash);
  return { ...state, stash: { ...stash, autoShip: !stash.autoShip } };
}

export function setStashFilter(state: SimState, raw: unknown): SimState {
  const stash = normalizeStash(state.stash);
  const filter = filters.includes(raw as StashFilter) ? (raw as StashFilter) : "all";
  return { ...state, stash: { ...stash, filter } };
}

export function setStashSort(state: SimState, raw: unknown): SimState {
  const stash = normalizeStash(state.stash);
  const sort = sorts.includes(raw as StashSort) ? (raw as StashSort) : "score";
  return { ...state, stash: { ...stash, sort } };
}

export function setStashAutoSalvageRank(state: SimState, raw: unknown): SimState {
  const stash = normalizeStash(state.stash);
  return { ...state, stash: { ...stash, autoSalvageMaxRank: autoRank(raw) } };
}

export function toggleStashLock(state: SimState, id: unknown): SimState {
  const stash = normalizeStash(state.stash);
  const items = stash.items.map((item) => (item.id === id ? { ...item, locked: item.locked ? undefined : true } : item));
  return { ...state, stash: { ...stash, items } };
}

export function stashViewItems(value?: Partial<StashState>): Item[] {
  const stash = normalizeStash(value);
  const items = stash.items.filter((item) => stash.filter === "all" || item.slot === stash.filter);
  return items.map(indexedItem).sort(stashSorter(stash.sort)).map(({ item }) => item);
}

export function equipStashItem(state: SimState, id: unknown): SimState {
  const stash = normalizeStash(state.stash);
  const item = findStashItem(stash, id);
  if (!item) return { ...state, stash };
  if (item.locked) return { ...state, stash };
  const pick = bestUpgradeForItem({ ...state, stash }, item);
  return pick ? equipStashItemForHero({ ...state, stash }, item.id, pick.heroIndex) : { ...state, stash };
}

export function stashEquippedItem(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const stash = normalizeStash(state.stash);
  const slot = safeSlot(rawSlot);
  const index = safeHeroIndex(state, heroIndex);
  const hero = state.heroes[index];
  const item = slot ? hero?.equipment?.[slot] : undefined;
  if (!slot || !hero || !item || stash.items.length >= stash.capacity) return { ...state, stash };
  const heroes = state.heroes.map((entry, entryIndex) => (entryIndex === index ? unequip(entry, slot) : entry));
  return withPrimary({ ...state, heroes, stash: { ...stash, items: [item, ...stash.items], stored: stash.stored + 1 } });
}

export function equipRecommendedStashSet(state: SimState): SimState {
  return buildAutoEquipPlan(state).reduce((next, step) => equipStashItemForHero(next, step.itemId, step.heroIndex), { ...state, stash: normalizeStash(state.stash) });
}

export function stashShipPlan(state: SimState): StashShipPlan {
  const items = recommendedShipItems(state).slice(0, availableStashShipCount(state));
  return {
    count: items.length,
    totalValue: items.reduce((sum, item) => sum + marketQuoteForState(state, item).shipPrice, 0),
    hotSlot: marketDemandEvent(state).slot,
    items: items.map((item) => item.id),
  };
}

export function sellStashItem(state: SimState, id: unknown): SimState {
  const stash = normalizeStash(state.stash);
  const item = findStashItem(stash, id);
  if (!item) return { ...state, stash };
  if (item.locked) return { ...state, stash };
  const gold = Math.max(1, itemScore(item));
  return { ...state, player: { ...state.player, gold: state.player.gold + gold }, stash: { ...removeItem(stash, item.id), sold: stash.sold + 1 } };
}

export function listStashItemOnShip(state: SimState, id: unknown): SimState {
  const stash = normalizeStash(state.stash);
  const item = findStashItem(stash, id);
  if (!item || item.locked || !canListItemOnShip({ ...state, stash })) return { ...state, stash };
  return listItemOnShip({ ...state, stash: removeItem(stash, item.id) }, item);
}

export function listRecommendedStashItemsOnShip(state: SimState): SimState {
  const plan = stashShipPlan(state);
  return plan.items.reduce((next, id) => listStashItemOnShip(next, id), { ...state, stash: normalizeStash(state.stash) });
}

export function processStashAutoShip(state: SimState): SimState {
  const stash = normalizeStash(state.stash);
  if (!stash.autoShip) return { ...state, stash };
  const ids = autoShipItems({ ...state, stash }).map((item) => item.id);
  return ids.reduce((next, id) => listStashItemOnShip(next, id), { ...state, stash });
}

export function salvageStashItem(state: SimState, id: unknown): SimState {
  const stash = normalizeStash(state.stash);
  const item = findStashItem(stash, id);
  if (!item) return { ...state, stash };
  if (item.locked) return { ...state, stash };
  return salvageKnownItem(state, removeItem(stash, item.id), item);
}

function findStashItem(stash: StashState, id: unknown): Item | undefined {
  return stash.items.find((item) => item.id === id);
}

function safeSlot(raw: unknown): EquipmentSlot | undefined {
  return raw === "weapon" || raw === "armor" || raw === "accessory" ? raw : undefined;
}

function safeHeroIndex(state: SimState, value: number): number {
  return Math.max(0, Math.min(state.heroes.length - 1, Math.floor(Number(value) || 0)));
}

function unequip(hero: HeroEntity, slot: EquipmentSlot): HeroEntity {
  const { [slot]: _removed, ...equipment } = hero.equipment ?? {};
  return { ...hero, equipment };
}

function removeItem(stash: StashState, id: string): StashState {
  return { ...stash, items: stash.items.filter((item) => item.id !== id) };
}

function recommendedShipItems(state: SimState): Item[] {
  return normalizeStash(state.stash).items
    .map((item, index) => ({ item, index }))
    .filter((entry) => !entry.item.locked)
    .sort(shipCandidateSorter(state))
    .map((entry) => entry.item);
}

function autoShipItems(state: SimState): Item[] {
  const stash = normalizeStash(state.stash);
  return recommendedShipItems({ ...state, stash })
    .filter((item) => !bestUpgradeForItem(state, item))
    .filter((item) => !isProtectedFodder(stash, item))
    .slice(0, availableStashShipCount(state));
}

function shipCandidateSorter(state: SimState) {
  return (a: { item: Item; index: number }, b: { item: Item; index: number }) => {
    return shipCandidateValue(state, b.item) - shipCandidateValue(state, a.item) || a.index - b.index;
  };
}

function shipCandidateValue(state: SimState, item: Item): number {
  const trend = marketDemandEvent(state).slot === item.slot ? 1_000_000 : 0;
  return trend + marketQuoteForState(state, item).shipPrice * 10 + itemScore(item) + rarityRank(item.rarity);
}

function availableStashShipCount(state: SimState): number {
  const occupied = new Set(state.market.shipListings.map((listing) => listing.shipSlot).filter((slot) => slot !== undefined));
  return state.market.shipSlotReadyTicks.filter((tick, index) => tick <= state.tick && !occupied.has(index)).length;
}

function autoRank(raw: unknown): OriginalItemRarity {
  return autoRanks.includes(raw as OriginalItemRarity) ? (raw as OriginalItemRarity) : "Common";
}

function shouldAutoSalvage(stash: StashState, item: Item): boolean {
  if (!stash.autoSalvage) return false;
  if (item.locked) return false;
  if (shouldReserveForSynthesis(stash, item)) return false;
  return rarityRank(item.rarity) <= rarityRank(stash.autoSalvageMaxRank);
}

function autoSalvageItem(state: SimState, stash: StashState, item: Item): SimState {
  return salvageKnownItem(state, stash, item);
}

function addOverflowItem(state: SimState, stash: StashState, item: Item): SimState {
  const replace = overflowReplacement(state, stash, item);
  if (!replace) return { ...state, stash: { ...stash, discarded: stash.discarded + 1 } };
  const kept = { ...stash, items: [item, ...removeItem(stash, replace.id).items], stored: stash.stored + 1 };
  if (stash.autoSalvage) return salvageKnownItem(state, kept, replace);
  return { ...state, stash: { ...kept, discarded: kept.discarded + 1 } };
}

function overflowReplacement(state: SimState, stash: StashState, item: Item): Item | undefined {
  const candidate = overflowCandidates(stash).sort((a, b) => keepValue(state, a) - keepValue(state, b))[0];
  if (item.locked) return candidate;
  return candidate && keepValue(state, item) > keepValue(state, candidate) ? candidate : undefined;
}

function overflowCandidates(stash: StashState): Item[] {
  const unlocked = stash.items.filter((item) => !item.locked);
  const open = unlocked.filter((item) => !isProtectedFodder(stash, item));
  return open.length > 0 ? open : unlocked;
}

function isProtectedFodder(stash: StashState, item: Item): boolean {
  if (!isSynthesizableItem(item)) return false;
  const same = stash.items.filter((gear) => gear.rarity === item.rarity && isSynthesizableItem(gear)).length;
  return same <= synthesisReserveCount;
}

function keepValue(state: SimState, item: Item): number {
  const synth = isSynthesizableItem(item) ? 250 : 0;
  const set = item.setId ? 500 : 0;
  return rarityRank(item.rarity) * 100000 + itemScore(item) + synth + set + bestBuildFitValue(state, item);
}

function bestBuildFitValue(state: SimState, item: Item): number {
  return Math.max(0, ...state.heroes.map((hero) => buildFitScore(hero, item))) * 750;
}

function buildAutoEquipPlan(state: SimState): StashUpgradeCandidate[] {
  let next = { ...state, stash: normalizeStash(state.stash) };
  const steps: StashUpgradeCandidate[] = [];
  const limit = Math.max(1, next.stash.items.length + next.heroes.length * 3);
  for (let i = 0; i < limit; i += 1) {
    const pick = bestStashUpgrade(next);
    if (!pick) break;
    steps.push(pick);
    next = equipStashItemForHero(next, pick.itemId, pick.heroIndex);
  }
  return steps;
}

function bestStashUpgrade(state: SimState): StashUpgradeCandidate | undefined {
  const picks = normalizeStash(state.stash).items
    .filter((item) => !item.locked)
    .map((item) => bestUpgradeForItem(state, item))
    .filter((item): item is StashUpgradeCandidate => Boolean(item));
  return picks.sort(sortUpgradeCandidate)[0];
}

function bestUpgradeForItem(state: SimState, item: Item): StashUpgradeCandidate | undefined {
  const picks = state.heroes.map((hero, heroIndex) => stashUpgradeCandidate(hero, heroIndex, item));
  return picks.filter((pick) => pick.gain > 0).sort(sortUpgradeCandidate)[0];
}

function sortUpgradeCandidate(a: StashUpgradeCandidate, b: StashUpgradeCandidate): number {
  return b.gain - a.gain || b.rawGain - a.rawGain || b.fit - a.fit || a.heroIndex - b.heroIndex;
}

function stashUpgradeCandidate(hero: HeroEntity, heroIndex: number, item: Item): StashUpgradeCandidate {
  const currentGear = hero.equipment ?? {};
  const nextGear = { ...currentGear, [item.slot]: item };
  const current = itemScore(currentGear[item.slot]);
  const score = itemScore(item);
  return {
    itemId: item.id,
    heroIndex,
    heroClass: hero.cls,
    gain: strategyEquipmentScore(hero, nextGear) - strategyEquipmentScore(hero, currentGear),
    rawGain: score - current,
    current,
    currentItem: currentGear[item.slot],
    score,
    fit: buildFitScore(hero, item),
    reasons: adviceReasons(hero, item),
  };
}

function strategyEquipmentScore(hero: HeroEntity, equipment: Equipment): number {
  const items = Object.values(equipment).filter((item): item is Item => Boolean(item));
  const itemValue = items.reduce((sum, item) => sum + itemScore(item) + buildFitScore(hero, item) * 65, 0);
  return itemValue + setBonusScore(equipment);
}

function setBonusScore(equipment: Equipment): number {
  return activeSetBonuses(equipment).reduce((sum, bonus) => sum + itemScore({ power: 0, stats: bonus.stats }), 0);
}

function equipStashItemForHero(state: SimState, id: unknown, heroIndex: number): SimState {
  const stash = normalizeStash(state.stash);
  const item = findStashItem(stash, id);
  const hero = state.heroes[heroIndex];
  if (!item || item.locked || !hero) return { ...state, stash };
  const previous = hero.equipment?.[item.slot];
  const heroes = state.heroes.map((entry, index) => (index === heroIndex ? { ...entry, equipment: { ...entry.equipment, [item.slot]: item } } : entry));
  return withPrimary({ ...state, heroes, stash: stashAfterEquip(stash, item, previous) });
}

function buildFitScore(hero: HeroEntity, item: Item): number {
  const plan = classBuildPlan(hero.cls);
  const preferred = plan[item.slot].includes(item.type) ? 4 : 0;
  const stats = itemTotalStats(item);
  const statHits = plan.stats.filter((stat) => (stats[stat] ?? 0) > 0).length;
  return preferred + statHits;
}

function adviceReasons(hero: HeroEntity, item: Item): StashAdviceReason[] {
  const current = hero.equipment?.[item.slot];
  const plan = classBuildPlan(hero.cls);
  const reasons: StashAdviceReason[] = [];
  if (plan[item.slot].includes(item.type)) reasons.push({ kind: "preferred", value: item.type });
  if (item.setId && item.setId !== current?.setId) reasons.push({ kind: "set", value: item.setId });
  reasons.push(...statReasons(plan.stats, current, item));
  if (reasons.length === 0) reasons.push({ kind: "score", delta: itemScore(item) - itemScore(current) });
  return reasons.slice(0, 3);
}

function statReasons(stats: ItemStatKey[], current: Item | undefined, item: Item): StashAdviceReason[] {
  const before = itemTotalStats(current);
  const after = itemTotalStats(item);
  return stats
    .map((stat) => ({ kind: "stat" as const, stat, delta: roundReason((after[stat] ?? 0) - (before[stat] ?? 0)) }))
    .filter((reason) => (reason.delta ?? 0) > 0)
    .slice(0, 2);
}

function roundReason(value: number): number {
  return Math.abs(value) < 1 ? Number(value.toFixed(3)) : Math.round(value);
}

function shouldReserveForSynthesis(stash: StashState, item: Item): boolean {
  if (!isSynthesizableItem(item)) return false;
  const same = stash.items.filter((gear) => gear.rarity === item.rarity && isSynthesizableItem(gear)).length;
  return same < synthesisReserveCount;
}

function stashAfterEquip(stash: StashState, item: Item, previous?: Item): StashState {
  const removed = removeItem(stash, item.id);
  if (!previous) return removed;
  return { ...removed, items: [previous, ...removed.items], stored: removed.stored + 1 };
}

function salvageKnownItem(state: SimState, stash: StashState, item: Item): SimState {
  const dust = Math.max(1, Math.floor(itemScore(item) / 10));
  return { ...state, cube: { ...state.cube, dust: state.cube.dust + dust }, stash: { ...stash, salvaged: stash.salvaged + 1 } };
}

function indexedItem(item: Item, index: number): { item: Item; index: number } {
  return { item, index };
}

function stashSorter(sort: StashSort) {
  return (a: { item: Item; index: number }, b: { item: Item; index: number }) => {
    if (a.item.locked !== b.item.locked) return a.item.locked ? -1 : 1;
    if (sort === "new") return a.index - b.index;
    const first = sort === "rarity" ? rarityRank(b.item.rarity) - rarityRank(a.item.rarity) : itemScore(b.item) - itemScore(a.item);
    return first || itemScore(b.item) - itemScore(a.item) || a.index - b.index;
  };
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
