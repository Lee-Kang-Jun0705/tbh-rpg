export type HeroClass =
  | "warrior"
  | "archer"
  | "mage"
  | "priest"
  | "rogue"
  | "knight"
  | "ranger"
  | "sorcerer"
  | "paladin"
  | "druid";

export type ClassStats = {
  hpMul: number;
  powerMul: number;
  defenseMul: number;
  range: number;
  cooldownMs: number;
};

export type ClassMeta = {
  id: HeroClass;
  name: string;
  role: string;
  source: "base" | "free" | "dlc";
  storeName?: string;
};

export const classStats: Record<HeroClass, ClassStats> = {
  warrior: { hpMul: 1.35, powerMul: 1, defenseMul: 1.6, range: 13, cooldownMs: 850 },
  archer: { hpMul: 1, powerMul: 1.1, defenseMul: 1, range: 48, cooldownMs: 950 },
  mage: { hpMul: 0.78, powerMul: 1.25, defenseMul: 0.7, range: 58, cooldownMs: 1200 },
  priest: { hpMul: 1.05, powerMul: 0.85, defenseMul: 1.1, range: 44, cooldownMs: 1050 },
  rogue: { hpMul: 1.08, powerMul: 1.4, defenseMul: 1.12, range: 22, cooldownMs: 660 },
  knight: { hpMul: 1.5, powerMul: 0.92, defenseMul: 1.9, range: 14, cooldownMs: 900 },
  ranger: { hpMul: 0.95, powerMul: 1.05, defenseMul: 0.9, range: 54, cooldownMs: 760 },
  sorcerer: { hpMul: 0.72, powerMul: 1.42, defenseMul: 0.62, range: 64, cooldownMs: 1350 },
  paladin: { hpMul: 1.28, powerMul: 0.95, defenseMul: 1.45, range: 18, cooldownMs: 980 },
  druid: { hpMul: 1.02, powerMul: 1.02, defenseMul: 1.05, range: 46, cooldownMs: 1080 },
};

export const classMeta: Record<HeroClass, ClassMeta> = {
  warrior: { id: "warrior", name: "전사", role: "근접 탱커", source: "base" },
  archer: { id: "archer", name: "헌터", role: "덫/원거리 추적", source: "dlc", storeName: "Hunter (Class)" },
  mage: { id: "mage", name: "마법사", role: "광역 포격", source: "base" },
  priest: { id: "priest", name: "사제", role: "힐러/버퍼", source: "free", storeName: "Priest (Class)" },
  rogue: { id: "rogue", name: "슬레이어", role: "처형/근접 암살", source: "dlc", storeName: "Slayer (Class)" },
  knight: { id: "knight", name: "기사", role: "방패 전열", source: "base" },
  ranger: { id: "ranger", name: "레인저", role: "기동 원거리", source: "base" },
  sorcerer: { id: "sorcerer", name: "소서러", role: "원소 폭격", source: "base" },
  paladin: { id: "paladin", name: "성기사", role: "보호/성역", source: "free" },
  druid: { id: "druid", name: "드루이드", role: "자연 회복/속박", source: "free" },
};

export const heroClasses: HeroClass[] = ["warrior", "archer", "mage", "priest", "rogue", "knight", "ranger", "sorcerer", "paladin", "druid"];

export const defaultParty: HeroClass[] = ["mage", "warrior", "archer"];
