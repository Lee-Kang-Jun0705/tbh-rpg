import { isDead } from "./combat";
import { restartMotion } from "./motion";
import type { Entity, ManualCombatState, SimState, SkillEvent } from "./types";

export const manualStrikeCooldownTicks = 45;

export function initialManualCombat(): ManualCombatState {
  return { strikes: 0, lastStrikeTick: -manualStrikeCooldownTicks, combo: 0 };
}

export function normalizeManualCombat(value: unknown): ManualCombatState {
  const raw = value && typeof value === "object" ? (value as Partial<ManualCombatState>) : {};
  return {
    strikes: whole(raw.strikes),
    lastStrikeTick: Math.floor(Number(raw.lastStrikeTick ?? -manualStrikeCooldownTicks)),
    combo: Math.max(0, Math.min(5, whole(raw.combo))),
  };
}

export function manualStrikeWait(state: SimState): number {
  const manual = normalizeManualCombat(state.manual);
  return Math.max(0, manualStrikeCooldownTicks - (state.tick - manual.lastStrikeTick));
}

export function manualStrike(state: SimState): SimState {
  if (manualStrikeWait(state) > 0) return state;
  const target = pickManualTarget(state.enemies);
  if (!target) return state;
  const manual = normalizeManualCombat(state.manual);
  const combo = Math.min(5, manual.combo + 1);
  const damage = manualDamage(state, combo);
  const enemies = state.enemies.map((enemy) => strikeEnemy(enemy, target.id, damage, state.tick));
  const event = manualEvent(target, damage, combo);
  return { ...state, enemies, manual: { strikes: manual.strikes + 1, lastStrikeTick: state.tick, combo }, events: [...(state.events ?? []), event] };
}

function pickManualTarget(enemies: Entity[]): Entity | undefined {
  const alive = enemies.filter((enemy) => !isDead(enemy));
  return alive.find((enemy) => enemy.boss) ?? alive.sort((a, b) => a.hp - b.hp)[0];
}

function manualDamage(state: SimState, combo: number): number {
  const leader = state.heroes[0] ?? state.player;
  return Math.max(1, Math.round(leader.power * (1.5 + combo * 0.25)));
}

function strikeEnemy(enemy: Entity, targetId: string, damage: number, tick: number): Entity {
  if (enemy.id !== targetId || isDead(enemy)) return enemy;
  const hp = Math.max(0, enemy.hp - damage);
  return restartMotion({ ...enemy, hp }, hp <= 0 ? "dead" : "hit", tick);
}

function manualEvent(target: Entity, damage: number, combo: number): SkillEvent {
  return { text: `강타 ${damage} x${combo}`, x: target.pos.x, y: target.pos.y - 20, color: "#8ee6a8", skillId: "manual_strike", targetX: target.pos.x, targetY: target.pos.y };
}

function whole(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
}
