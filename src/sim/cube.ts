import { itemSlots, rarities, rarityRank } from "../data/items";
import type { HeroClass } from "../data/classes";
import { recordObtainedItem } from "./achievements";
import { normalizeParty } from "./heroes";
import { isSynthesizableItem, itemScore, makeItem, makeItemAtRarity } from "./items";
import { runeRewardBonus } from "./runes";
import { normalizeStash } from "./stash";
import type { CubeState, EquipmentSlot, HeroEntity, Item, ItemStats, ItemType, OriginalItemRarity, SimState } from "./types";

export const cubeCraftCost = 10;
export const cubeEnhanceCost = 4;
export const cubeFuseCost = 6;
export const cubeAwakenCost = 18;
export const cubeEngraveCost = 8;
export const cubeDecorateCost = 8;
export const cubeInscribeCost = 12;
export const cubeExtractCost = 1000;
export const cubeOfferCost = 3000;
export const cubeExtractLevel = 10;
export const cubeOfferLevel = 20;
export const cubeStashSynthesisCount = 9;

export const cubeOptionSlots = 2;

export type CubeOptionKind = "engraving" | "decoration" | "inscription";
type CubeOptionCountKey = "engravingCount" | "decorationCount" | "inscriptionCount";

const classWeaponTypes: Record<HeroClass, readonly ItemType[]> = {
  warrior: ["sword", "axe"],
  archer: ["bow"],
  mage: ["staff"],
  priest: ["staff"],
  rogue: ["dagger"],
  knight: ["sword"],
  ranger: ["bow"],
  sorcerer: ["staff"],
  paladin: ["sword", "staff"],
  druid: ["staff"],
};

export function initialCube(): CubeState {
  return normalizeCube();
}

export function normalizeCube(cube?: Partial<CubeState>): CubeState {
  const normalized = {
    dust: whole(cube?.dust),
    level: Math.max(1, whole(cube?.level)),
    crafts: whole(cube?.crafts),
    salvages: whole(cube?.salvages),
    enhancements: whole(cube?.enhancements),
    fusions: whole(cube?.fusions),
    awakenings: whole(cube?.awakenings),
    engravings: whole(cube?.engravings),
    decorations: whole(cube?.decorations),
    inscriptions: whole(cube?.inscriptions),
    bestFusionRank: whole(cube?.bestFusionRank),
    bestDecorationTier: whole(cube?.bestDecorationTier),
    bestEngravingTier: whole(cube?.bestEngravingTier),
    bestInscriptionTier: whole(cube?.bestInscriptionTier),
    bestSameItemInscriptions: whole(cube?.bestSameItemInscriptions),
    craftedAccessories: whole(cube?.craftedAccessories),
    bestCraftedAccessoryRank: whole(cube?.bestCraftedAccessoryRank),
    alchemies: whole(cube?.alchemies),
    alchemyGold: whole(cube?.alchemyGold),
    extractions: whole(cube?.extractions),
    offerings: whole(cube?.offerings),
    offeringGold: whole(cube?.offeringGold),
  };
  return withCubeLevel(normalized);
}

export function salvageEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const target = targetItem(state, heroIndex, rawSlot);
  const cube = normalizeCube(state.cube);
  if (!target.item) return { ...state, cube };
  const heroes = equipAt(state.heroes, target.heroIndex, target.slot, undefined);
  const nextCube = withCubeLevel({ ...cube, dust: cube.dust + salvageValue(target.item), salvages: cube.salvages + 1 });
  return normalizeParty({ ...state, heroes, cube: nextCube });
}

export function enhanceEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const target = targetItem(state, heroIndex, rawSlot);
  const cube = normalizeCube(state.cube);
  if (!target.item || cube.dust < cubeEnhanceCost) return { ...state, cube };
  const item = enhanceItem(target.item);
  const heroes = equipAt(state.heroes, target.heroIndex, target.slot, item);
  const nextCube = withCubeLevel({ ...cube, dust: cube.dust - cubeEnhanceCost, enhancements: cube.enhancements + 1 });
  return normalizeParty({ ...state, heroes, cube: nextCube });
}

export function craftEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const slot = safeSlot(rawSlot);
  const cube = normalizeCube(state.cube);
  if (!slot || cube.dust < cubeCraftCost) return { ...state, cube };
  const index = safeHeroIndex(state, heroIndex);
  const item = makeItem(state.rng, craftThreat(state), 0.08, slot, cubeAllowedTypes(state, slot));
  const heroes = equipAt(state.heroes, index, slot, item);
  const nextCube = countCraft({ ...cube, dust: cube.dust - cubeCraftCost }, item);
  return normalizeParty(recordObtainedItem({ ...state, heroes, cube: nextCube }, item));
}

