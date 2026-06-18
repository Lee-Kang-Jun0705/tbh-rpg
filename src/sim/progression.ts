import type { Entity, PlayerEntity, ProgressState } from "./types";

export const ACT_COUNT = 3;
export const STAGES_PER_ACT = 10;
export const DIFFICULTY_COUNT = 4;
export const KILLS_PER_STAGE = 10;

export type EnemyStats = {
  maxHp: number;
  power: number;
  defense: number;
  exp: number;
  gold: number;
};

export type EnemyPowerStage = {
  stage: number;
  minLevel: number;
  hpMul: number;
  powerMul: number;
  defenseMul: number;
  rewardMul: number;
};

export function expForLevel(lv: number): number {
  const level = Math.max(1, Math.floor(lv));
  return level * level * 45 + level * 55;
}

export function enemyPowerStage(lv: number): EnemyPowerStage {
  const level = Math.max(1, Math.floor(lv));
  const stage = Math.floor((level - 1) / 10) + 1;
  const step = stage - 1;
  const late = Math.max(0, step - 2);
  return {
    stage,
    minLevel: step * 10 + 1,
    hpMul: scale2(1.08 + step * 0.44 + late * 0.12),
    powerMul: scale2(1.08 + step * 0.31 + late * 0.09),
    defenseMul: scale2(1.05 + step * 0.23 + Math.max(0, step - 3) * 0.06),
    rewardMul: scale2(0.72 + step * 0.065),
  };
}

export function enemyStatAt(lv: number): EnemyStats {
  const level = Math.max(1, Math.floor(lv));
  const tier = enemyPowerStage(level);
  return {
    maxHp: Math.round((22 + level * 8) * tier.hpMul),
    power: Math.round((4 + level * 2.6) * tier.powerMul),
    defense: Math.round((1 + Math.floor(level / 2)) * tier.defenseMul),
    exp: Math.max(1, Math.floor((4 + level * 2) * tier.rewardMul)),
    gold: Math.max(1, Math.floor((1 + level * 0.5) * tier.rewardMul)),
  };
}

export function initialProgress(): ProgressState {
  return { act: 1, stage: 1, difficulty: 1, stageKills: 0, bossKills: 0, stageStartedTick: 0 };
}

export function normalizeProgress(progress?: Partial<ProgressState>): ProgressState {
  return {
    act: clampInt(progress?.act, 1, ACT_COUNT),
    stage: clampInt(progress?.stage, 1, STAGES_PER_ACT),
    difficulty: clampInt(progress?.difficulty, 1, DIFFICULTY_COUNT),
    stageKills: clampInt(progress?.stageKills, 0, KILLS_PER_STAGE),
    bossKills: Math.max(0, Math.floor(progress?.bossKills ?? 0)),
    stageStartedTick: Math.max(0, Math.floor(progress?.stageStartedTick ?? 0)),
  };
}

export function isBossDue(progress: ProgressState): boolean {
  return progress.stageKills >= KILLS_PER_STAGE;
}

export function progressLevel(progress: ProgressState, playerLevel: number): number {
  const stageLevel = progress.stage + (progress.act - 1) * 10 + (progress.difficulty - 1) * 30;
  return Math.max(1, Math.floor(Math.max(playerLevel, stageLevel)));
}

export function progressAfterDeaths(
  progress: ProgressState,
  dead: Entity[],
  tick = progress.stageStartedTick,
): ProgressState {
  const bosses = dead.filter((enemy) => enemy.boss).length;
  let next = progress;
  for (let i = 0; i < bosses; i += 1) next = advanceStage(next, tick);
  const kills = dead.filter((enemy) => enemy.kind === "enemy" && !enemy.boss).length;
  return kills > 0 ? { ...next, stageKills: Math.min(KILLS_PER_STAGE, next.stageKills + kills) } : next;
}

export function gainExp(player: PlayerEntity, amount: number): PlayerEntity {
  let next = { ...player, exp: player.exp + Math.max(0, Math.floor(amount)) };
  let required = expForLevel(next.level);
  while (next.exp >= required) {
    next = levelUp(next, required);
    required = expForLevel(next.level);
  }
  return next;
}

function advanceStage(progress: ProgressState, tick: number): ProgressState {
  const cleared = { ...progress, stageKills: 0, bossKills: progress.bossKills + 1, stageStartedTick: tick };
  if (progress.stage < STAGES_PER_ACT) return { ...cleared, stage: progress.stage + 1 };
  if (progress.act < ACT_COUNT) return { ...cleared, act: progress.act + 1, stage: 1 };
  if (progress.difficulty < DIFFICULTY_COUNT) return { ...cleared, difficulty: progress.difficulty + 1, act: 1, stage: 1 };
  return cleared;
}

function clampInt(value: number | undefined, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.floor(value ?? min)));
}

function scale2(value: number): number {
  return Number(value.toFixed(2));
}

function levelUp(player: PlayerEntity, required: number): PlayerEntity {
  const nextLevel = player.level + 1;
  const maxHp = player.maxHp + 8;
  return {
    ...player,
    level: nextLevel,
    exp: player.exp - required,
    maxHp,
    hp: maxHp,
    power: player.power + 2,
    defense: player.defense + (nextLevel % 2 === 0 ? 1 : 0),
  };
}
