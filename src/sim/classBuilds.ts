import type { HeroClass } from "../data/classes";
import type { EquipmentSlot, HeroEntity, Item, ItemStats, ItemStatKey, ItemType } from "./types";

export type ClassBuildPlan = {
  weapon: ItemType[];
  armor: ItemType[];
  accessory: ItemType[];
  stats: ItemStatKey[];
};

export type GearFit = {
  score: number;
  matched: number;
  total: number;
  missing: ItemStatKey[];
};

export const classBuildPlans: Record<HeroClass, ClassBuildPlan> = {
  warrior: { weapon: ["sword", "axe"], armor: ["body", "helmet"], accessory: ["ring"], stats: ["defense", "maxHp", "thorns", "lifeSteal"] },
  archer: { weapon: ["bow"], armor: ["gloves", "boots"], accessory: ["ring", "amulet"], stats: ["penetration", "critChance", "attackSpeed", "power"] },
  mage: { weapon: ["staff"], armor: ["body"], accessory: ["amulet"], stats: ["elementalDamage", "cooldownReduction", "power", "magicFind"] },
  priest: { weapon: ["staff"], armor: ["body", "helmet"], accessory: ["amulet"], stats: ["cooldownReduction", "maxHp", "defense", "magicFind"] },
  rogue: { weapon: ["dagger"], armor: ["gloves", "boots"], accessory: ["ring"], stats: ["attackSpeed", "critChance", "critDamage", "lifeSteal"] },
  knight: { weapon: ["sword"], armor: ["body", "helmet"], accessory: ["ring"], stats: ["defense", "maxHp", "thorns", "lifeSteal"] },
  ranger: { weapon: ["bow"], armor: ["gloves", "boots"], accessory: ["ring"], stats: ["attackSpeed", "penetration", "critChance", "moveSpeed"] },
  sorcerer: { weapon: ["staff"], armor: ["body", "gloves"], accessory: ["amulet"], stats: ["elementalDamage", "cooldownReduction", "critDamage", "power"] },
  paladin: { weapon: ["sword", "staff"], armor: ["body", "helmet"], accessory: ["amulet"], stats: ["maxHp", "defense", "cooldownReduction", "lifeSteal"] },
  druid: { weapon: ["staff"], armor: ["body", "boots"], accessory: ["amulet", "ring"], stats: ["lifeSteal", "cooldownReduction", "magicFind", "maxHp"] },
};

export function classBuildPlan(cls: HeroClass): ClassBuildPlan {
  return classBuildPlans[cls];
}

export function preferredTypes(cls: HeroClass, slot: EquipmentSlot): ItemType[] {
  return classBuildPlan(cls)[slot];
}

export function gearFit(hero: HeroEntity): GearFit {
  const plan = classBuildPlan(hero.cls);
  const typeHits = ["weapon", "armor", "accessory"].filter((slot) => equippedPreferred(hero.equipment?.[slot as EquipmentSlot], plan, slot as EquipmentSlot)).length;
  const stats = mergedEquipmentStats(hero);
  const statHits = plan.stats.filter((stat) => (stats[stat] ?? 0) > 0);
  const total = plan.stats.length + 3;
  const matched = typeHits + statHits.length;
  return { score: Math.round((matched / total) * 100), matched, total, missing: plan.stats.filter((stat) => !statHits.includes(stat)) };
}

function equippedPreferred(item: Item | undefined, plan: ClassBuildPlan, slot: EquipmentSlot): boolean {
  return Boolean(item && plan[slot].includes(item.type));
}

function mergedEquipmentStats(hero: HeroEntity): ItemStats {
  return Object.values(hero.equipment ?? {}).reduce<ItemStats>((stats, item) => sumStats(stats, itemStatsForFit(item)), {});
}

function sumStats(base: ItemStats, add: ItemStats): ItemStats {
  const next = { ...base };
  for (const [key, value] of Object.entries(add)) next[key as ItemStatKey] = (next[key as ItemStatKey] ?? 0) + (value ?? 0);
  return next;
}

function itemStatsForFit(item?: Item): ItemStats {
  if (!item) return {};
  return sumStats(sumStats(sumStats(item.stats, item.engraving ?? {}), item.decoration ?? {}), item.inscription ?? {});
}
