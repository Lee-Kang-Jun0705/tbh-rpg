import type { HeroClass } from "../data/classes";
import type { ItemStats } from "./types";

export type PartySynergy = {
  id: string;
  name: string;
  stats: ItemStats;
};

const synergyDefs: PartySynergyRule[] = [
  { id: "arcane-hunt", name: "비전 사냥", needs: ["mage", "archer"], stats: { power: 4 } },
  { id: "guardian-vow", name: "수호 맹세", needs: ["warrior", "priest"], stats: { maxHp: 16, defense: 2 } },
  { id: "marked-execution", name: "표식 처형", needs: ["archer", "rogue"], stats: { power: 3 } },
  { id: "shield-wall", name: "방패벽", needs: ["knight", "paladin"], stats: { maxHp: 22, defense: 4 } },
  { id: "wild-volley", name: "야생 일제사격", needs: ["ranger", "druid"], stats: { attackSpeed: 0.08, magicFind: 0.04 } },
  { id: "elemental-circle", name: "원소 결계", needs: ["mage", "sorcerer", "druid"], stats: { elementalDamage: 0.12, power: 4 } },
  { id: "holy-front", name: "성역 전열", needs: ["warrior", "knight", "paladin"], stats: { defense: 5, thorns: 0.08 } },
  { id: "full-party", name: "5직업 원정대", needs: ["warrior", "archer", "mage", "priest", "rogue"], stats: { maxHp: 24, power: 5, defense: 2 } },
];

type PartySynergyRule = PartySynergy & {
  needs: HeroClass[];
};

export function activePartySynergies(classes: readonly HeroClass[]): PartySynergy[] {
  const set = new Set(classes);
  return synergyDefs.filter((rule) => rule.needs.every((cls) => set.has(cls)));
}

export function partySynergyStats(classes: readonly HeroClass[]): ItemStats {
  return activePartySynergies(classes).reduce<ItemStats>((stats, synergy) => addStats(stats, synergy.stats), {});
}

function addStats(base: ItemStats, extra: ItemStats): ItemStats {
  const next = { ...base };
  for (const [key, value] of Object.entries(extra)) next[key as keyof ItemStats] = (next[key as keyof ItemStats] ?? 0) + value;
  return next;
}
