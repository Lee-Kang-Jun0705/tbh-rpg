export type EliteAffixId = "frenzy" | "stonehide" | "venom" | "treasure";

export type EliteAffix = {
  id: EliteAffixId;
  title: string;
  minLevel: number;
  hpMul: number;
  powerMul: number;
  speedMul: number;
  cooldownMul: number;
  rewardMul: number;
  defenseBonus: number;
  dropFindBonus: number;
  rarityBonus: number;
  dotMs?: number;
  dotScale?: number;
};

export const eliteAffixes: EliteAffix[] = [
  draft("frenzy", "광분", 12, 1.12, 1.22, 1.22, 0.72, 1.45, 0, 0.04, 0.02),
  draft("stonehide", "석갑", 16, 1.55, 1.05, 0.82, 1.12, 1.65, 5, 0.06, 0.03),
  draft("venom", "맹독 정예", 20, 1.2, 1.12, 1.04, 0.95, 1.7, 1, 0.06, 0.04, 2600, 0.28),
  draft("treasure", "보물", 24, 1.28, 1.08, 0.96, 1, 2, 2, 0.16, 0.08),
];

const byId = new Map(eliteAffixes.map((affix) => [affix.id, affix]));

export function eliteAffixById(id?: EliteAffixId): EliteAffix | undefined {
  return id ? byId.get(id) : undefined;
}

export function eligibleEliteAffixes(level: number): EliteAffix[] {
  return eliteAffixes.filter((affix) => affix.minLevel <= level);
}

function draft(
  id: EliteAffixId,
  title: string,
  minLevel: number,
  hpMul: number,
  powerMul: number,
  speedMul: number,
  cooldownMul: number,
  rewardMul: number,
  defenseBonus: number,
  dropFindBonus: number,
  rarityBonus: number,
  dotMs?: number,
  dotScale?: number,
): EliteAffix {
  return { id, title, minLevel, hpMul, powerMul, speedMul, cooldownMul, rewardMul, defenseBonus, dropFindBonus, rarityBonus, dotMs, dotScale };
}
