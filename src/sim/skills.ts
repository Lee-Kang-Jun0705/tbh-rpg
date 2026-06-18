import { skillById } from "../data/skills";
import { dist, hit, isDead, nearest } from "./combat";
import { equipmentStats } from "./items";
import { restartMotion } from "./motion";
import { runeSystemBonus } from "./runes";
import { orderedActiveSkills } from "./skillTactics";
import type { Entity, HeroEntity, Position, SimState, Skill, SkillEvent, SkillState, SkillTacticState } from "./types";
import type { Rng } from "./rng";

const SKILL_LOCK_SECONDS = 0.38;

export type SkillTickResult = {
  state: SimState;
  hero: HeroEntity;
};

export function tickSkills(state: SimState, hero: HeroEntity, _rng: Rng): SkillTickResult {
  if (isDead(hero) || hero.cooldown > 0) return { state, hero };
  const skills = ensureSkillStates(hero, runeSystemBonus(state.runes).skillSlots, state.skillTactics);
  for (const ready of skills.filter((item) => item.cooldownMs <= 0)) {
    const result = castReadySkill(state, hero, skills, ready.id);
    if (result) return result;
  }
  return { state, hero: { ...hero, skills } };
}

function castReadySkill(state: SimState, hero: HeroEntity, skills: SkillState[], id: string): SkillTickResult | null {
  const skill = skillById(id);
  if (!skill || skill.cls !== hero.cls) return null;
  if (skill.kind === "heal" || skill.kind === "buff") return castSupport(state, hero, skill, skills);
  const targets = skillTargets(skill, hero, liveEnemies(state.enemies));
  if (targets.length === 0) return null;
  const enemies = state.enemies.map((enemy) => affectEnemy(enemy, targets, hero, skill, state.tick));
  const stateWithEvent = addSkillEvent({ ...state, enemies }, skill, hero, targets[0]);
  return { state: stateWithEvent, hero: castHero(hero, skill, skills, targets[0], state.tick) };
}

// 패시브는 항시 적용(derivedStats)이라 액티브 로테이션 슬롯에서 제외한다.
export function ensureSkillStates(hero: HeroEntity, skillSlots = 1, tactics?: SkillTacticState): SkillState[] {
  const known = new Map((hero.skills ?? []).map((item) => [item.id, item.cooldownMs]));
  return orderedActiveSkills(hero.cls, tactics)
    .slice(0, safeSkillSlots(skillSlots))
    .map((skill) => ({ id: skill.id, cooldownMs: known.get(skill.id) ?? 0 }));
}

function safeSkillSlots(value: number): number {
  return Math.min(3, Math.max(1, Math.floor(value) || 1));
}

function castSupport(state: SimState, hero: HeroEntity, skill: Skill, skills: SkillState[]): SkillTickResult | null {
  if (skill.kind === "heal") return castHeal(state, hero, skill, skills);
  const heroes = state.heroes.map((ally) => (dist(hero, ally) <= 80 ? grantBuff(ally, skill) : ally));
  const next = addSkillEvent({ ...state, heroes }, skill, hero);
  return { state: next, hero: { ...castSelf(hero, skill, skills, state.tick), buffMs: skill.durationMs ?? 0, buffSkillId: skill.id } };
}

function castHeal(state: SimState, hero: HeroEntity, skill: Skill, skills: SkillState[]): SkillTickResult | null {
  const heal = Math.max(1, Math.floor(hero.power * skill.power));
  const hurt = state.heroes.some((ally) => ally.hp < ally.maxHp && dist(hero, ally) <= skill.aoe);
  if (!hurt) return null;
  const heroes = state.heroes.map((ally) => (dist(hero, ally) <= skill.aoe ? healAlly(ally, heal) : ally));
  return { state: addSkillEvent({ ...state, heroes }, skill, hero), hero: castSelf(hero, skill, skills, state.tick) };
}

function healAlly(ally: HeroEntity, heal: number): HeroEntity {
  if (isDead(ally)) return ally;
  return { ...ally, hp: Math.min(ally.maxHp, ally.hp + heal) };
}