export function fuseEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const target = targetItem(state, heroIndex, rawSlot);
  const donor = donorItem(state, target.heroIndex, target.slot);
  const cube = normalizeCube(state.cube);
  if (!target.item || !donor.item || !canSynthesize(target.item, donor.item) || cube.dust < cubeFuseCost) return { ...state, cube };
  const fused = fuseItems(target.item, donor.item);
  const cleared = equipAt(state.heroes, donor.heroIndex, target.slot, undefined);
  const heroes = equipAt(cleared, target.heroIndex, target.slot, fused);
  const rank = Math.max(cube.bestFusionRank, rarityRank(fused.rarity));
  const nextCube = withCubeLevel({ ...cube, dust: cube.dust - cubeFuseCost, fusions: cube.fusions + 1, bestFusionRank: rank });
  return normalizeParty({ ...state, heroes, cube: nextCube });
}

export function synthesizeStashItems(state: SimState, rawRarity?: unknown): SimState {
  const cube = normalizeCube(state.cube);
  const stash = normalizeStash(state.stash);
  const group = stashSynthesisGroup(stash.items, rawRarity);
  if (!group) return { ...state, cube, stash };
  const reward = stashSynthesisReward(state, group.items, group.rarity);
  const consumed = new Set(group.items.map((item) => item.id));
  const items = [reward, ...stash.items.filter((item) => !consumed.has(item.id))];
  const rank = Math.max(cube.bestFusionRank, rarityRank(reward.rarity));
  const nextCube = withCubeLevel({ ...cube, fusions: cube.fusions + 1, bestFusionRank: rank });
  const nextState = { ...state, cube: nextCube, stash: { ...stash, items, stored: stash.stored + 1 } };
  return normalizeParty(recordObtainedItem(nextState, reward));
}

export function awakenEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const target = targetItem(state, heroIndex, rawSlot);
  const cube = normalizeCube(state.cube);
  if (!target.item || target.item.awakened || cube.dust < cubeAwakenCost) return { ...state, cube };
  const heroes = equipAt(state.heroes, target.heroIndex, target.slot, awakenItem(target.item));
  const nextCube = withCubeLevel({ ...cube, dust: cube.dust - cubeAwakenCost, awakenings: cube.awakenings + 1 });
  return normalizeParty({ ...state, heroes, cube: nextCube });
}

export function engraveEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  return applyCubeOption(state, heroIndex, rawSlot, "engraving", cubeEngraveCost);
}

export function decorateEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  return applyCubeOption(state, heroIndex, rawSlot, "decoration", cubeDecorateCost);
}

export function inscribeEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  return applyCubeOption(state, heroIndex, rawSlot, "inscription", cubeInscribeCost);
}

export function alchemyEquipped(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const target = targetItem(state, heroIndex, rawSlot);
  const cube = normalizeCube(state.cube);
  if (!target.item) return { ...state, cube };
  const gold = alchemyGold(state, target.item, cube.level);
  const heroes = equipAt(state.heroes, target.heroIndex, target.slot, undefined);
  const player = { ...state.player, gold: state.player.gold + gold };
  const nextCube = withCubeLevel({ ...cube, alchemies: cube.alchemies + 1, alchemyGold: cube.alchemyGold + gold });
  const event = alchemyEvent(state.heroes[target.heroIndex], gold);
  return normalizeParty({ ...state, player, heroes, cube: nextCube, events: [event] });
}

export function extractEquipped(state: SimState, heroIndex: number, rawSlot: unknown, rawKind?: unknown): SimState {
  const target = targetItem(state, heroIndex, rawSlot);
  const cube = normalizeCube(state.cube);
  const kind = safeOptionKind(rawKind) ?? firstOption(target.item);
  if (!target.item || !kind || cube.level < cubeExtractLevel || state.player.gold < cubeExtractCost) return { ...state, cube };
  const heroes = equipAt(state.heroes, target.heroIndex, target.slot, withoutOption(target.item, kind));
  const player = { ...state.player, gold: state.player.gold - cubeExtractCost };
  const nextCube = withCubeLevel({ ...cube, extractions: cube.extractions + 1 });
  return normalizeParty({ ...state, player, heroes, cube: nextCube });
}

