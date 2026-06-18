import { itemTypes, rarities } from "./items";
import { nextInt, type Rng } from "../sim/rng";
import type { EquipmentSlot, ItemRarity, ItemType } from "../sim/types";

export type ItemTemplate = {
  id: string;
  name: string;
  slot: EquipmentSlot;
  type: ItemType;
  rarity: ItemRarity;
};

const themes = [
  { id: "iron", name: "철제" },
  { id: "ember", name: "불씨" },
  { id: "frost", name: "서리" },
  { id: "storm", name: "폭풍" },
  { id: "shadow", name: "그림자" },
  { id: "star", name: "별빛" },
];

export const itemCatalog: ItemTemplate[] = itemTypes.flatMap((type) =>
  rarities.flatMap((rarity) => themes.map((theme) => makeTemplate(type.id, type.name, type.slot, rarity, theme))),
);

export function pickItemTemplate(rng: Rng, slot: EquipmentSlot, rarity: ItemRarity, allowedTypes?: readonly ItemType[]): ItemTemplate {
  const slotPool = itemCatalog.filter((item) => item.slot === slot && item.rarity === rarity);
  const pool = allowedTypes?.length ? slotPool.filter((item) => allowedTypes.includes(item.type)) : slotPool;
  const choices = pool.length ? pool : slotPool;
  return choices[nextInt(rng, choices.length)];
}

function makeTemplate(type: ItemType, typeName: string, slot: EquipmentSlot, rarity: ItemRarity, theme: (typeof themes)[number]): ItemTemplate {
  return { id: `${rarity}-${theme.id}-${type}`, name: `${theme.name} ${typeName}`, slot, type, rarity };
}
