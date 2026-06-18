import type { ItemSetId, ItemStats } from "../sim/types";

export type ItemSetMeta = {
  id: ItemSetId;
  name: string;
  twoPiece: ItemStats;
  threePiece: ItemStats;
};

export const itemSets: ItemSetMeta[] = [
  { id: "vanguard", name: "선봉", twoPiece: { defense: 6 }, threePiece: { maxHp: 32 } },
  { id: "storm", name: "폭풍", twoPiece: { attackSpeed: 0.1 }, threePiece: { critChance: 0.08 } },
  { id: "oracle", name: "예언", twoPiece: { magicFind: 0.08 }, threePiece: { cooldownReduction: 0.08 } },
];

export function itemSetMeta(id: ItemSetId): ItemSetMeta {
  return itemSets.find((set) => set.id === id) ?? itemSets[0];
}
