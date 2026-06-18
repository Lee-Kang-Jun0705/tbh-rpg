import { addAchievementProgress, bossChallengeProgress, bossClearProgress, evaluateAchievements, recordObtainedItem } from "./achievements";
import { classStats } from "../data/classes";
import { eliteAffixById } from "../data/eliteAffixes";
import { monsterById } from "../data/monsters";
import { attackDamage, dist, hit, isDead, nearest } from "./combat";
import { normalizeParty, withPrimary } from "./heroes";
import { autoEquipBest, equipmentStats, partyMagicFind, tryDropItem } from "./items";
import { restartMotion, setMotion, settleMotion } from "./motion";
import { recordPetKills, supporterRewardBonus } from "./pets";
import { recordPortalStage } from "./portal";
import { enemyStatAt, gainExp, initialProgress, isBossDue, progressAfterDeaths } from "./progression";
import { dropProvenance, withItemProvenance } from "./provenance";
import { addRewardLog, itemReward } from "./reward_log";
import { hasPendingActBossChest, processAutoOpenChests, recordRewardDrops } from "./rewards";
import { hasStartedRoster } from "./roster";
import { runeRewardBonus, runeStatBonus, runeSystemBonus } from "./runes";
import { spawnBoss, spawnEnemyPack, spawnEnemyPackSlots } from "./spawn";
import { coolSkillStates, tickBuff, tickDot, tickSkills } from "./skills";
import { processStashAutoShip, stashUnequippedItem } from "./stash";
import type { Entity, HeroEntity, SimState, SkillEvent } from "./types";

const ENEMY_COOLDOWN = 1.1;
const PLAYER_SPEED = 24;
const ENEMY_SPEED = 16;
const MAX_ENEMIES = 4;
const PARTY_WIPE_REVIVE_TICKS = 54;
const REVIVE_X = [0, -13, 13, -25, 25];

export function step(state: SimState, dt: number): SimState {
  if (!hasStartedRoster(state.roster)) return { ...state, enemies: [] };
  const safeDt = Math.max(0, dt);
  const party = normalizeParty(collectRewards(recoverPartyWipe(state)));
  const spawned = ensureEnemies(party);
  const cooled = coolState(spawned, safeDt);
  const moved = moveState(cooled, safeDt);
  const attacked = resolveAttacks(moved);
  const rewarded = collectRewards({ ...attacked, tick: attacked.tick + 1 });
  const opened = processAutoOpenChests(evaluateAchievements(rewarded));
  return processStashAutoShip(opened);
}

function recoverPartyWipe(state: SimState): SimState {
  if (!state.heroes.length || state.heroes.some((hero) => !isDead(hero))) return state;
  if (state.tick - firstDeathTick(state) < PARTY_WIPE_REVIVE_TICKS) return state;
  const heroes = state.heroes.map((hero, index) => reviveHero(hero, index, state.tick));
  return withPrimary({ ...state, progress: bossRetryProgress(state), heroes, enemies: [] });
}

function bossRetryProgress(state: SimState): SimState["progress"] {
  const failedBoss = state.enemies.some((enemy) => enemy.boss && !isDead(enemy));
  if (!failedBoss) return state.progress;
  return { ...state.progress, stageKills: 0 };
}

function firstDeathTick(state: SimState): number {
  const ticks = state.heroes.map((hero) => hero.motionTick ?? state.tick);
  return Math.min(...ticks);
}

function reviveHero(hero: HeroEntity, index: number, tick: number): HeroEntity {
  const hp = Math.max(1, Math.ceil(hero.maxHp * 0.45));
  const pos = { x: REVIVE_X[index] ?? index * 12, y: index % 2 };
  return restartMotion({ ...hero, hp, pos, cooldown: 1.2, dot: undefined }, "idle", tick);
}

function ensureEnemies(state: SimState): SimState {
  let alive = liveEnemies(state).length;
  if (liveEnemies(state).some((enemy) => enemy.boss)) return state;
  if (hasPendingActBossChest(state)) return fillNormalEnemies(state, alive);
  if (isBossDue(state.progress ?? initialProgress())) return alive > 0 ? state : addBoss(state);
  return fillNormalEnemies(state, alive);
}

