import type { EquipmentSlot, ItemRarity, ItemStatKey } from "../sim/types";

export type AffixDef = {
  id: string;
  name: string;
  stat: ItemStatKey;
  minRarity: ItemRarity;
  slots?: EquipmentSlot[];
  base: number;
  perPower: number;
  cap?: number;
  percent?: boolean;
};

export const rarityAffixCounts: Record<ItemRarity, [number, number]> = {
  Common: [0, 1],
  Uncommon: [1, 1],
  Rare: [1, 2],
  Legendary: [2, 3],
  Immortal: [3, 4],
  Arcana: [4, 5],
  Beyond: [5, 6],
  Celestial: [6, 6],
  Divine: [6, 7],
  Cosmic: [7, 7],
  일반: [0, 1],
  고급: [1, 1],
  마법: [1, 2],
  희귀: [2, 3],
  영웅: [3, 4],
  전설: [4, 5],
  신화: [5, 6],
  태초: [7, 7],
};

export const rarityAffixScale: Record<ItemRarity, number> = {
  Common: 0.75,
  Uncommon: 1,
  Rare: 1.25,
  Legendary: 1.55,
  Immortal: 1.9,
  Arcana: 2.35,
  Beyond: 2.9,
  Celestial: 3.6,
  Divine: 4.5,
  Cosmic: 5.6,
  일반: 0.75,
  고급: 1,
  마법: 1.25,
  희귀: 1.55,
  영웅: 1.9,
  전설: 2.35,
  신화: 3.6,
  태초: 5.6,
};

export const affixPool: AffixDef[] = [
  { id: "power", name: "맹공", stat: "power", minRarity: "Common", slots: ["weapon"], base: 1, perPower: 0.22 },
  { id: "maxHp", name: "생명", stat: "maxHp", minRarity: "Common", slots: ["armor"], base: 3, perPower: 1.25 },
  { id: "defense", name: "수호", stat: "defense", minRarity: "Uncommon", slots: ["armor"], base: 1, perPower: 0.2 },
  { id: "attackSpeed", name: "신속", stat: "attackSpeed", minRarity: "Rare", base: 0.02, perPower: 0.004, cap: 0.45, percent: true },
  { id: "critChance", name: "치명", stat: "critChance", minRarity: "Legendary", base: 0.02, perPower: 0.003, cap: 0.4, percent: true },
  { id: "magicFind", name: "행운", stat: "magicFind", minRarity: "Legendary", slots: ["accessory"], base: 0.03, perPower: 0.003, cap: 0.35, percent: true },
  { id: "force", name: "완력", stat: "power", minRarity: "Immortal", base: 2, perPower: 0.18 },
  { id: "guard", name: "철벽", stat: "defense", minRarity: "Arcana", base: 2, perPower: 0.22 },
  { id: "critDamage", name: "파괴", stat: "critDamage", minRarity: "Rare", base: 0.1, perPower: 0.01, cap: 1.5, percent: true },
  { id: "lifeSteal", name: "흡혈", stat: "lifeSteal", minRarity: "Legendary", slots: ["weapon"], base: 0.02, perPower: 0.002, cap: 0.25, percent: true },
  { id: "penetration", name: "관통", stat: "penetration", minRarity: "Rare", slots: ["weapon"], base: 0.03, perPower: 0.004, cap: 0.6, percent: true },
  { id: "elementalDamage", name: "원소", stat: "elementalDamage", minRarity: "Rare", base: 0.04, perPower: 0.006, cap: 0.8, percent: true },
  { id: "cooldownReduction", name: "재빠름", stat: "cooldownReduction", minRarity: "Legendary", base: 0.02, perPower: 0.003, cap: 0.4, percent: true },
  { id: "moveSpeed", name: "질주", stat: "moveSpeed", minRarity: "Uncommon", base: 0.03, perPower: 0.003, cap: 0.45, percent: true },
  { id: "thorns", name: "가시", stat: "thorns", minRarity: "Rare", slots: ["armor"], base: 0.05, perPower: 0.006, cap: 0.7, percent: true },
  { id: "vitality", name: "활력", stat: "maxHp", minRarity: "Immortal", base: 6, perPower: 1.4 },
  { id: "swift", name: "쾌속", stat: "attackSpeed", minRarity: "Arcana", base: 0.05, perPower: 0.005, cap: 0.55, percent: true },
  { id: "fortune", name: "대운", stat: "magicFind", minRarity: "Immortal", base: 0.05, perPower: 0.004, cap: 0.5, percent: true },
];
