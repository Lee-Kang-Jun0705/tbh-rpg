import { affixPool, rarityAffixCounts, rarityAffixScale } from "../data/affixes";
import { pickItemTemplate } from "../data/itemCatalog";
import { itemSetMeta, itemSets } from "../data/itemSets";
import { itemSlots, itemTypeMeta, itemTypes, rarities, rarityMeta, rarityRank } from "../data/items";
import { passiveSkills, skillById } from "../data/skills";
import { classBuildPlan } from "./classBuilds";
import { nextInt, type Rng } from "./rng";
import type { Entity, Equipment, EquipmentSlot, HeroEntity, Item, ItemAffix, ItemProvenance, ItemRarity, ItemSetId, ItemStats, ItemStatKey, ItemType } from "./types";

export type ActiveSetBonus = {
  id: ItemSetId;
  pieces: number;
  stats: ItemStats;
};

export type MonsterLootBias = {
  slot?: EquipmentSlot;
  types?: readonly ItemType[];
};

const rarityCuts = [0.55, 0.74, 0.87, 0.94, 0.975, 0.99, 0.996, 0.999, 0.9997, 1];
const statWeights: Record<ItemStatKey, number> = {
  power: 1,
  maxHp: 0.18,
  defense: 1.15,
  attackSpeed: 18,
  critChance: 20,
  critDamage: 6,
  magicFind: 8,
  lifeSteal: 30,
  penetration: 14,
  elementalDamage: 12,
  cooldownReduction: 16,
  moveSpeed: 6,
  thorns: 5,
};

export function pickRarity(threat: number, roll: number, magicFind = 0): ItemRarity {
  if (!Number.isFinite(roll) || roll < 0 || roll > 1) return "Common";
  const luck = Math.min(0.18, Math.max(0, threat) * 0.004 + Math.max(0, magicFind) * 0.3);
  const cuts = rarityCuts.map((cut, index) => (index === rarityCuts.length - 1 ? 1 : cut - luck * (1 - cut)));
  const index = cuts.findIndex((cut) => roll <= cut);
  return rarities[index >= 0 ? index : 0];
}

export function makeItem(rng: Rng, threat: number, magicFind = 0, forcedSlot?: EquipmentSlot, allowedTypes?: readonly ItemType[]): Item {
  const rarity = pickRarity(threat, rng(), magicFind);
  return buildItem(rng, threat, rarity, forcedSlot, allowedTypes);
}

export function makeItemAtRarity(rng: Rng, threat: number, rarity: ItemRarity, forcedSlot?: EquipmentSlot, allowedTypes?: readonly ItemType[]): Item {
  return buildItem(rng, threat, rarity, forcedSlot, allowedTypes);
}

export function makeItemAtLeastRarity(
  rng: Rng,
  threat: number,
  minRarity: ItemRarity,
  magicFind = 0,
  forcedSlot?: EquipmentSlot,
  allowedTypes?: readonly ItemType[],
): Item {
  const rolled = pickRarity(threat, rng(), magicFind);
  const rarity = rarityRank(rolled) >= rarityRank(minRarity) ? rolled : minRarity;
  return buildItem(rng, threat, rarity, forcedSlot, allowedTypes);
}

function buildItem(rng: Rng, threat: number, rarity: ItemRarity, forcedSlot?: EquipmentSlot, allowedTypes?: readonly ItemType[]): Item {
  const slot = forcedSlot ?? itemSlots[nextInt(rng, itemSlots.length)];
  const template = pickItemTemplate(rng, slot, rarity, allowedTypes);
  const type = template.type;
  const level = Math.max(1, Math.floor(threat));
  const power = basePower(level, rarity);
  const setId = rollSetId(rng, rarity);
  const affixes = rollAffixes(rng, rarity, slot, power);
  const stats = mergeStats(baseStats(slot, type, power), ...affixes.map(affixStats));
  const name = itemName(rarity, template.name, affixes, setId);
  return { id: itemId(rng), templateId: template.id, name, slot, type, rarity, level, power, stats, affixes, setId };
}

export function autoEquipBest(heroes: HeroEntity[], item: Item): HeroEntity[] {
  const index = bestEquipIndex(heroes, item);
  if (index < 0) return heroes;
  return heroes.map((hero, i) => (i === index ? equipItem(hero, item) : hero));
}

export function equipmentStats(entity: Entity): ItemStats {
  const equipment = entity.equipment ?? {};
  return mergeStats(...equipmentStatBlocks(equipment), setStats(equipment), passiveStats(entity), activeBuffStats(entity));
}