export function offerCube(state: SimState, rawSlot: unknown): SimState {
  const slot = safeSlot(rawSlot) ?? "accessory";
  const cube = normalizeCube(state.cube);
  if (cube.level < cubeOfferLevel || state.player.gold < cubeOfferCost) return { ...state, cube };
  const item = makeItem(state.rng, offerThreat(state, cube), 0.35, slot, cubeAllowedTypes(state, slot));
  const heroes = equipAt(state.heroes, 0, slot, item);
  const player = { ...state.player, gold: state.player.gold - cubeOfferCost };
  const nextCube = withCubeLevel({ ...cube, offerings: cube.offerings + 1, offeringGold: cube.offeringGold + cubeOfferCost });
  return normalizeParty(recordObtainedItem({ ...state, player, heroes, cube: nextCube }, item));
}

function applyCubeOption(state: SimState, heroIndex: number, rawSlot: unknown, kind: CubeOptionKind, cost: number): SimState {
  const target = targetItem(state, heroIndex, rawSlot);
  const cube = normalizeCube(state.cube);
  if (!target.item || optionBlocked(target.item, kind) || cube.dust < cost) return { ...state, cube };
  const tier = cubeOptionTier(cube.level);
  const item = cubeOptionItem(target.item, target.slot, kind, cube.level);
  const heroes = equipAt(state.heroes, target.heroIndex, target.slot, item);
  const nextCube = countCubeOption({ ...cube, dust: cube.dust - cost }, kind, tier, item.inscriptionAttempts);
  return normalizeParty({ ...state, heroes, cube: nextCube });
}

export function cubeOptionCount(item: Item | undefined, kind: CubeOptionKind): number {
  if (!item) return 0;
  const explicit = whole(item[optionCountKey(kind)]);
  const legacy = item[kind] ? 1 : 0;
  return Math.min(cubeOptionSlots, Math.max(explicit, legacy));
}

function optionBlocked(item: Item, kind: CubeOptionKind): boolean {
  return kind !== "inscription" && cubeOptionCount(item, kind) >= cubeOptionSlots;
}

function cubeOptionItem(item: Item, slot: EquipmentSlot, kind: CubeOptionKind, level: number): Item {
  const count = cubeOptionCount(item, kind);
  const next = withCubeOption(item, slot, kind, level, count);
  if (kind !== "inscription") return next;
  return { ...next, inscriptionAttempts: whole(item.inscriptionAttempts) + 1 };
}

function countCraft(cube: CubeState, item: Item): CubeState {
  const crafted = { ...cube, crafts: cube.crafts + 1 };
  if (item.slot !== "accessory") return withCubeLevel(crafted);
  const rank = Math.max(cube.bestCraftedAccessoryRank, rarityRank(item.rarity));
  return withCubeLevel({ ...crafted, craftedAccessories: cube.craftedAccessories + 1, bestCraftedAccessoryRank: rank });
}

function withCubeOption(item: Item, slot: EquipmentSlot, kind: CubeOptionKind, level: number, count: number): Item {
  const key = optionCountKey(kind);
  const nextCount = Math.min(cubeOptionSlots, count + 1);
  if (count >= cubeOptionSlots) return { ...item, [key]: nextCount };
  const base: ItemStats = item[kind] ?? {};
  const option = addStats(base, optionStats(slot, kind, level));
  return { ...item, [kind]: option, [key]: nextCount };
}

function optionCountKey(kind: CubeOptionKind): CubeOptionCountKey {
  if (kind === "engraving") return "engravingCount";
  if (kind === "decoration") return "decorationCount";
  return "inscriptionCount";
}

function targetItem(state: SimState, heroIndex: number, rawSlot: unknown): { heroIndex: number; slot: EquipmentSlot; item?: Item } {
  const slot = safeSlot(rawSlot) ?? "weapon";
  const index = safeHeroIndex(state, heroIndex);
  return { heroIndex: index, slot, item: state.heroes[index]?.equipment?.[slot] };
}

function donorItem(state: SimState, targetIndex: number, slot: EquipmentSlot): { heroIndex: number; item?: Item } {
  const heroIndex = state.heroes.findIndex((hero, index) => index !== targetIndex && Boolean(hero.equipment?.[slot]));
  return { heroIndex, item: heroIndex >= 0 ? state.heroes[heroIndex].equipment?.[slot] : undefined };
}

function canSynthesize(target: Item, donor: Item): boolean {
  return isSynthesizableItem(target) && isSynthesizableItem(donor);
}

