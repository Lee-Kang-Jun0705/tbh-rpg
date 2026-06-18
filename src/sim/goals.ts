import { bossLootTarget } from "../data/bosses";
import { classMeta } from "../data/classes";
import { rarities, rarityRank } from "../data/items";
import { itemTypeMeta } from "../data/items";
import { regionFor, regionRoute } from "../data/regions";
import { classBuildPlan } from "./classBuilds";
import { ACT_COUNT, DIFFICULTY_COUNT, KILLS_PER_STAGE, STAGES_PER_ACT } from "./progression";
import { bossPityProgress } from "./rewards";
import type { ItemRarity, SimState } from "./types";

export type GoalSummary = {
  id: string;
  title: string;
  detail: string;
  progress: number;
  total: number;
};
export type BossFarmPlan = {
  loot: ReturnType<typeof bossLootTarget>;
  buildHint: string;
  pityText: string;
  detail: string;
};

const TOTAL_BOSSES = ACT_COUNT * STAGES_PER_ACT * DIFFICULTY_COUNT;

export function visibleGoals(state: SimState): GoalSummary[] {
  const next = nextBossGoal(state);
  const ladder = bossLadderGoal(state);
  const gear = gearTierGoal(state);
  if (shouldSurfaceLongProgress(state)) return [next, gear, longProgressGoal(state)];
  return [next, ladder, gear];
}

function nextBossGoal(state: SimState): GoalSummary {
  const kills = Math.min(KILLS_PER_STAGE, state.progress.stageKills);
  const label = regionRoute(state.progress);
  const region = regionFor(state.progress).name;
  const plan = bossFarmPlan(state);
  const route = kills >= KILLS_PER_STAGE ? `${label} BOSS` : `${label} ${kills}/${KILLS_PER_STAGE}`;
  const detail = `${region} · ${route} · 드랍 ${plan.loot.label} · ${plan.detail}`;
  return { id: "next-boss", title: "다음 보스", detail, progress: kills, total: KILLS_PER_STAGE };
}

export function bossFarmPlan(state: SimState, progress = state.progress): BossFarmPlan {
  const loot = bossLootTarget(progress);
  const buildHint = bossBuildHint(state, loot);
  const pityText = bossPityText(state);
  const detail = `파밍 목표 ${loot.label} · 추천 ${buildHint} · ${pityText}`;
  return { loot, buildHint, pityText, detail };
}

function bossBuildHint(state: SimState, loot: ReturnType<typeof bossLootTarget>): string {
  const hero = state.heroes.find((item) => classBuildPlan(item.cls)[loot.slot].some((type) => loot.types.includes(type)));
  const cls = hero ? classMeta[hero.cls].name : "파티";
  const type = loot.types[0] ? itemTypeMeta(loot.types[0]).name : loot.slot;
  return `${cls} ${type}`;
}

function bossLadderGoal(state: SimState): GoalSummary {
  const progress = Math.min(TOTAL_BOSSES, state.progress.bossKills);
  return { id: "boss-ladder", title: "보스 진행", detail: `${progress}/${TOTAL_BOSSES}`, progress, total: TOTAL_BOSSES };
}

function gearTierGoal(state: SimState): GoalSummary {
  const best = bestRarityRank(state.achievements.obtainedRarities);
  const target = rarities[Math.min(best + 1, rarities.length - 1)];
  const pity = bossPityProgress(state.rewards.bossPity);
  const suffix = state.rewards.bossPity > 0 ? ` · 보스 보정 ${pity.progress}/${pity.total}` : "";
  return { id: "gear-tier", title: "다음 장비", detail: `${target} 획득${suffix}`, progress: best + 1, total: rarities.length };
}

function bossPityText(state: SimState): string {
  const pity = bossPityProgress(state.rewards.bossPity);
  return `보스 보정 ${pity.progress}/${pity.total}`;
}

function shouldSurfaceLongProgress(state: SimState): boolean {
  return state.rewards.bossPity >= 3;
}

function longProgressGoal(state: SimState): GoalSummary {
  return state.cube.level < 50 ? cubeGoal(state) : achievementGoal(state);
}

function achievementGoal(state: SimState): GoalSummary {
  const progress = state.achievements.unlocked.length;
  return { id: "achievements", title: "업적", detail: `${progress}/56`, progress, total: 56 };
}

function cubeGoal(state: SimState): GoalSummary {
  const progress = Math.min(50, state.cube.level);
  return { id: "cube-level", title: "Cube Lv50", detail: `${progress}/50`, progress, total: 50 };
}

function bestRarityRank(raritiesFound: ItemRarity[]): number {
  return raritiesFound.reduce((best, rarity) => Math.max(best, rarityRank(rarity)), -1);
}