function fillNormalEnemies(state: SimState, alive: number): SimState {
  const count = Math.max(0, MAX_ENEMIES - alive);
  if (count === 0) return state;
  if (alive === 0) return addEnemyPack(state, MAX_ENEMIES);
  return addEnemySlots(state, missingPackSlots(state, alive).slice(0, count));
}

function addEnemyPack(state: SimState, count: number, roleOffset = 0): SimState {
  const enemies = spawnEnemyPack(state, state.rng, count, roleOffset);
  return { ...state, enemies: [...state.enemies, ...enemies], nextEnemyId: state.nextEnemyId + enemies.length };
}

function addEnemySlots(state: SimState, slots: number[]): SimState {
  const enemies = spawnEnemyPackSlots(state, state.rng, slots, currentPackId(state));
  return { ...state, enemies: [...state.enemies, ...enemies], nextEnemyId: state.nextEnemyId + enemies.length };
}

function missingPackSlots(state: SimState, alive: number): number[] {
  const live = liveEnemies(state).filter((enemy) => !enemy.boss);
  const tagged = live.filter((enemy) => typeof enemy.packRoleIndex === "number");
  if (!tagged.length) return Array.from({ length: MAX_ENEMIES - alive }, (_, index) => alive + index);
  const occupied = new Set(tagged.map((enemy) => normalizePackSlot(enemy.packRoleIndex ?? 0)));
  return Array.from({ length: MAX_ENEMIES }, (_, index) => index).filter((slot) => !occupied.has(slot));
}

function currentPackId(state: SimState): number {
  return liveEnemies(state).find((enemy) => !enemy.boss && typeof enemy.packId === "number")?.packId ?? state.nextEnemyId;
}

function normalizePackSlot(slot: number): number {
  return ((slot % MAX_ENEMIES) + MAX_ENEMIES) % MAX_ENEMIES;
}

function liveEnemies(state: SimState): Entity[] {
  return state.enemies.filter((enemy) => !isDead(enemy));
}

function addBoss(state: SimState): SimState {
  const boss = spawnBoss(state);
  return { ...state, enemies: [boss], nextEnemyId: state.nextEnemyId + 1, achievements: markBossHit(state, false) };
}

function coolState(state: SimState, dt: number): SimState {
  return withPrimary({
    ...state,
    heroes: state.heroes.map((hero) => tickBuff(tickDot(coolEntity(hero, dt), dt, state.tick), dt)),
    enemies: state.enemies.map((enemy) => tickDot(coolEntity(enemy, dt), dt, state.tick)),
  });
}

function coolEntity<T extends Entity>(entity: T, dt: number): T {
  return { ...entity, cooldown: Math.max(0, entity.cooldown - dt), skills: coolSkillStates(entity.skills, dt) };
}

function moveState(state: SimState, dt: number): SimState {
  const liveEnemies = state.enemies.filter((enemy) => !isDead(enemy));
  const heroes = state.heroes.map((hero) => walkHero(hero, liveEnemies, dt, state.tick));
  const liveHeroes = heroes.filter((hero) => !isDead(hero));
  const enemies = state.enemies.map((enemy) => walkEnemy(enemy, liveHeroes, dt, state.tick));
  return withPrimary({ ...state, heroes, enemies });
}

function walkHero(hero: HeroEntity, enemies: Entity[], dt: number, tick: number): HeroEntity {
  const awake = hero.motion === "dead" && !isDead(hero) ? restartMotion(hero, "idle", tick) : hero;
  const ready = settleMotion(awake, tick);
  const target = nearest(ready, enemies);
  if (!target || isDead(ready)) return setMotion(ready, isDead(ready) ? "dead" : "idle", tick);
  const kited = kiteRangedHero(ready, target, dt, tick);
  if (kited) return kited;
  if (dist(ready, target) <= ready.range) return faceTarget(ready, target);
  return walkToward(ready, target, heroSpeed(ready), dt, ready.range, tick);
}