function stashSynthesisGroup(items: Item[], rawRarity: unknown): { rarity: OriginalItemRarity; items: Item[] } | undefined {
  const requested = originalRarity(rawRarity);
  if (requested) return matchingSynthesisGroup(items, requested);
  for (const rarity of rarities) {
    const group = matchingSynthesisGroup(items, rarity);
    if (group) return group;
  }
  return undefined;
}

function matchingSynthesisGroup(items: Item[], rarity: OriginalItemRarity): { rarity: OriginalItemRarity; items: Item[] } | undefined {
  if (!nextOriginalRarity(rarity)) return undefined;
  const matches = items.filter((item) => !item.locked && originalRarity(item.rarity) === rarity && isSynthesizableItem(item));
  return matches.length >= cubeStashSynthesisCount ? { rarity, items: matches.slice(0, cubeStashSynthesisCount) } : undefined;
}

function stashSynthesisReward(state: SimState, items: Item[], rarity: OriginalItemRarity): Item {
  const rewardRarity = nextOriginalRarity(rarity) ?? rarity;
  const slot = synthesisRewardSlot(items);
  return makeItemAtRarity(state.rng, stashSynthesisThreat(state, rewardRarity), rewardRarity, slot, cubeAllowedTypes(state, slot));
}

function originalRarity(value: unknown): OriginalItemRarity | undefined {
  if (typeof value !== "string") return undefined;
  return rarities[rarityRank(value as Item["rarity"])];
}

function nextOriginalRarity(rarity: OriginalItemRarity): OriginalItemRarity | undefined {
  const index = rarities.indexOf(rarity);
  return index >= 0 ? rarities[index + 1] : undefined;
}

function synthesisRewardSlot(items: Item[]): EquipmentSlot {
  const counts = new Map<EquipmentSlot, number>();
  for (const item of items) counts.set(item.slot, (counts.get(item.slot) ?? 0) + 1);
  return itemSlots.reduce((best, slot) => ((counts.get(slot) ?? 0) > (counts.get(best) ?? 0) ? slot : best), items[0]?.slot ?? "weapon");
}

function stashSynthesisThreat(state: SimState, rarity: OriginalItemRarity): number {
  return Math.max(1, state.player.level + state.progress.bossKills + rarityRank(rarity) * 4);
}

function cubeAllowedTypes(state: SimState, slot: EquipmentSlot): readonly ItemType[] | undefined {
  if (slot !== "weapon") return undefined;
  const types = state.roster.unlocked.flatMap((cls) => classWeaponTypes[cls]);
  return [...new Set(types)];
}

function safeHeroIndex(state: SimState, index: number): number {
  return Math.min(Math.max(0, Math.floor(index || 0)), Math.max(0, state.heroes.length - 1));
}

function safeSlot(value: unknown): EquipmentSlot | undefined {
  return itemSlots.includes(value as EquipmentSlot) ? (value as EquipmentSlot) : undefined;
}

function equipAt(heroes: HeroEntity[], index: number, slot: EquipmentSlot, item?: Item): HeroEntity[] {
  return heroes.map((hero, i) => (i === index ? { ...hero, equipment: { ...hero.equipment, [slot]: item } } : hero));
}

function enhanceItem(item: Item): Item {
  const upgrade = whole(item.upgrade) + 1;
  return { ...item, name: upgradeName(item.name, upgrade), power: item.power + 2, stats: scaleStats(item.stats, 1.12), upgrade };
}

function fuseItems(target: Item, donor: Item): Item {
  const upgrade = whole(target.upgrade) + 1;
  const stats = addStats(scaleStats(target.stats, 1.08), scaleStats(donor.stats, 0.35));
  return { ...target, name: upgradeName(`합성 ${target.name}`, upgrade), power: target.power + Math.ceil(donor.power * 0.35), stats, upgrade };
}

function awakenItem(item: Item): Item {
  return { ...item, name: upgradeName(`각성 ${item.name}`, whole(item.upgrade) + 1), power: item.power + 4, stats: scaleStats(item.stats, 1.24), awakened: true };
}