export function activeSetBonuses(equipment: Equipment): ActiveSetBonus[] {
  const counts = Object.values(equipment).reduce<Record<string, number>>(countSet, {});
  return itemSets
    .map((set) => ({ id: set.id, pieces: counts[set.id] ?? 0, stats: setBonus(set.id, counts[set.id] ?? 0) }))
    .filter((bonus) => Object.keys(bonus.stats).length > 0);
}

export function itemTotalStats(item?: Pick<Item, "stats"> & Partial<Pick<Item, "decoration" | "engraving" | "inscription">>): ItemStats {
  if (!item) return {};
  return mergeStats(item.stats, item.engraving, item.decoration, item.inscription);
}

export function itemScore(item?: Pick<Item, "stats" | "power"> & Partial<Pick<Item, "decoration" | "engraving" | "inscription">>): number {
  if (!item) return 0;
  const statScore = Object.entries(itemTotalStats(item)).reduce((sum, [key, value]) => sum + statValue(key, value), 0);
  return Math.round((item.power || 0) + statScore);
}

export function isSynthesizableItem(item?: Pick<Item, "synthesizable">): boolean {
  return item?.synthesizable !== false;
}

export function normalizeItem(value: unknown): Item | undefined {
  if (!isRecord(value)) return undefined;
  const slot = validSlot(value.slot);
  const type = validType(value.type, slot);
  const rarity = validRarity(value.rarity);
  const level = positiveWhole(value.level);
  const power = positiveWhole(value.power);
  if (!slot || !type || !rarity || !level || !power) return undefined;
  return {
    id: safeText(value.id) ?? `item-${slot}-${type}`,
    templateId: safeText(value.templateId),
    name: safeText(value.name) ?? itemTypeMeta(type).name,
    slot,
    type,
    rarity,
    level,
    power,
    stats: cleanStats(value.stats),
    affixes: cleanAffixes(value.affixes),
    locked: value.locked === true ? true : undefined,
    synthesizable: value.synthesizable === false ? false : undefined,
    upgrade: optionalWhole(value.upgrade),
    setId: validSet(value.setId),
    awakened: value.awakened === true ? true : undefined,
    decoration: cleanStatsOrUndefined(value.decoration),
    engraving: cleanStatsOrUndefined(value.engraving),
    inscription: cleanStatsOrUndefined(value.inscription),
    inscriptionAttempts: optionalWhole(value.inscriptionAttempts),
    decorationCount: optionalWhole(value.decorationCount),
    engravingCount: optionalWhole(value.engravingCount),
    inscriptionCount: optionalWhole(value.inscriptionCount),
    provenance: cleanProvenance(value.provenance),
  };
}

export function partyMagicFind(heroes: HeroEntity[]): number {
  return heroes.reduce((sum, hero) => sum + (equipmentStats(hero).magicFind ?? 0), 0);
}

export function tryDropItem(rng: Rng, enemy: Entity, itemFind: number, rarityLuck = 0): Item | undefined {
  const chance = Math.min(0.22, 0.08 + itemFind * 0.25);
  if (rng() > chance) return undefined;
  const bias = monsterLootBias(enemy);
  return makeItem(rng, enemyThreat(enemy), itemFind + rarityLuck, bias.slot, bias.types);
}

export function monsterLootBias(enemy: Pick<Entity, "monster">): MonsterLootBias {
  const family = enemy.monster?.split("-").pop();
  if (family === "skeleton") return { slot: "weapon", types: ["sword", "axe"] };
  if (family === "goblin") return { slot: "weapon", types: ["dagger", "bow", "sword"] };
  if (family === "demon") return { slot: "weapon", types: ["staff", "axe"] };
  if (family === "orc" || family === "brute") return { slot: "armor", types: ["helmet", "body", "gloves"] };
  if (family === "spider") return { slot: "armor", types: ["boots", "gloves"] };
  if (family === "bat" || family === "ghost" || family === "slime") return { slot: "accessory", types: ["ring", "amulet"] };
  return {};
}

export function mergeStats(...blocks: Array<ItemStats | undefined>): ItemStats {
  return blocks.reduce<ItemStats>((total, block) => addStats(total, block), {});
}

function equipmentStatBlocks(equipment: Equipment): ItemStats[] {
  return Object.values(equipment).map(itemTotalStats);
}

function passiveStats(entity: Entity): ItemStats {
  return mergeStats(...passiveSkills(entity.cls).map((skill) => (skill.stat ? { [skill.stat]: skill.statValue ?? 0 } : {})));
}