function grantBuff(ally: HeroEntity, skill: Skill): HeroEntity {
  return { ...ally, buffMs: Math.max(ally.buffMs ?? 0, skill.durationMs ?? 0), buffSkillId: skill.id };
}

function castSelf(hero: HeroEntity, skill: Skill, skills: SkillState[], tick: number): HeroEntity {
  return restartMotion({
    ...hero,
    cooldown: Math.max(hero.cooldown, SKILL_LOCK_SECONDS),
    skills: skills.map((item) => (item.id === skill.id ? { ...item, cooldownMs: skillCooldown(hero, skill) } : item)),
  }, "skill", tick);
}

export function coolSkillStates(skills: SkillState[] | undefined, dt: number): SkillState[] | undefined {
  if (!skills) return undefined;
  const elapsed = Math.max(0, dt * 1000);
  return skills.map((item) => ({ ...item, cooldownMs: Math.max(0, item.cooldownMs - elapsed) }));
}

const DOT_TICK_MS = 500;

// DoT(화상/독/출혈)을 결정적으로 진행: 500ms마다 누적 데미지 적용. rng 미사용.
export function tickDot<T extends Entity>(enemy: T, dt: number, tick = 0): T {
  if (!enemy.dot || isDead(enemy)) return (enemy.dot ? { ...enemy, dot: undefined } : enemy) as T;
  const elapsed = Math.max(0, dt * 1000);
  let { remainingMs, tickAccMs } = enemy.dot;
  let hp = enemy.hp;
  tickAccMs += elapsed;
  while (tickAccMs >= DOT_TICK_MS && remainingMs > 0) {
    hp = Math.max(0, hp - enemy.dot.power);
    tickAccMs -= DOT_TICK_MS;
    remainingMs -= DOT_TICK_MS;
  }
  const dot = remainingMs > 0 ? { power: enemy.dot.power, remainingMs, tickAccMs } : undefined;
  const next = { ...enemy, hp, dot };
  return (hp <= 0 ? restartMotion(next, "dead", tick) : next) as T;
}

export function tickBuff(hero: HeroEntity, dt: number): HeroEntity {
  if (!hero.buffMs || hero.buffMs <= 0) return hero;
  const remaining = Math.max(0, hero.buffMs - Math.max(0, dt * 1000));
  if (remaining > 0) return { ...hero, buffMs: remaining };
  return { ...hero, buffMs: undefined, buffSkillId: undefined };
}

function skillTargets(skill: Skill, hero: HeroEntity, enemies: Entity[]): Entity[] {
  const inRange = enemies.filter((enemy) => dist(hero, enemy) <= hero.range + skill.aoe);
  const target = nearest(hero, inRange);
  if (!target) return [];
  if (skill.id === "ranger_volley") return nearestMany(hero, inRange, 4);
  if (skill.id === "sorcerer_chain") return nearestMany(hero, inRange, 3);
  if (skill.id === "archer_multishot") return nearestMany(hero, inRange, 3);
  if (skill.id === "archer_pierce") return lineTargets(hero.pos, target.pos, inRange, skill.aoe);
  if (skill.id === "warrior_spin") return inRange.filter((enemy) => dist(hero, enemy) <= skill.aoe);
  if (skill.kind === "damage") return [target];
  return inRange.filter((enemy) => dist(target, enemy) <= skill.aoe);
}

function affectEnemy(enemy: Entity, targets: Entity[], hero: HeroEntity, skill: Skill, tick: number): Entity {
  if (!targets.some((target) => target.id === enemy.id) || isDead(enemy)) return enemy;
  if (skill.kind === "dot") return applyDot(enemy, hero, skill, tick);
  const hp = Math.max(0, enemy.hp - skillDamage(hero, enemy, skill));
  const cooldown = skill.kind === "slow" ? enemy.cooldown + slowAmount(skill) : enemy.cooldown;
  return restartMotion({ ...enemy, hp, cooldown }, hp <= 0 ? "dead" : "hit", tick);
}

