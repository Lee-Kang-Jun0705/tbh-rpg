import type { EquipmentSlot, ItemRarity, ItemStats, ItemType, OriginalItemRarity } from "../sim/types";

export const itemSlots: EquipmentSlot[] = ["weapon", "armor", "accessory"];
export const rarities: OriginalItemRarity[] = [
  "Common",
  "Uncommon",
  "Rare",
  "Legendary",
  "Immortal",
  "Arcana",
  "Beyond",
  "Celestial",
  "Divine",
  "Cosmic",
];

export type ItemTypeMeta = {
  id: ItemType;
  name: string;
  slot: EquipmentSlot;
  tendency: ItemStats;
};

export const itemTypes: ItemTypeMeta[] = [
  { id: "sword", name: "검", slot: "weapon", tendency: { power: 1.0, critChance: 0.04 } },
  { id: "axe", name: "도끼", slot: "weapon", tendency: { power: 1.18, critDamage: 0.2 } },
  { id: "bow", name: "활", slot: "weapon", tendency: { power: 0.92, penetration: 0.12 } },
  { id: "staff", name: "지팡이", slot: "weapon", tendency: { power: 1.05, elementalDamage: 0.18 } },
  { id: "dagger", name: "단검", slot: "weapon", tendency: { power: 0.8, attackSpeed: 0.12, critChance: 0.06 } },
  { id: "helmet", name: "투구", slot: "armor", tendency: { defense: 0.55, maxHp: 1.6 } },
  { id: "body", name: "갑옷", slot: "armor", tendency: { defense: 0.6, maxHp: 3.0 } },
  { id: "gloves", name: "장갑", slot: "armor", tendency: { defense: 0.3, attackSpeed: 0.05 } },
  { id: "boots", name: "신발", slot: "armor", tendency: { defense: 0.3, moveSpeed: 0.1 } },
  { id: "ring", name: "반지", slot: "accessory", tendency: { power: 0.3, critChance: 0.03 } },
  { id: "amulet", name: "목걸이", slot: "accessory", tendency: { power: 0.4, cooldownReduction: 0.04 } },
];

const typesBySlot = new Map<EquipmentSlot, ItemTypeMeta[]>();
for (const meta of itemTypes) {
  const list = typesBySlot.get(meta.slot) ?? [];
  list.push(meta);
  typesBySlot.set(meta.slot, list);
}

export function itemTypesForSlot(slot: EquipmentSlot): ItemTypeMeta[] {
  return typesBySlot.get(slot) ?? [];
}

const typeById = new Map(itemTypes.map((meta) => [meta.id, meta]));

export function itemTypeMeta(id: ItemType): ItemTypeMeta {
  const meta = typeById.get(id);
  if (!meta) throw new Error(`Unknown item type: ${id}`);
  return meta;
}

export type RarityMeta = {
  label: string;
  color: string;
  powerMult: number;
};

export const rarityMeta: Record<ItemRarity, RarityMeta> = {
  Common: { label: "Common", color: "#d7dbe2", powerMult: 1 },
  Uncommon: { label: "Uncommon", color: "#8fd694", powerMult: 1.18 },
  Rare: { label: "Rare", color: "#65a7ff", powerMult: 1.42 },
  Legendary: { label: "Legendary", color: "#d9b45f", powerMult: 1.75 },
  Immortal: { label: "Immortal", color: "#c477ff", powerMult: 2.15 },
  Arcana: { label: "Arcana", color: "#ff8a3d", powerMult: 2.7 },
  Beyond: { label: "Beyond", color: "#ff5fb8", powerMult: 3.35 },
  Celestial: { label: "Celestial", color: "#5ff4e8", powerMult: 4.2 },
  Divine: { label: "Divine", color: "#ffe66d", powerMult: 5.15 },
  Cosmic: { label: "Cosmic", color: "#bdf7ff", powerMult: 6.25 },
  일반: { label: "일반", color: "#d7dbe2", powerMult: 1 },
  고급: { label: "고급", color: "#8fd694", powerMult: 1.18 },
  마법: { label: "마법", color: "#65a7ff", powerMult: 1.42 },
  희귀: { label: "희귀", color: "#d9b45f", powerMult: 1.75 },
  영웅: { label: "영웅", color: "#c477ff", powerMult: 2.15 },
  전설: { label: "전설", color: "#ff8a3d", powerMult: 2.7 },
  신화: { label: "신화", color: "#ff5fb8", powerMult: 3.35 },
  태초: { label: "태초", color: "#5ff4e8", powerMult: 4.2 },
};

const legacyRank: Record<string, number> = { 일반: 0, 고급: 1, 마법: 2, 희귀: 3, 영웅: 4, 전설: 5, 신화: 7, 태초: 9 };

export function rarityRank(rarity: ItemRarity): number {
  const index = rarities.indexOf(rarity as OriginalItemRarity);
  return index >= 0 ? index : legacyRank[rarity] ?? 0;
}

export const slotLabels: Record<EquipmentSlot, string> = {
  weapon: "무기",
  armor: "방어구",
  accessory: "장신구",
};
