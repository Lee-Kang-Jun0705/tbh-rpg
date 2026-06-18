import { classStats, defaultParty, type HeroClass } from "../data/classes";
import { itemTypeMeta } from "../data/items";
import { preferredTypes } from "./classBuilds";
import { equipmentStats, mergeStats } from "./items";
import { petStatBonus } from "./pets";
import { partySynergyStats } from "./partySynergy";
import { isHeroClass, normalizeRoster, starterRoster } from "./roster";
import { runeStatBonus, runeSystemBonus } from "./runes";
import type { Entity, Equipment, EquipmentSlot, HeroEntity, Item, ItemStats, PlayerEntity, SimState } from "./types";

const slotX = [0, -13, 13, -25, 25];

type CoreStats = Pick<Entity, "maxHp" | "power" | "defense">;

export function createParty(level = 1): HeroEntity[] {
  return defaultParty.map((cls, index) => createHero(cls, index, level));
}

export function createHero(cls: HeroClass, index: number, level = 1): HeroEntity {
  const stats = heroStats(cls, level);
  return {
    id: index === 0 ? "player" : `hero-${index + 1}-${cls}`,
    kind: "player",
    cls,
    level,
    hp: stats.maxHp,
    ...stats,
    range: classStats[cls].range,
    pos: { x: slotX[index] ?? index * 12, y: index % 2 },
    facing: 1,
    cooldown: 0,
    motion: "idle",
    motionTick: 0,
  };
}

export function normalizeParty(state: SimState): SimState {
  const source = state.heroes?.length ? state.heroes : [state.player];
  const roster = normalizeRoster(state.roster, runeSystemBonus(state.runes).partySize);
  if (!roster.started) return { ...state, roster, heroes: [], enemies: [] };
  const heroes = fillParty(source, state.player.level, roster.formation);
  return withPrimary({ ...state, roster, heroes });
}

export function selectStarterHero(state: SimState, cls: unknown): SimState {
  if (!isHeroClass(cls) || normalizeRoster(state.roster).started) return normalizeParty(state);
  const hero = createHero(cls, 0, 1);
  const player = { ...hero, exp: 0, gold: 0 };
  return withPrimary({ ...state, tick: 0, player, heroes: [hero], enemies: [], roster: starterRoster(cls) });
}

export function withPrimary(state: SimState): SimState {
  const synergy = partySynergyStats(state.heroes.map((hero) => hero.cls));
  const bonus = mergeStats(runeStatBonus(state.runes), petStatBonus(state.pets), synergy);
  const heroes = syncHeroLevels(state.heroes, state.player.level, bonus);
  return { ...state, heroes, player: playerFromHero(state.player, heroes[0]) };
}

export function heroStats(cls: HeroClass, level: number): CoreStats {
  const lv = Math.max(1, Math.floor(level));
  const cfg = classStats[cls];
  return {
    maxHp: Math.max(1, Math.round((34 + lv * 8) * cfg.hpMul)),
    power: Math.max(1, Math.round((8 + lv * 4) * cfg.powerMul)),
    defense: Math.max(0, Math.round((1 + lv) * cfg.defenseMul)),
  };
}

function fillParty(source: readonly Entity[], level: number, formation: HeroClass[]): HeroEntity[] {
  return formation.map((cls, index) => formationHero(source, cls, index, level));
}

function formationHero(source: readonly Entity[], cls: HeroClass, index: number, level: number): HeroEntity {
  const found = source.find((hero) => hero.cls === cls);
  const hero = found ? toHero(found, cls, level) : recruitHero(cls, index, level, source);
  return { ...hero, id: index === 0 ? "player" : `hero-${index + 1}-${cls}` };
}

function recruitHero(cls: HeroClass, index: number, level: number, source: readonly Entity[]): HeroEntity {
  const hero = createHero(cls, index, level);
  return { ...hero, equipment: recruitEquipment(cls, level, source) };
}

function toHero(entity: Entity, cls: HeroClass, level: number): HeroEntity {
  return { ...entity, kind: "player", cls, level: entity.level ?? level, range: classStats[cls].range };
}

