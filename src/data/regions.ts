import type { ProgressState } from "../sim/types";

export const regionDefs = [
  { id: "dawn-ruins", file: "01-dawn-ruins", name: "새벽 폐허" },
  { id: "moonlit-crypt", file: "02-moonlit-crypt", name: "달빛 지하묘지" },
  { id: "emerald-forest", file: "03-emerald-forest", name: "에메랄드 수풀" },
  { id: "volcanic-forge", file: "04-volcanic-forge", name: "화산 용광로" },
  { id: "frozen-pass", file: "05-frozen-pass", name: "설원 고개" },
  { id: "desert-bazaar", file: "06-desert-bazaar", name: "사막 시장" },
  { id: "arcane-library", file: "07-arcane-library", name: "마도 서고" },
  { id: "storm-coast", file: "08-storm-coast", name: "폭풍 해안" },
  { id: "crystal-cavern", file: "09-crystal-cavern", name: "수정 동굴" },
  { id: "ivory-citadel", file: "10-ivory-citadel", name: "상아 성채" },
] as const;

export type RegionId = (typeof regionDefs)[number]["id"];
export type RegionInfo = (typeof regionDefs)[number];

const ACTS = 3;
const STAGES = 10;
const TIERS = 4;

export function regionIndex(progress: ProgressState): number {
  const act = Math.max(1, progress.act);
  const stage = Math.max(1, progress.stage);
  const tier = Math.max(1, progress.difficulty);
  return ((tier - 1) * ACTS * STAGES + (act - 1) * STAGES + stage - 1) % regionDefs.length;
}

export function regionFor(progress: ProgressState): RegionInfo {
  return regionDefs[regionIndex(progress)];
}

export function nextRegionFor(progress: ProgressState): RegionInfo {
  return regionFor(nextRegionProgress(progress));
}

export function regionRoute(progress: ProgressState): string {
  return `T${progress.difficulty} A${progress.act}-${progress.stage}`;
}

function nextRegionProgress(progress: ProgressState): ProgressState {
  const stage = progress.stage < STAGES ? progress.stage + 1 : 1;
  const act = progress.stage < STAGES ? progress.act : nextAct(progress);
  const difficulty = progress.stage < STAGES || progress.act < ACTS ? progress.difficulty : nextTier(progress);
  return { ...progress, stage, act, difficulty };
}

function nextAct(progress: ProgressState): number {
  return progress.act < ACTS ? progress.act + 1 : 1;
}

function nextTier(progress: ProgressState): number {
  return progress.difficulty < TIERS ? progress.difficulty + 1 : 1;
}