function applyDot(enemy: Entity, hero: HeroEntity, skill: Skill, tick: number): Entity {
  const perTick = Math.max(1, Math.floor(hit(hero, enemy) * skill.power));
  const dot = { power: perTick, remainingMs: skill.durationMs ?? 3000, tickAccMs: 0 };
  return restartMotion({ ...enemy, dot }, "hit", tick);
}

function castHero(hero: HeroEntity, skill: Skill, skills: SkillState[], target: Entity, tick: number): HeroEntity {
  return restartMotion({
    ...hero,
    facing: target.pos.x >= hero.pos.x ? 1 : -1,
    cooldown: Math.max(hero.cooldown, SKILL_LOCK_SECONDS),
    skills: skills.map((item) => (item.id === skill.id ? { ...item, cooldownMs: skillCooldown(hero, skill) } : item)),
  }, "skill", tick);
}

function skillCooldown(hero: HeroEntity, skill: Skill): number {
  if (skill.cooldownMs <= 0) return 0;
  const reduction = Math.min(0.75, Math.max(0, equipmentStats(hero).cooldownReduction ?? 0));
  return Math.max(250, Math.round(skill.cooldownMs * (1 - reduction)));
}

function nearestMany(hero: HeroEntity, enemies: Entity[], count: number): Entity[] {
  return [...enemies].sort((a, b) => dist(hero, a) - dist(hero, b)).slice(0, count);
}

function lineTargets(from: Position, to: Position, enemies: Entity[], width: number): Entity[] {
  return enemies.filter((enemy) => pointLineDistance(from, to, enemy.pos) <= width);
}

function pointLineDistance(from: Position, to: Position, pos: Position): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = dx * dx + dy * dy;
  if (len === 0) return Math.hypot(pos.x - from.x, pos.y - from.y);
  const t = Math.max(0, Math.min(1, ((pos.x - from.x) * dx + (pos.y - from.y) * dy) / len));
  return Math.hypot(pos.x - (from.x + dx * t), pos.y - (from.y + dy * t));
}

function skillDamage(hero: HeroEntity, enemy: Entity, skill: Skill): number {
  const base = hit(hero, enemy) * skill.power;
  const scale = skill.id === "rogue_backstab" ? executeScale(enemy) : 1;
  return Math.max(1, Math.floor(base * scale));
}

function executeScale(enemy: Entity): number {
  const missing = Math.max(0, enemy.maxHp - enemy.hp);
  return 1 + Math.min(1.25, missing / Math.max(1, enemy.maxHp));
}

function slowAmount(skill: Skill): number {
  return Math.max(0.2, skill.aoe / 80);
}

function liveEnemies(enemies: Entity[]): Entity[] {
  return enemies.filter((enemy) => !isDead(enemy));
}

function addSkillEvent(state: SimState, skill: Skill, hero: HeroEntity, target?: Entity): SimState {
  return { ...state, events: [...(state.events ?? []), skillEvent(skill, hero, target)] };
}

function skillEvent(skill: Skill, hero: HeroEntity, target?: Entity): SkillEvent {
  const point = target?.pos ?? hero.pos;
  return {
    text: `${skill.name}!`,
    x: hero.pos.x,
    y: hero.pos.y - 12,
    color: skillColor(skill),
    skillId: skill.id,
    targetX: point.x,
    targetY: point.y - 12,
  };
}

function skillColor(skill: Skill): string {
  if (skill.cls === "warrior") return "#ff9f1c";
  if (skill.cls === "archer") return "#80ed99";
  if (skill.cls === "rogue") return "#ff5d73";
  if (skill.cls === "priest") return "#f4d35e";
  if (skill.cls === "knight") return "#8ecae6";
  if (skill.cls === "ranger") return "#b7e4c7";
  if (skill.cls === "sorcerer") return "#c77dff";
  if (skill.cls === "paladin") return "#ffd166";
  if (skill.cls === "druid") return "#95d5b2";
  return skill.kind === "slow" ? "#8ecae6" : "#f77f00";
}
