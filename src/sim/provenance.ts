import { bossForProgress, bossLootTarget } from "../data/bosses";
import { regionFor, regionRoute } from "../data/regions";
import type { Entity, Item, ItemProvenance, ProgressState } from "./types";

export function withItemProvenance(item: Item, provenance: ItemProvenance): Item {
  return { ...item, provenance };
}

export function chestProvenance(progress: ProgressState, chestKind: NonNullable<ItemProvenance["chestKind"]>): ItemProvenance {
  const boss = chestKind === "normal" ? undefined : bossForProgress(progress);
  const loot = chestKind === "normal" ? undefined : bossLootTarget(progress);
  return {
    source: "chest",
    chestKind,
    route: regionRoute(progress),
    region: regionFor(progress).name,
    bossId: boss?.id,
    bossTitle: boss?.title,
    bossLootLabel: loot?.label,
  };
}

export function dropProvenance(progress: ProgressState, enemy: Entity): ItemProvenance {
  const boss = enemy.boss ? bossForProgress(progress) : undefined;
  return {
    source: "drop",
    route: regionRoute(progress),
    region: regionFor(progress).name,
    bossId: enemy.bossId ?? boss?.id,
    bossTitle: enemy.bossTitle ?? boss?.title,
    bossLootLabel: enemy.bossLootLabel,
    monster: enemy.monster,
  };
}

export function marketProvenance(progress: ProgressState): ItemProvenance {
  return {
    source: "market",
    route: regionRoute(progress),
    region: regionFor(progress).name,
  };
}

export function itemOriginText(item?: Pick<Item, "provenance">): string {
  const provenance = item?.provenance;
  if (!provenance) return "";
  const source = originSource(provenance);
  return ["출처", source, provenance.region, provenance.route, originTarget(provenance)].filter(Boolean).join(" · ");
}

function originSource(provenance: ItemProvenance): string {
  if (provenance.source === "drop") return "몬스터";
  if (provenance.source === "market") return "거래소";
  if (provenance.source === "cube") return "큐브";
  return provenance.chestKind === "normal" ? "일반 상자" : "보스 상자";
}

function originTarget(provenance: ItemProvenance): string {
  return provenance.bossTitle ?? provenance.bossLootLabel ?? provenance.monster ?? "";
}
