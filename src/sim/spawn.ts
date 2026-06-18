import { bossForProgress } from "../data/bosses";
import { eligibleEliteAffixes, type EliteAffix } from "../data/eliteAffixes";
import { nextInt, type Rng } from "./rng";
import { enemyStatAt, initialProgress, progressLevel } from "./progression";
import { monsterById, monsterKinds, type MonsterKind } from "../data/monsters";
import type { Entity, ProgressState, SimState } from "./types";

type PackRole = {
  levelOffset: number;
  distance: number;
  y: number;
  hpMul: number;
  powerMul: number;
  defenseBonus: number;
  range: number;
};

export function spawnEnemy(state: SimState, rng: Rng): Entity {
  return spawnEnemyRole(state, rng, state.nextEnemyId, randomRole(state, rng));
}

export function spawnEnemyPack(state: SimState, rng: Rng, count: number, roleOffset = 0, packId = state.nextEnemyId): Entity[] {
  const slots = Array.from({ length: Math.max(0, count) }, (_, index) => roleOffset + index);
  return spawnEnemyPackSlots(state, rng, slots, packId);
}

export function spawnEnemyPackSlots(state: SimState, rng: Rng, slots: number[], packId = state.nextEnemyId): Entity[] {
  return slots.map((slot, index) => spawnEnemyRole(state, rng, state.nextEnemyId + index, roleForSlot(state, slot), packId, slot));
}

function spawnEnemyRole(state: SimState, rng: Rng, id: number, role: PackRole, packId?: number, packRoleIndex?: number): Entity {
  const level = Math.max(1, progressLevel(state.progress ?? initialProgress(), state.player.level) + role.levelOffset);
  const stats = enemyStatAt(level);
  const yOffset = role.y + nextInt(rng, 5) - 2;
  const distance = role.distance + nextInt(rng, 7) - 3;
  const kind = pickMonster(level, rng);
  const enemy = {
    id: `enemy-${id}`,
    kind: "enemy",
    cls: "warrior",
    monster: kind.id,
    packId,
    packRoleIndex,
    level,
    hp: Math.max(1, Math.round(stats.maxHp * kind.hpMul * role.hpMul)),
    maxHp: Math.max(1, Math.round(stats.maxHp * kind.hpMul * role.hpMul)),
    power: Math.max(1, Math.round(stats.power * kind.powerMul * role.powerMul)),
    defense: Math.max(0, stats.defense + role.defenseBonus),
    range: role.range,
    pos: { x: state.player.pos.x + distance, y: state.player.pos.y + yOffset },
    facing: -1,
    cooldown: 0,
    motion: "walk",
  } satisfies Entity;
  const elite = pickEliteAffix(level, rng);
  return elite ? applyEliteAffix(enemy, elite) : enemy;
}

export function applyEliteAffix(enemy: Entity, affix: EliteAffix): Entity {
  const maxHp = Math.max(1, Math.round(enemy.maxHp * affix.hpMul));
  return {
    ...enemy,
    eliteAffix: affix.id,
    eliteTitle: affix.title,
    eliteRewardMul: affix.rewardMul,
    hp: maxHp,
    maxHp,
    power: Math.max(1, Math.round(enemy.power * affix.powerMul)),
    defense: enemy.defense + affix.defenseBonus,
  };
}

export function spawnBoss(state: SimState): Entity {
  const progress = state.progress ?? initialProgress();
  const level = progressLevel(progress, state.player.level);
  const stats = enemyStatAt(level);
  const boss = bossForProgress(progress);
  const kind = monsterById(boss.monster);
  return {
    id: `boss-${state.nextEnemyId}`,
    kind: "enemy",
    cls: "warrior",
    monster: kind.id,
    boss: true,
    bossId: boss.id,
    bossTitle: boss.title,
    bossPattern: boss.pattern,
    bossLootSlot: boss.loot.slot,
    bossLootTypes: boss.loot.types,
    bossLootLabel: boss.loot.label,
    bossCooldownMul: boss.cooldownMul,
    bossMoveMul: boss.moveMul,
    level,
    hp: Math.max(1, Math.round(stats.maxHp * kind.hpMul * boss.hpMul)),
    maxHp: Math.max(1, Math.round(stats.maxHp * kind.hpMul * boss.hpMul)),
    power: Math.max(1, Math.round(stats.power * kind.powerMul * boss.powerMul)),
    defense: stats.defense + boss.defense + progress.stage,
    range: boss.range,
    pos: { x: state.player.pos.x + 118, y: state.player.pos.y },
    facing: -1,
    cooldown: 0,
    motion: "walk",
  };
}