function activeBuffStats(entity: Entity): ItemStats {
  const skill = entity.buffMs && entity.buffMs > 0 ? skillById(entity.buffSkillId ?? "") : undefined;
  return skill?.stat ? { [skill.stat]: skill.statValue ?? 0 } : {};
}

function rollAffixes(rng: Rng, rarity: ItemRarity, slot: Item["slot"], power: number): ItemAffix[] {
  const count = affixCount(rng, rarity);
  const pool = affixPool.filter((def) => canRollAffix(def.minRarity, rarity) && (!def.slots || def.slots.includes(slot)));
  const picked: ItemAffix[] = [];
  while (picked.length < count && pool.length > 0) {
    const [def] = pool.splice(nextInt(rng, pool.length), 1);
    picked.push({ id: def.id, name: def.name, stat: def.stat, value: affixValue(def, rarity, power) });
  }
  return picked;
}

function rollSetId(rng: Rng, rarity: ItemRarity): ItemSetId | undefined {
  if (rarityRank(rarity) < rarityRank("Legendary")) return undefined;
  if (rng() > 0.28) return undefined;
  return itemSets[nextInt(rng, itemSets.length)].id;
}

function affixCount(rng: Rng, rarity: ItemRarity): number {
  const [min, max] = rarityAffixCounts[rarity];
  return min + nextInt(rng, max - min + 1);
}

function affixValue(def: (typeof affixPool)[number], rarity: ItemRarity, power: number): number {
  const scaled = (def.base + power * def.perPower) * rarityAffixScale[rarity];
  const capped = def.cap === undefined ? scaled : Math.min(def.cap, scaled);
  return def.percent ? Number(capped.toFixed(3)) : Math.max(1, Math.round(capped));
}

function baseStats(_slot: Item["slot"], type: ItemType, power: number): ItemStats {
  const out: ItemStats = {};
  for (const [key, mult] of Object.entries(itemTypeMeta(type).tendency)) {
    out[key as ItemStatKey] = scaleTendency(key as ItemStatKey, mult ?? 0, power);
  }
  return out;
}

function scaleTendency(key: ItemStatKey, mult: number, power: number): number {
  // 정수형 스탯(power/maxHp/defense)은 power 기반 절대값, 비율형은 곱계수 자체를 사용
  if (key === "power" || key === "defense") return Math.max(0, Math.round(power * mult));
  if (key === "maxHp") return Math.max(0, Math.round(power * mult));
  return Number(mult.toFixed(3));
}

function addStats(base: ItemStats, block?: ItemStats): ItemStats {
  const next = { ...base };
  for (const [key, value] of Object.entries(block ?? {})) next[key as ItemStatKey] = roundStat((next[key as ItemStatKey] ?? 0) + value);
  return next;
}

function bestEquipIndex(heroes: HeroEntity[], item: Item): number {
  let best = -1;
  let bestGain = 0;
  heroes.forEach((hero, index) => {
    const gain = classEquipScore(hero, item) - classEquipScore(hero, hero.equipment?.[item.slot]);
    if (gain > bestGain) [best, bestGain] = [index, gain];
  });
  return best;
}

function classEquipScore(hero: HeroEntity, item?: Item): number {
  if (!item) return 0;
  const plan = classBuildPlan(hero.cls);
  const fit = plan[item.slot].includes(item.type) ? 1.25 : 0.55;
  return Math.round(itemScore(item) * fit + buildStatBonus(item, plan.stats));
}

function buildStatBonus(item: Item, stats: readonly ItemStatKey[]): number {
  const total = itemTotalStats(item);
  return stats.reduce((sum, stat) => sum + statValue(stat, total[stat]) * 0.55, 0);
}

function equipItem(hero: HeroEntity, item: Item): HeroEntity {
  return { ...hero, equipment: { ...hero.equipment, [item.slot]: item } };
}

function affixStats(affix: ItemAffix): ItemStats {
  return { [affix.stat]: affix.value };
}

function canRollAffix(minRarity: ItemRarity, rarity: ItemRarity): boolean {
  return rarityRank(rarity) >= rarityRank(minRarity);
}

function basePower(level: number, rarity: ItemRarity): number {
  return Math.max(1, Math.round((4 + level * 2) * rarityMeta[rarity].powerMult));
}

function itemName(rarity: ItemRarity, templateName: string, affixes: ItemAffix[], setId?: ItemSetId): string {
  const prefix = affixes[0]?.name ?? rarityMeta[rarity].label;
  const set = setId ? `${itemSetMeta(setId).name} ` : "";
  return `${set}${prefix} ${templateName}`;
}

