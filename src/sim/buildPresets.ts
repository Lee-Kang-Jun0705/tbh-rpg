import { heroClasses, type HeroClass } from "../data/classes";
import { normalizeParty } from "./heroes";
import { normalizePets, selectActivePet } from "./pets";
import { normalizeRoster } from "./roster";
import { runeSystemBonus } from "./runes";
import { normalizeSkillTactics } from "./skillTactics";
import { normalizeStash } from "./stash";
import type { BuildPreset, BuildPresetState, SimState, StashState } from "./types";

const slots = [1, 2, 3];

export function initialBuildPresets(): BuildPresetState {
  return { presets: [], saved: 0, loaded: 0 };
}

export function normalizeBuildPresets(value?: Partial<BuildPresetState>): BuildPresetState {
  const presets = (value?.presets ?? []).map(normalizePreset).filter((item): item is BuildPreset => Boolean(item));
  return {
    presets: uniquePresets(presets),
    activeSlot: slots.includes(value?.activeSlot ?? 0) ? value?.activeSlot : undefined,
    saved: whole(value?.saved),
    loaded: whole(value?.loaded),
  };
}

export function saveBuildPreset(state: SimState, rawSlot: unknown): SimState {
  const slot = safeSlot(rawSlot);
  const current = normalizeBuildPresets(state.buildPresets);
  const preset = snapshotPreset(state, slot);
  return { ...state, buildPresets: { ...current, presets: upsertPreset(current.presets, preset), activeSlot: slot, saved: current.saved + 1 } };
}

export function loadBuildPreset(state: SimState, rawSlot: unknown): SimState {
  const slot = safeSlot(rawSlot);
  const current = normalizeBuildPresets(state.buildPresets);
  const preset = current.presets.find((item) => item.slot === slot);
  if (!preset) return { ...state, buildPresets: current };
  const partySize = runeSystemBonus(state.runes).partySize;
  return normalizeParty({
    ...state,
    roster: normalizeRoster({ ...state.roster, formation: preset.formation }, partySize),
    skillTactics: normalizeSkillTactics({ priority: preset.skillPriority }),
    stash: applyStashPolicy(state.stash, preset),
    pets: preset.petActive ? selectActivePet(state.pets, preset.petActive) : normalizePets(state.pets),
    buildPresets: { ...current, activeSlot: slot, loaded: current.loaded + 1 },
  });
}

function snapshotPreset(state: SimState, slot: number): BuildPreset {
  const stash = normalizeStash(state.stash);
  const skillTactics = normalizeSkillTactics(state.skillTactics);
  return {
    slot,
    name: state.roster.formation.join(" / "),
    savedTick: state.tick,
    formation: [...state.roster.formation],
    skillPriority: skillTactics.priority,
    stash: stashPolicy(stash),
    petActive: state.pets.active,
  };
}

function normalizePreset(value: Partial<BuildPreset>): BuildPreset | undefined {
  const slot = value.slot ?? 0;
  if (!slots.includes(slot)) return undefined;
  const formation = (value.formation ?? []).filter(isHeroClass).slice(0, 5);
  if (formation.length === 0) return undefined;
  const skillPriority = normalizeSkillTactics({ priority: value.skillPriority }).priority;
  return {
    slot,
    name: String(value.name || `Preset ${slot}`),
    savedTick: whole(value.savedTick),
    formation,
    skillPriority,
    stash: stashPolicy(value.stash),
    petActive: stringOrUndefined(value.petActive),
  };
}

function stashPolicy(value?: Partial<StashState>): BuildPreset["stash"] {
  const stash = normalizeStash(value);
  return { autoSalvage: stash.autoSalvage, autoShip: stash.autoShip, autoSalvageMaxRank: stash.autoSalvageMaxRank, filter: stash.filter, sort: stash.sort };
}

function applyStashPolicy(stash: StashState, preset: BuildPreset): StashState {
  return { ...normalizeStash(stash), ...preset.stash };
}

function upsertPreset(presets: BuildPreset[], preset: BuildPreset): BuildPreset[] {
  return uniquePresets([preset, ...presets.filter((item) => item.slot !== preset.slot)]);
}

function uniquePresets(presets: BuildPreset[]): BuildPreset[] {
  return slots.map((slot) => presets.find((item) => item.slot === slot)).filter((item): item is BuildPreset => Boolean(item));
}

function safeSlot(raw: unknown): number {
  const slot = Math.floor(Number(raw) || 1);
  return slots.includes(slot) ? slot : 1;
}

function isHeroClass(value: unknown): value is HeroClass {
  return heroClasses.includes(value as HeroClass);
}

function stringOrUndefined(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