export function withBossMetadata(enemy: Entity, progress: ProgressState): Entity {
  if (!enemy.boss) return enemy;
  const boss = bossForProgress(progress);
  return {
    ...enemy,
    bossId: enemy.bossId ?? boss.id,
    bossTitle: enemy.bossTitle ?? boss.title,
    bossPattern: enemy.bossPattern ?? boss.pattern,
    bossLootSlot: enemy.bossLootSlot ?? boss.loot.slot,
    bossLootTypes: enemy.bossLootTypes ?? boss.loot.types,
    bossLootLabel: enemy.bossLootLabel ?? boss.loot.label,
    bossCooldownMul: enemy.bossCooldownMul ?? boss.cooldownMul,
    bossMoveMul: enemy.bossMoveMul ?? boss.moveMul,
    range: enemy.range ?? boss.range,
  };
}

function randomRole(state: SimState, rng: Rng): PackRole {
  return { ...packRoles(state.progress ?? initialProgress())[0], levelOffset: nextInt(rng, 3) - 1, y: nextInt(rng, 21) - 10, distance: 74 + nextInt(rng, 33) };
}

function roleForSlot(state: SimState, slot: number): PackRole {
  const roles = packRoles(state.progress ?? initialProgress());
  return roles[normalizeSlot(slot, roles.length)];
}

function normalizeSlot(slot: number, count: number): number {
  return ((slot % count) + count) % count;
}

function packRoles(progress: ProgressState): PackRole[] {
  const score = (progress.difficulty - 1) * 30 + (progress.act - 1) * 10 + progress.stage;
  if (score >= 60) return warbandRoles;
  if (score >= 28) return mixedRoles;
  return skirmishRoles;
}

const skirmishRoles: PackRole[] = [
  { levelOffset: 0, distance: 76, y: -7, hpMul: 1, powerMul: 1, defenseBonus: 0, range: 12 },
  { levelOffset: 0, distance: 88, y: 7, hpMul: 0.95, powerMul: 1, defenseBonus: 0, range: 12 },
];

const mixedRoles: PackRole[] = [
  { levelOffset: 1, distance: 74, y: -8, hpMul: 1.12, powerMul: 0.95, defenseBonus: 2, range: 12 },
  { levelOffset: 0, distance: 94, y: 10, hpMul: 0.95, powerMul: 1.05, defenseBonus: 0, range: 16 },
  { levelOffset: 1, distance: 112, y: -12, hpMul: 0.88, powerMul: 1.08, defenseBonus: -1, range: 22 },
];

const warbandRoles: PackRole[] = [
  { levelOffset: 2, distance: 74, y: -9, hpMul: 1.18, powerMul: 0.92, defenseBonus: 3, range: 12 },
  { levelOffset: 0, distance: 94, y: 8, hpMul: 1, powerMul: 1.06, defenseBonus: 1, range: 16 },
  { levelOffset: 2, distance: 116, y: -14, hpMul: 0.86, powerMul: 1.12, defenseBonus: -1, range: 28 },
  { levelOffset: -1, distance: 88, y: 15, hpMul: 0.82, powerMul: 0.98, defenseBonus: 0, range: 18 },
];

function pickMonster(level: number, rng: Rng): MonsterKind {
  const pool = monsterKinds.filter((kind) => kind.minLevel <= level);
  const weights = pool.map((kind) => 1 + (level - kind.minLevel) * 0.5);
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll < 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function pickEliteAffix(level: number, rng: Rng): EliteAffix | undefined {
  const pool = eligibleEliteAffixes(level);
  if (!pool.length || rng() > eliteChance(level)) return undefined;
  return pool[nextInt(rng, pool.length)];
}

function eliteChance(level: number): number {
  return Math.min(0.34, 0.1 + level * 0.0025);
}
