import type { Entity, Motion } from "./types";

const settleTicks: Partial<Record<Motion, number>> = {
  attack: 10,
  skill: 12,
  hit: 8,
};

export function setMotion<T extends Entity>(entity: T, motion: Motion, tick: number): T {
  if (entity.motion === motion && entity.motionTick !== undefined) return entity;
  return restartMotion(entity, motion, tick);
}

export function restartMotion<T extends Entity>(entity: T, motion: Motion, tick: number): T {
  return { ...entity, motion, motionTick: safeTick(tick) };
}

export function settleMotion<T extends Entity>(entity: T, tick: number): T {
  const hold = settleTicks[entity.motion];
  if (hold === undefined) return entity;
  if (entity.motionTick === undefined) return restartMotion(entity, "idle", tick);
  const age = safeTick(tick) - safeTick(entity.motionTick ?? tick);
  return age > hold ? restartMotion(entity, "idle", tick) : entity;
}

function safeTick(value: number): number {
  return Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
}