function kiteRangedHero(hero: HeroEntity, target: Entity, dt: number, tick: number): HeroEntity | undefined {
  if (!isRangedHero(hero)) return undefined;
  const gap = dist(hero, target);
  if (gap >= kiteDistance(hero)) return undefined;
  return walkAway(hero, target, heroSpeed(hero), dt, tick);
}

function isRangedHero(hero: Entity): boolean {
  return classStats[hero.cls].range >= 40;
}

function kiteDistance(hero: Entity): number {
  return Math.min(hero.range - 8, Math.max(28, hero.range * 0.72));
}

function walkAway<T extends Entity>(entity: T, target: Entity, speed: number, dt: number, tick: number): T {
  const distance = dist(entity, target);
  const travel = Math.min(Math.max(0, kiteDistance(entity) - distance), speed * dt);
  const dx = distance === 0 ? entity.facing : (target.pos.x - entity.pos.x) / distance;
  const dy = distance === 0 ? 0 : (target.pos.y - entity.pos.y) / distance;
  const pos = { x: entity.pos.x - dx * travel, y: entity.pos.y - dy * travel };
  return setMotion({ ...entity, pos, facing: facingTo(entity, target) }, "walk", tick);
}

function heroSpeed(hero: HeroEntity): number {
  const bonus = Math.min(1.5, Math.max(0, equipmentStats(hero).moveSpeed ?? 0));
  return PLAYER_SPEED * (1 + bonus);
}

function walkEnemy(enemy: Entity, heroes: HeroEntity[], dt: number, tick: number): Entity {
  const ready = settleMotion(enemy, tick);
  const target = nearest(ready, heroes);
  if (!target || isDead(ready)) return ready;
  if (dist(ready, target) <= ready.range) return faceTarget(ready, target);
  return walkToward(ready, target, ENEMY_SPEED * enemySpeedMul(ready), dt, ready.range, tick);
}

function enemySpeedMul(enemy: Entity): number {
  const monsterSpeed = enemy.monster ? monsterById(enemy.monster).speedMul : 1;
  const eliteSpeed = eliteAffixById(enemy.eliteAffix)?.speedMul ?? 1;
  return monsterSpeed * (enemy.bossMoveMul ?? 1) * eliteSpeed;
}

function walkToward<T extends Entity>(entity: T, target: Entity, speed: number, dt: number, range: number, tick: number): T {
  const distance = dist(entity, target);
  if (distance <= range || distance === 0) return entity;
  const travel = Math.min(distance - range, speed * dt);
  const x = entity.pos.x + ((target.pos.x - entity.pos.x) / distance) * travel;
  const y = entity.pos.y + ((target.pos.y - entity.pos.y) / distance) * travel;
  return setMotion({ ...entity, pos: { x, y }, facing: facingTo(entity, target) }, "walk", tick);
}

function resolveAttacks(state: SimState): SimState {
  return attackEnemies(attackHeroes(attackSkills({ ...state, events: [] })));
}

function attackSkills(state: SimState): SimState {
  let next = state;
  const heroes = state.heroes.map((hero) => {
    const result = tickSkills(next, hero, next.rng);
    next = result.state;
    return result.hero;
  });
  return withPrimary({ ...next, heroes });
}

function attackHeroes(state: SimState): SimState {
  let enemies = state.enemies;
  let heroes = state.heroes;
  let events = state.events ?? [];
  const runeSpeed = runeStatBonus(state.runes).attackSpeed ?? 0;
  heroes = heroes.map((hero, index) => {
    const target = nearest(hero, enemies.filter((enemy) => !isDead(enemy)));
    if (!target || !canAttack(hero, target)) return hero;
    const stats = equipmentStats(hero);
    const result = attackDamage(hero, target, stats, state.rng);
    enemies = damageByHero(hero, target, enemies, result.damage, state.tick);
    const healed = lifeStealHero(hero, stats.lifeSteal ?? 0, result.damage);
    const nextHero = { ...faceTarget(healed, target), cooldown: heroCooldown(hero, runeSpeed) };
    if (isRangedHero(hero)) events = [...events, basicAttackEvent(nextHero, target)];
    heroes[index] = restartMotion(nextHero, "attack", state.tick);
    return heroes[index];
  });
  return withPrimary({ ...state, heroes, enemies, events });
}