function syncHeroLevels(heroes: HeroEntity[], level: number, runes: ItemStats = {}): HeroEntity[] {
  return heroes.map((hero) => (hero.level === level ? syncRange(hero, runes) : leveledHero(hero, level, runes)));
}

function syncRange(hero: HeroEntity, runes: ItemStats = {}): HeroEntity {
  const stats = heroStats(hero.cls, hero.level);
  return withEquipmentStats({ ...hero, ...stats, range: classStats[hero.cls].range }, hero.maxHp, runes);
}

function leveledHero(hero: HeroEntity, level: number, runes: ItemStats = {}): HeroEntity {
  const stats = heroStats(hero.cls, level);
  const leveled = { ...hero, ...stats, hp: stats.maxHp, level, range: classStats[hero.cls].range };
  return withEquipmentStats(leveled, hero.maxHp, runes);
}

function playerFromHero(player: PlayerEntity, hero: HeroEntity): PlayerEntity {
  return { ...hero, exp: player.exp, gold: player.gold };
}

function withEquipmentStats(hero: HeroEntity, oldMaxHp: number, runes: ItemStats = {}): HeroEntity {
  const stats = equipmentStats(hero);
  const maxHp = Math.max(1, Math.round(hero.maxHp + (stats.maxHp ?? 0) + (runes.maxHp ?? 0)));
  const power = Math.max(1, Math.round(hero.power + (stats.power ?? 0) + (runes.power ?? 0)));
  const defense = Math.max(0, Math.round(hero.defense + (stats.defense ?? 0) + (runes.defense ?? 0)));
  return { ...hero, maxHp, power, defense, hp: nextHp(hero.hp, maxHp, oldMaxHp) };
}

function nextHp(hp: number, maxHp: number, oldMaxHp: number): number {
  const gained = Math.max(0, maxHp - oldMaxHp);
  return Math.min(maxHp, Math.max(0, hp + gained));
}

function recruitEquipment(cls: HeroClass, level: number, source: readonly Entity[]): Equipment {
  const base = heroStats(cls, level);
  const avg = averageCore(source);
  const hp = Math.max(0, Math.round(Math.max(base.maxHp, avg.maxHp * 0.58) - base.maxHp));
  const power = Math.max(0, Math.round(Math.max(base.power, avg.power * 0.58) - base.power));
  const defense = Math.max(0, Math.round(Math.max(base.defense, avg.defense * 0.58) - base.defense));
  return {
    weapon: recruitItem(cls, "weapon", level, { power }),
    armor: recruitItem(cls, "armor", level, { maxHp: hp, defense }),
    accessory: recruitItem(cls, "accessory", level, { maxHp: Math.round(hp * 0.25), power: Math.round(power * 0.35) }),
  };
}

function averageCore(source: readonly Entity[]): CoreStats {
  const players = source.filter((entity) => entity.kind === "player");
  if (!players.length) return { maxHp: 1, power: 1, defense: 0 };
  const total = players.reduce<CoreStats>((sum, entity) => ({ maxHp: sum.maxHp + entity.maxHp, power: sum.power + entity.power, defense: sum.defense + entity.defense }), { maxHp: 0, power: 0, defense: 0 });
  return { maxHp: total.maxHp / players.length, power: total.power / players.length, defense: total.defense / players.length };
}

function recruitItem(cls: HeroClass, slot: EquipmentSlot, level: number, stats: ItemStats): Item {
  const type = preferredTypes(cls, slot)[0]!;
  const clean = Object.fromEntries(Object.entries(stats).filter(([, value]) => (value ?? 0) > 0)) as ItemStats;
  const meta = itemTypeMeta(type);
  return {
    id: `recruit-${cls}-${slot}-${level}`,
    templateId: `recruit-${type}`,
    name: `훈련 ${meta.name}`,
    slot,
    type,
    rarity: "Rare",
    level,
    power: Math.max(1, Math.round(level * 4)),
    stats: clean,
    affixes: [],
  };
}
