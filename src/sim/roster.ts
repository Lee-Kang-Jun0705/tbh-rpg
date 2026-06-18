import { defaultParty, heroClasses, type HeroClass } from "../data/classes";
import type { ProgressState, RosterState, SimState } from "./types";

const PARTY_SIZE = 3;
const MAX_PARTY_SIZE = 5;
const recruitRules: Record<HeroClass, { cost: number; score: number }> = {
  warrior: { cost: 220, score: 1 },
  mage: { cost: 260, score: 1 },
  archer: { cost: 320, score: 2 },
  priest: { cost: 450, score: 3 },
  knight: { cost: 900, score: 6 },
  ranger: { cost: 1200, score: 9 },
  paladin: { cost: 1500, score: 10 },
  druid: { cost: 1900, score: 16 },
  sorcerer: { cost: 2200, score: 18 },
  rogue: { cost: 3000, score: 22 },
};

export type RecruitmentOffer = {
  cost: number;
  requiredScore: number;
  canRecruit: boolean;
  stageReady: boolean;
  goldReady: boolean;
};

export function initialRoster(started = false): RosterState {
  return started ? { unlocked: [...defaultParty], formation: [...defaultParty], started: true } : { unlocked: [], formation: [], started: false };
}

export function starterRoster(cls: HeroClass): RosterState {
  return { unlocked: [cls], formation: [cls], started: true };
}

export function normalizeRoster(roster?: Partial<RosterState>, partySize = PARTY_SIZE): RosterState {
  const rawUnlocked = uniqueClasses(roster?.unlocked);
  const rawFormation = uniqueClasses(roster?.formation);
  const started = roster?.started ?? (rawUnlocked.length > 0 || rawFormation.length > 0);
  if (!started) return { unlocked: [], formation: [], started: false };
  const unlocked = normalizedUnlocked(rawUnlocked, roster?.started);
  const wanted = rawFormation.filter((cls) => unlocked.includes(cls));
  return { unlocked, formation: fillFormation(wanted, unlocked, partySize), started: true };
}

export function hasStartedRoster(roster?: Partial<RosterState>): boolean {
  return normalizeRoster(roster).started === true;
}

export function recruitClass(roster: RosterState | undefined, cls: unknown): RosterState {
  const next = normalizeRoster(roster);
  if (!isHeroClass(cls) || next.unlocked.includes(cls)) return next;
  return normalizeRoster({ ...next, unlocked: [...next.unlocked, cls] });
}

export function recruitClassInState(state: SimState, cls: unknown): SimState {
  const offer = recruitmentOffer(state, cls);
  if (!isHeroClass(cls) || !offer.canRecruit) return state;
  return {
    ...state,
    player: { ...state.player, gold: state.player.gold - offer.cost },
    roster: recruitClass(state.roster, cls),
  };
}

export function recruitmentOffer(state: SimState, cls: unknown): RecruitmentOffer {
  const valid = isHeroClass(cls);
  const rule = valid ? recruitRules[cls] : { cost: 0, score: Number.POSITIVE_INFINITY };
  const cost = rule.cost;
  const requiredScore = rule.score;
  const unlocked = valid && normalizeRoster(state.roster).unlocked.includes(cls);
  const stageReady = progressScore(state.progress) >= requiredScore;
  const goldReady = state.player.gold >= cost;
  return { cost, requiredScore, stageReady, goldReady, canRecruit: valid && !unlocked && stageReady && goldReady };
}

export function setFormationClass(roster: RosterState | undefined, slot: number, cls: unknown, partySize = PARTY_SIZE): RosterState {
  const next = normalizeRoster(roster, partySize);
  if (!isHeroClass(cls) || !next.unlocked.includes(cls)) return next;
  const index = Math.min(safePartySize(partySize) - 1, Math.max(0, Math.floor(slot)));
  const formation = swapOrPlace(next.formation, index, cls);
  return normalizeRoster({ ...next, formation }, partySize);
}

export function isHeroClass(value: unknown): value is HeroClass {
  return heroClasses.includes(value as HeroClass);
}

function uniqueClasses(values: unknown[] | undefined): HeroClass[] {
  return (values ?? []).filter(isHeroClass).filter((cls, index, arr) => arr.indexOf(cls) === index);
}

function withDefaults(classes: HeroClass[]): HeroClass[] {
  const out = [...classes];
  for (const cls of defaultParty) if (!out.includes(cls)) out.push(cls);
  return out;
}

function normalizedUnlocked(classes: HeroClass[], started?: boolean): HeroClass[] {
  if (classes.length > 0 && started === true) return classes;
  const out = started === true ? classes : withDefaults(classes);
  return out.length > 0 ? out : [...defaultParty];
}

function fillFormation(wanted: HeroClass[], unlocked: HeroClass[], partySize: number): HeroClass[] {
  const out = [...wanted];
  for (const cls of defaultParty) if (unlocked.includes(cls) && !out.includes(cls)) out.push(cls);
  for (const cls of unlocked) if (!out.includes(cls)) out.push(cls);
  return out.slice(0, safePartySize(partySize));
}

function swapOrPlace(formation: HeroClass[], slot: number, cls: HeroClass): HeroClass[] {
  const next = [...formation];
  const old = next.indexOf(cls);
  if (old >= 0) [next[old], next[slot]] = [next[slot], next[old]];
  else next[slot] = cls;
  return next;
}

function safePartySize(value: number): number {
  return Math.min(MAX_PARTY_SIZE, Math.max(PARTY_SIZE, Math.floor(value) || PARTY_SIZE));
}

function progressScore(progress: ProgressState): number {
  return (progress.difficulty - 1) * 30 + (progress.act - 1) * 10 + progress.stage;
}