function basicAttackEvent(hero: HeroEntity, target: Entity): SkillEvent {
  return {
    text: "",
    x: hero.pos.x,
    y: hero.pos.y - 10,
    color: "#fff",
    skillId: basicProjectileSkill(hero),
    targetX: target.pos.x,
    targetY: target.pos.y - 10,
    silent: true,
  };
}

function basicProjectileSkill(hero: Entity): string {
  return hero.cls === "archer" || hero.cls === "ranger" ? `basic_arrow_${hero.cls}` : `basic_magic_${hero.cls}`;
}

function lifeStealHero(hero: HeroEntity, lifeSteal: number, damage: number): HeroEntity {
  if (lifeSteal <= 0) return hero;
  const heal = Math.floor(damage * lifeSteal);
  if (heal <= 0) return hero;
  return { ...hero, hp: Math.min(hero.maxHp, hero.hp + heal) };
}

function attackEnemies(state: SimState): SimState {
  let heroes = state.heroes;
  let events = state.events ?? [];
  let achievements = state.achievements;
  const enemies = state.enemies.map((enemy) => {
    const target = nearest(enemy, heroes.filter((hero) => !isDead(hero)));
    if (!target || !canAttack(enemy, target)) return enemy;
    const beforeHp = partyHp(heroes);
    const damage = hit(enemy, target);
    heroes = heroes.map((hero) => damageHero(hero, target.id, damage, state.tick));
    const reflected = Math.floor(damage * (equipmentStats(target).thorns ?? 0));
    const struck = restartMotion({ ...faceTarget(enemy, target), cooldown: enemyCooldown(enemy) }, "attack", state.tick);
    const elite = applyEliteAttack(struck, target, heroes, damage);
    heroes = elite.heroes;
    events = [...events, ...elite.events];
    const special = applyBossPattern(elite.enemy, target, heroes, damage, state.tick);
    heroes = special.heroes;
    events = [...events, ...special.events];
    if (enemy.boss && partyHp(heroes) < beforeHp) achievements = { ...achievements, bossDamageTaken: true };
    return reflected > 0 ? applyReflect(special.enemy, reflected, state.tick) : special.enemy;
  });
  return withPrimary({ ...state, heroes, enemies, events, achievements });
}

function partyHp(heroes: HeroEntity[]): number {
  return heroes.reduce((sum, hero) => sum + Math.max(0, hero.hp), 0);
}

function enemyCooldown(enemy: Entity): number {
  const eliteCooldown = eliteAffixById(enemy.eliteAffix)?.cooldownMul ?? 1;
  return ENEMY_COOLDOWN * (enemy.bossCooldownMul ?? 1) * eliteCooldown;
}

function applyEliteAttack(enemy: Entity, target: Entity, heroes: HeroEntity[], damage: number): { enemy: Entity; heroes: HeroEntity[]; events: SkillEvent[] } {
  const affix = eliteAffixById(enemy.eliteAffix);
  if (!affix?.dotMs || !affix.dotScale) return { enemy, heroes, events: [] };
  const dotPower = Math.max(1, Math.ceil(damage * affix.dotScale));
  const nextHeroes = heroes.map((hero) => (hero.id === target.id ? poisonHero(hero, dotPower, affix.dotMs ?? 0) : hero));
  return { enemy, heroes: nextHeroes, events: [eliteEvent(enemy, target, affix.title)] };
}

function poisonHero(hero: HeroEntity, power: number, durationMs: number): HeroEntity {
  const remainingMs = Math.max(hero.dot?.remainingMs ?? 0, durationMs);
  const tickAccMs = hero.dot?.tickAccMs ?? 0;
  return isDead(hero) ? hero : { ...hero, dot: { power, remainingMs, tickAccMs } };
}

function eliteEvent(enemy: Entity, target: Entity, title: string): SkillEvent {
  return { text: `${title}!`, x: enemy.pos.x, y: enemy.pos.y - 18, color: "#9fffc8", skillId: "elite_venom", targetX: target.pos.x, targetY: target.pos.y - 12 };
}