function itemId(rng: Rng): string {
  return `item-${nextInt(rng, 1_000_000).toString(36)}`;
}

function statValue(key: string, value = 0): number {
  return value * (statWeights[key as ItemStatKey] ?? 0);
}

function roundStat(value: number): number {
  return Number(value.toFixed(3));
}

function cleanAffixes(value: unknown): ItemAffix[] {
  if (!Array.isArray(value)) return [];
  return value.map(cleanAffix).filter((affix): affix is ItemAffix => Boolean(affix));
}

function cleanAffix(value: unknown): ItemAffix | undefined {
  if (!isRecord(value)) return undefined;
  const stat = validStat(value.stat);
  const amount = finite(value.value);
  if (!stat || amount === undefined) return undefined;
  return { id: safeText(value.id) ?? stat, name: safeText(value.name) ?? stat, stat, value: amount };
}

function cleanStats(value: unknown): ItemStats {
  if (!isRecord(value)) return {};
  return Object.entries(value).reduce<ItemStats>((stats, [key, amount]) => {
    const stat = validStat(key);
    const safe = finite(amount);
    if (stat && safe !== undefined) stats[stat] = roundStat(safe);
    return stats;
  }, {});
}

function cleanStatsOrUndefined(value: unknown): ItemStats | undefined {
  const stats = cleanStats(value);
  return Object.keys(stats).length ? stats : undefined;
}

function enemyThreat(enemy: Entity): number {
  const level = Math.max(1, enemy.level);
  const pressure = Math.max(0, enemy.power) * 0.04 + Math.max(0, enemy.defense) * 0.08;
  return Math.min(level + 12, level + pressure);
}

function setStats(equipment: Equipment): ItemStats {
  return mergeStats(...activeSetBonuses(equipment).map((bonus) => bonus.stats));
}

function countSet(counts: Record<string, number>, item?: Item): Record<string, number> {
  if (item?.setId) counts[item.setId] = (counts[item.setId] ?? 0) + 1;
  return counts;
}

function setBonus(id: ItemSetId, count: number): ItemStats {
  const meta = itemSetMeta(id);
  if (count >= 3) return mergeStats(meta.twoPiece, meta.threePiece);
  return count >= 2 ? meta.twoPiece : {};
}

function validSlot(value: unknown): EquipmentSlot | undefined {
  return itemSlots.includes(value as EquipmentSlot) ? (value as EquipmentSlot) : undefined;
}

function validType(value: unknown, slot?: EquipmentSlot): ItemType | undefined {
  const found = itemTypes.find((meta) => meta.id === value && meta.slot === slot);
  return found?.id;
}

function validRarity(value: unknown): ItemRarity | undefined {
  return typeof value === "string" && value in rarityMeta ? (value as ItemRarity) : undefined;
}

function validSet(value: unknown): ItemSetId | undefined {
  return itemSets.some((set) => set.id === value) ? (value as ItemSetId) : undefined;
}

function cleanProvenance(value: unknown): ItemProvenance | undefined {
  if (!isRecord(value)) return undefined;
  const source = provenanceSource(value.source);
  if (!source) return undefined;
  return {
    source,
    route: safeText(value.route),
    region: safeText(value.region),
    bossId: safeText(value.bossId),
    bossTitle: safeText(value.bossTitle),
    bossLootLabel: safeText(value.bossLootLabel),
    chestKind: chestKind(value.chestKind),
    monster: safeText(value.monster) as ItemProvenance["monster"],
  };
}

function provenanceSource(value: unknown): ItemProvenance["source"] | undefined {
  return value === "drop" || value === "chest" || value === "market" || value === "cube" ? value : undefined;
}

function chestKind(value: unknown): ItemProvenance["chestKind"] | undefined {
  return value === "normal" || value === "boss" || value === "actBoss" ? value : undefined;
}

function validStat(value: unknown): ItemStatKey | undefined {
  return typeof value === "string" && value in statWeights ? (value as ItemStatKey) : undefined;
}

function positiveWhole(value: unknown): number | undefined {
  const amount = finite(value);
  return amount && amount > 0 ? Math.floor(amount) : undefined;
}

function optionalWhole(value: unknown): number | undefined {
  const amount = finite(value);
  return amount === undefined ? undefined : Math.max(0, Math.floor(amount));
}

function finite(value: unknown): number | undefined {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : undefined;
}

function safeText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object");
}
