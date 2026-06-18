import type { Entity, ItemStats } from "./types";
import type { Rng } from "./rng";

export function hit(attacker: Entity, defender: Entity): number {
  const raw = Math.floor(attacker.power - defender.defense);
  return Math.max(1, raw);
}

export type DamageResult = {
  damage: number;
  crit: boolean;
};

// 장비 스탯(관통/원소/치명)을 반영한 결정성 데미지. rng는 치명 판정에만 1회 사용.
export function attackDamage(attacker: Entity, defender: Entity, stats: ItemStats, rng: Rng): DamageResult {
  const pen = Math.min(0.9, Math.max(0, stats.penetration ?? 0));
  const elem = Math.max(0, stats.elementalDamage ?? 0);
  const raw = attacker.power * (1 + elem) - defender.defense * (1 - pen);
  const base = Math.max(1, Math.floor(raw));
  const crit = rng() < Math.min(0.95, Math.max(0, stats.critChance ?? 0));
  const damage = crit ? Math.max(1, Math.floor(base * (1.5 + (stats.critDamage ?? 0)))) : base;
  return { damage, crit };
}

export function nearest(from: Entity, candidates: Entity[]): Entity | undefined {
  let best: Entity | undefined;
  let bestDistance = Infinity;
  for (const candidate of candidates) {
    const candidateDistance = dist(from, candidate);
    if (candidateDistance < bestDistance) {
      best = candidate;
      bestDistance = candidateDistance;
    }
  }
  return best;
}

export function dist(a: Entity, b: Entity): number {
  return Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y);
}

export function isDead(entity: Entity): boolean {
  return entity.hp <= 0;
}