function applyReflect(enemy: Entity, reflected: number, tick: number): Entity {
  // 가시: 피격 영웅의 반사 데미지를 공격한 적에게 즉시 적용
  const hp = Math.max(0, enemy.hp - reflected);
  return hp <= 0 ? restartMotion({ ...enemy, hp }, "dead", tick) : { ...enemy, hp };
}

function applyBossPattern(enemy: Entity, target: Entity, heroes: HeroEntity[], damage: number, tick: number): { enemy: Entity; heroes: HeroEntity[]; events: SkillEvent[] } {
  if (!enemy.bossPattern) return { enemy, heroes, events: [] };
  const effect = bossEffect(enemy.bossPattern, damage);
  const nextHeroes = applyBossDamage(enemy, target, heroes, effect.damage, effect.kind, tick);
  const nextEnemy = healBoss(enemy, effect.heal);
  return { enemy: nextEnemy, heroes: knockbackBossTarget(enemy, target.id, nextHeroes, effect.knockback), events: [bossEvent(enemy, target, effect)] };
}

function bossEffect(pattern: string, damage: number): { id: string; text: string; color: string; kind: string; damage: number; heal: number; knockback: number } {
  const value = Math.max(1, Math.floor(damage));
  if (pattern === "crusher") return bossDraft("boss_crusher", "파쇄 충격!", "#ffb86b", "near", Math.ceil(value * 0.45), 0, 0);
  if (pattern === "duelist") return bossDraft("boss_duelist", "결투 베기!", "#ffd166", "target", Math.ceil(value * 0.4), 0, 0);
  if (pattern === "bulwark") return bossDraft("boss_bulwark", "철벽 재생!", "#9be564", "none", 0, value, 0);
  if (pattern === "sniper") return bossDraft("boss_sniper", "저격!", "#8ecae6", "farthest", Math.ceil(value * 0.55), 0, 0);
  if (pattern === "rusher") return bossDraft("boss_rusher", "돌격!", "#ff9f1c", "target", Math.ceil(value * 0.25), 0, 12);
  if (pattern === "hexer") return bossDraft("boss_hexer", "저주!", "#c77dff", "all", Math.ceil(value * 0.2), 0, 0);
  if (pattern === "reaver") return bossDraft("boss_reaver", "흡혈!", "#ff6b6b", "target", Math.ceil(value * 0.2), Math.ceil(value * 0.5), 0);
  if (pattern === "warden") return bossDraft("boss_warden", "문지기 파동!", "#72efdd", "all", Math.ceil(value * 0.18), Math.ceil(value * 0.25), 0);
  if (pattern === "summoner") return bossDraft("boss_summoner", "소환 포효!", "#bde0fe", "all", Math.ceil(value * 0.14), Math.ceil(value * 0.35), 0);
  if (pattern === "bombardier") return bossDraft("boss_bombardier", "폭격!", "#ffadad", "near", Math.ceil(value * 0.62), 0, 0);
  if (pattern === "frostbinder") return bossDraft("boss_frostbinder", "서리 결속!", "#a0c4ff", "all", Math.ceil(value * 0.16), 0, 7);
  return bossDraft("boss_executioner", "처형!", "#ffc6ff", "target", Math.ceil(value * 0.78), 0, 0);
}

function bossDraft(id: string, text: string, color: string, kind: string, damage: number, heal: number, knockback: number) {
  return { id, text, color, kind, damage, heal, knockback };
}

function applyBossDamage(enemy: Entity, target: Entity, heroes: HeroEntity[], damage: number, kind: string, tick: number): HeroEntity[] {
  if (damage <= 0 || kind === "none") return heroes;
  if (kind === "all") return heroes.map((hero) => damageBossSpecial(hero, hero.id, damage, tick));
  if (kind === "near") return heroes.map((hero) => (dist(enemy, hero) <= 42 ? damageBossSpecial(hero, hero.id, damage, tick) : hero));
  if (kind === "farthest") return damageFarthest(enemy, heroes, damage, tick);
  return heroes.map((hero) => damageBossSpecial(hero, target.id, damage, tick));
}