function countCubeOption(cube: CubeState, kind: CubeOptionKind, tier: number, attempts = 0): CubeState {
  if (kind === "engraving") return withCubeLevel({ ...cube, engravings: cube.engravings + 1, bestEngravingTier: Math.max(cube.bestEngravingTier, tier) });
  if (kind === "decoration") return withCubeLevel({ ...cube, decorations: cube.decorations + 1, bestDecorationTier: Math.max(cube.bestDecorationTier, tier) });
  return withCubeLevel({
    ...cube,
    inscriptions: cube.inscriptions + 1,
    bestInscriptionTier: Math.max(cube.bestInscriptionTier, tier),
    bestSameItemInscriptions: Math.max(cube.bestSameItemInscriptions, attempts),
  });
}

function optionStats(slot: EquipmentSlot, kind: CubeOptionKind, level: number): ItemStats {
  const tier = cubeOptionTier(level);
  if (kind === "engraving") return slotStats(slot, { power: 4 * tier }, { defense: 3 * tier }, { cooldownReduction: 0.01 * tier });
  if (kind === "decoration") return slotStats(slot, { critChance: 0.015 * tier }, { maxHp: 12 * tier }, { magicFind: 0.015 * tier });
  return slotStats(slot, { elementalDamage: 3 * tier }, { thorns: 2 * tier }, { attackSpeed: 0.01 * tier });
}

export function cubeOptionTier(level: number): number {
  return Math.max(1, Math.min(5, Math.ceil(whole(level) / 10)));
}

function slotStats(slot: EquipmentSlot, weapon: ItemStats, armor: ItemStats, accessory: ItemStats): ItemStats {
  if (slot === "weapon") return weapon;
  if (slot === "armor") return armor;
  return accessory;
}

function safeOptionKind(value: unknown): CubeOptionKind | undefined {
  return value === "engraving" || value === "decoration" || value === "inscription" ? value : undefined;
}

function firstOption(item?: Item): CubeOptionKind | undefined {
  if (item?.engraving) return "engraving";
  if (item?.decoration) return "decoration";
  return item?.inscription ? "inscription" : undefined;
}

function withoutOption(item: Item, kind: CubeOptionKind): Item {
  const next = { ...item };
  delete next[kind];
  delete next[optionCountKey(kind)];
  return next;
}

function scaleStats(stats: ItemStats, factor: number): ItemStats {
  return Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, Number((Number(value) * factor).toFixed(3))]));
}

function addStats(base: ItemStats, extra: ItemStats): ItemStats {
  const out = { ...base };
  for (const [key, value] of Object.entries(extra)) out[key as keyof ItemStats] = Number(((out[key as keyof ItemStats] ?? 0) + Number(value)).toFixed(3));
  return out;
}

function salvageValue(item: Item): number {
  const rarity = rarityRank(item.rarity) + 1;
  return Math.max(8, Math.ceil(item.power / 2) + rarity * 3 + whole(item.upgrade) * 2);
}

function alchemyValue(item: Item, cubeLevel: number): number {
  const rarity = rarityRank(item.rarity) + 1;
  return Math.max(12, Math.round(itemScore(item) * 1.6 + rarity * 10 + cubeLevel * 3));
}

function alchemyGold(state: SimState, item: Item, cubeLevel: number): number {
  const bonus = runeRewardBonus(state.runes).gold;
  return Math.floor(alchemyValue(item, cubeLevel) * (1 + bonus));
}

function alchemyEvent(hero: HeroEntity | undefined, gold: number) {
  return { text: `+${gold}G`, x: hero?.pos.x ?? 0, y: (hero?.pos.y ?? 0) - 24, color: "#ffd166", skillId: "alchemy_gold" };
}

function withCubeLevel(cube: CubeState): CubeState {
  return { ...cube, level: Math.max(1, cube.level, calculatedCubeLevel(cube)) };
}

function calculatedCubeLevel(cube: CubeState): number {
  const optionOps = cube.engravings + cube.decorations + cube.inscriptions;
  const spendOps = cube.extractions + cube.offerings * 2 + Math.floor((cube.alchemyGold + cube.offeringGold) / 300);
  const ops = cube.crafts + cube.salvages + cube.enhancements + cube.fusions + cube.awakenings + cube.alchemies + optionOps + spendOps;
  return Math.floor(ops * 1.5) + 1;
}

function offerThreat(state: SimState, cube: CubeState): number {
  return Math.max(craftThreat(state), state.player.level + cube.level + state.progress.bossKills);
}

function upgradeName(name: string, upgrade: number): string {
  return `${name.replace(/\s\+\d+$/, "")} +${upgrade}`;
}

function craftThreat(state: SimState): number {
  return Math.max(1, state.player.level + state.progress.bossKills + state.cube.crafts);
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
