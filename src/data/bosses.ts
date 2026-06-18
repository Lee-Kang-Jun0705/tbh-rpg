import { monsterKinds, type MonsterId } from "./monsters";
import type { EquipmentSlot, ItemType, ProgressState } from "../sim/types";

export type BossPattern = {
  id: string;
  name: string;
  hpMul: number;
  powerMul: number;
  defense: number;
  range: number;
  cooldownMul: number;
  moveMul: number;
};

export type BossDef = BossPattern & {
  pattern: string;
  title: string;
  monster: MonsterId;
  loot: BossLootTarget;
};

export type BossLootTarget = {
  slot: EquipmentSlot;
  types: readonly ItemType[];
  label: string;
};

const patterns: BossPattern[] = [
  { id: "crusher", name: "파쇄자", hpMul: 3.4, powerMul: 1.55, defense: 2, range: 16, cooldownMul: 1.05, moveMul: 0.95 },
  { id: "duelist", name: "결투자", hpMul: 2.8, powerMul: 1.75, defense: 1, range: 18, cooldownMul: 0.78, moveMul: 1.08 },
  { id: "bulwark", name: "철벽", hpMul: 4.1, powerMul: 1.35, defense: 8, range: 14, cooldownMul: 1.2, moveMul: 0.72 },
  { id: "sniper", name: "저격수", hpMul: 2.6, powerMul: 1.62, defense: 0, range: 28, cooldownMul: 1.15, moveMul: 0.9 },
  { id: "rusher", name: "돌격대장", hpMul: 3.0, powerMul: 1.48, defense: 2, range: 15, cooldownMul: 0.86, moveMul: 1.38 },
  { id: "hexer", name: "주술사", hpMul: 3.2, powerMul: 1.42, defense: 4, range: 24, cooldownMul: 0.95, moveMul: 1.0 },
  { id: "reaver", name: "약탈자", hpMul: 3.6, powerMul: 1.85, defense: 3, range: 17, cooldownMul: 1.0, moveMul: 0.98 },
  { id: "warden", name: "문지기", hpMul: 4.4, powerMul: 1.5, defense: 10, range: 20, cooldownMul: 1.28, moveMul: 0.78 },
  { id: "summoner", name: "소환사", hpMul: 3.3, powerMul: 1.34, defense: 5, range: 25, cooldownMul: 1.08, moveMul: 0.92 },
  { id: "bombardier", name: "폭격수", hpMul: 2.9, powerMul: 1.7, defense: 1, range: 30, cooldownMul: 1.18, moveMul: 0.84 },
  { id: "frostbinder", name: "서리결속자", hpMul: 3.7, powerMul: 1.44, defense: 6, range: 23, cooldownMul: 1.02, moveMul: 0.88 },
  { id: "executioner", name: "처형자", hpMul: 3.1, powerMul: 1.95, defense: 2, range: 16, cooldownMul: 0.9, moveMul: 1.12 },
];
const BOSS_HP_TUNING = 1.6;

const actTitles = [
  ["새벽", "묘지", "수풀", "화산", "설원", "사막", "서고", "해안", "수정", "성채"],
  ["폐허", "지하", "덩굴", "용광", "빙벽", "모래", "마도", "폭풍", "동굴", "첨탑"],
  ["왕좌", "심연", "야수", "잿불", "서리", "태양", "금서", "해일", "결정", "최후"],
];

const patternLoot: Record<string, BossLootTarget> = {
  crusher: target("weapon", ["sword", "axe"], "파쇄 무기"),
  duelist: target("weapon", ["sword", "dagger"], "결투 무기"),
  bulwark: target("armor", ["helmet", "body"], "철벽 방어구"),
  sniper: target("weapon", ["bow"], "저격 활"),
  rusher: target("armor", ["boots", "gloves"], "돌격 방어구"),
  hexer: target("accessory", ["ring", "amulet"], "주술 장신구"),
  reaver: target("weapon", ["axe", "dagger"], "약탈 무기"),
  warden: target("accessory", ["ring", "amulet"], "수호 장신구"),
  summoner: target("accessory", ["amulet", "ring"], "소환 장신구"),
  bombardier: target("weapon", ["staff", "axe"], "폭격 무기"),
  frostbinder: target("armor", ["body", "boots"], "결속 방어구"),
  executioner: target("weapon", ["dagger", "sword"], "처형 무기"),
};

const actBossAccessoryStages = new Set(["2-2-10", "3-1-10", "3-3-10", "4-1-10", "4-2-10", "4-3-10"]);

export function bossForProgress(progress: ProgressState): BossDef {
  const difficulty = clamp(progress.difficulty, 1, 4);
  const act = clamp(progress.act, 1, 3);
  const stage = clamp(progress.stage, 1, 10);
  const pattern = patternFor(difficulty, act, stage);
  const monster = monsterFor(difficulty, act, stage);
  return {
    ...scalePattern(pattern, difficulty, act),
    id: `tier${difficulty}-act${act}-stage${stage}-${pattern.id}`,
    pattern: pattern.id,
    title: titleFor(difficulty, act, stage, pattern),
    monster,
    loot: bossLootTarget({ ...progress, difficulty, act, stage }),
  };
}

export function bossLootTarget(progress: ProgressState): BossLootTarget {
  const difficulty = clamp(progress.difficulty, 1, 4);
  const act = clamp(progress.act, 1, 3);
  const stage = clamp(progress.stage, 1, 10);
  if (stage === 10 && actBossAccessoryStages.has(`${difficulty}-${act}-${stage}`)) {
    return patternLoot.warden;
  }
  return patternLoot[patternFor(difficulty, act, stage).id] ?? patternLoot.crusher;
}

function patternFor(difficulty: number, act: number, stage: number): BossPattern {
  const index = (difficulty - 1) * 3 + (act - 1) * 10 + stage - 1;
  return patterns[index % patterns.length];
}

function monsterFor(difficulty: number, act: number, stage: number): MonsterId {
  const index = (difficulty - 1) * 11 + (act - 1) * 7 + stage * 3;
  return monsterKinds[index % monsterKinds.length].id;
}

function scalePattern(pattern: BossPattern, difficulty: number, act: number): BossPattern {
  const tier = 1 + (difficulty - 1) * 0.22 + (act - 1) * 0.08;
  return {
    ...pattern,
    hpMul: Number((pattern.hpMul * tier * BOSS_HP_TUNING).toFixed(3)),
    powerMul: Number((pattern.powerMul * tier).toFixed(3)),
    defense: pattern.defense + (difficulty - 1) * 3 + act,
  };
}

function titleFor(difficulty: number, act: number, stage: number, pattern: BossPattern): string {
  const stageName = actTitles[act - 1][stage - 1];
  return `T${difficulty} A${act}-${stage} ${stageName} ${pattern.name}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function target(slot: EquipmentSlot, types: readonly ItemType[], label: string): BossLootTarget {
  return { slot, types, label };
}