function damageFarthest(enemy: Entity, heroes: HeroEntity[], damage: number, tick: number): HeroEntity[] {
  const target = heroes.filter((hero) => !isDead(hero)).sort((a, b) => dist(enemy, b) - dist(enemy, a))[0];
  return target ? heroes.map((hero) => damageBossSpecial(hero, target.id, damage, tick)) : heroes;
}

function damageBossSpecial(hero: HeroEntity, targetId: string, damage: number, tick: number): HeroEntity {
  if (hero.id !== targetId || isDead(hero)) return hero;
  const guardHp = Math.max(1, Math.ceil(hero.maxHp * 0.15));
  const capped = Math.min(damage, Math.max(0, Math.ceil(hero.hp) - guardHp));
  return capped > 0 ? damageHero(hero, targetId, capped, tick) : hero;
}

function healBoss(enemy: Entity, amount: number): Entity {
  return amount > 0 ? { ...enemy, hp: Math.min(enemy.maxHp, enemy.hp + amount) } : enemy;
}

function knockbackBossTarget(enemy: Entity, targetId: string, heroes: HeroEntity[], distance: number): HeroEntity[] {
  if (distance <= 0) return heroes;
  return heroes.map((hero) => (hero.id === targetId ? { ...hero, pos: { ...hero.pos, x: hero.pos.x - enemy.facing * distance } } : hero));
}

function bossEvent(enemy: Entity, target: Entity, effect: ReturnType<typeof bossDraft>): SkillEvent {
  return { text: effect.text, x: enemy.pos.x, y: enemy.pos.y - 24, color: effect.color, skillId: effect.id, targetX: target.pos.x, targetY: target.pos.y };
}

function damageByHero(hero: HeroEntity, target: Entity, enemies: Entity[], damage: number, tick: number): Entity[] {
  if (!splashBasicClass(hero.cls)) return enemies.map((enemy) => damageEnemy(enemy, target.id, damage, tick));
  return enemies.map((enemy) => splashDamageEnemy(hero, target, enemy, damage, tick));
}

function splashBasicClass(cls: HeroEntity["cls"]): boolean {
  return cls === "mage" || cls === "sorcerer";
}

function splashDamageEnemy(hero: HeroEntity, target: Entity, enemy: Entity, damage: number, tick: number): Entity {
  if (dist(hero, enemy) > hero.range) return enemy;
  const nextDamage = enemy.id === target.id ? damage : Math.max(1, Math.floor(damage * splashFalloff(hero.cls)));
  return damageEnemy(enemy, enemy.id, nextDamage, tick);
}

function splashFalloff(cls: HeroEntity["cls"]): number {
  if (cls === "sorcerer") return 0.48;
  if (cls === "mage") return 0.42;
  return 0;
}

function damageEnemy(enemy: Entity, targetId: string, damage: number, tick: number): Entity {
  if (enemy.id !== targetId || isDead(enemy)) return enemy;
  const hp = Math.max(0, enemy.hp - damage);
  return restartMotion({ ...enemy, hp }, hp <= 0 ? "dead" : "hit", tick);
}

function damageHero(hero: HeroEntity, targetId: string, damage: number, tick: number): HeroEntity {
  if (hero.id !== targetId || isDead(hero)) return hero;
  const hp = Math.max(0, hero.hp - damage);
  return restartMotion({ ...hero, hp }, hp <= 0 ? "dead" : "hit", tick);
}

function collectRewards(state: SimState): SimState {
  const dead = state.enemies.filter(isDead);
  const rewards = applyRuneRewards(dead.reduce(sumRewards, { exp: 0, gold: 0 }), state);
  if (rewards.exp === 0 && rewards.gold === 0) return withPrimary({ ...state, progress: state.progress ?? initialProgress() });
  const currentProgress = state.progress ?? initialProgress();
  const portal = dead.some((enemy) => enemy.boss) ? recordPortalStage(state.portal, currentProgress) : state.portal;
  const progress = progressAfterDeaths(currentProgress, dead, state.tick);
  const pets = recordPetKills(state.pets, dead);
  const player = gainExp({ ...state.player, gold: state.player.gold + rewards.gold }, rewards.exp);
  const drops = equipDrops(state, dead);
  const rewardState = recordRewardDrops(drops.rewards, dead, drops);
  const next = { ...drops, player, progress, portal, pets, rewards: rewardState, enemies: state.enemies.filter((enemy) => !isDead(enemy)) };
  return withPrimary(addRewardProgress(next, dead, rewards.gold, currentProgress));
}

function applyRuneRewards(rewards: { exp: number; gold: number }, state: SimState): { exp: number; gold: number } {
  const bonus = runeRewardBonus(state.runes);
  const supporter = supporterRewardBonus(state.pets);
  return {
    exp: Math.floor(rewards.exp * (1 + bonus.exp + supporter.exp)),
    gold: Math.floor(rewards.gold * (1 + bonus.gold + supporter.gold)),
  };
}

function addRewardProgress(state: SimState, dead: Entity[], goldEarned: number, progressAtKill = state.progress): SimState {
  const bossKills = dead.filter((enemy) => enemy.boss).length;
  const challenge = bossChallengeProgress({ ...state, progress: progressAtKill }, dead);
  const clear = bossClearProgress(progressAtKill, bossKills);
  const next = addAchievementProgress(state, { ...challenge, ...clear, kills: dead.length, bossKills, goldEarned, maxLevel: state.player.level });
  return bossKills > 0 ? { ...next, achievements: markBossHit(next, false) } : next;
}

function markBossHit(state: SimState, bossDamageTaken: boolean): SimState["achievements"] {
  return { ...state.achievements, bossDamageTaken };
}

function sumRewards(total: { exp: number; gold: number }, enemy: Entity): { exp: number; gold: number } {
  const stats = enemyStatAt(enemy.level);
  const mul = (enemy.boss ? 3.25 : 1) * eliteRewardMul(enemy);
  return { exp: total.exp + stats.exp * mul, gold: total.gold + stats.gold * mul };
}

function canAttack(attacker: Entity, target: Entity): boolean {
  return !isDead(attacker) && !isDead(target) && attacker.cooldown <= 0 && dist(attacker, target) <= attacker.range;
}

function faceTarget<T extends Entity>(entity: T, target: Entity): T {
  return { ...entity, facing: facingTo(entity, target) };
}

function facingTo(entity: Entity, target: Entity): -1 | 1 {
  return target.pos.x >= entity.pos.x ? 1 : -1;
}

function heroCooldown(hero: HeroEntity, runeSpeed: number): number {
  const speed = Math.max(0, (equipmentStats(hero).attackSpeed ?? 0) + runeSpeed);
  return classStats[hero.cls].cooldownMs / 1000 / (1 + speed);
}

function equipDrops(state: SimState, dead: Entity[]): SimState {
  const bonus = runeSystemBonus(state.runes);
  const itemFind = partyMagicFind(state.heroes) + bonus.itemFind;
  return dead.reduce((next, enemy) => equipDrop(next, enemy, itemFind, bonus.rarityLuck), state);
}

function equipDrop(state: SimState, enemy: Entity, itemFind: number, rarityLuck: number): SimState {
  const elite = eliteAffixById(enemy.eliteAffix);
  const item = tryDropItem(state.rng, enemy, itemFind + (elite?.dropFindBonus ?? 0), rarityLuck + (elite?.rarityBonus ?? 0));
  if (!item) return state;
  const marked = withItemProvenance(item, dropProvenance(state.progress, enemy));
  const equipped = { ...state, heroes: autoEquipBest(state.heroes, marked) };
  const stashed = stashUnequippedItem(equipped, marked);
  return addRewardLog(recordObtainedItem(stashed, marked), itemReward("drop", "몬스터 드랍", marked));
}

function eliteRewardMul(enemy: Entity): number {
  const affix = eliteAffixById(enemy.eliteAffix);
  return enemy.eliteRewardMul ?? affix?.rewardMul ?? 1;
}
