import { createRng } from "../sim/rng";
import { createParty } from "../sim/heroes";
import { initialProgress } from "../sim/progression";
import { hasStartedRoster, initialRoster } from "../sim/roster";
import { initialRunes } from "../sim/runes";
import { initialSkillTactics } from "../sim/skillTactics";
import { initialCube } from "../sim/cube";
import { initialRewards } from "../sim/rewards";
import { initialAchievements } from "../sim/achievements";
import { initialAudio } from "../sim/audio";
import { initialBuildPresets } from "../sim/buildPresets";
import { initialManualCombat } from "../sim/manual";
import { initialStash } from "../sim/stash";
import { initialIntegrity } from "../sim/integrity";
import { initialMarket } from "../sim/market";
import { initialPets } from "../sim/pets";
import { initialPortal } from "../sim/portal";
import { initialMailbox } from "../sim/mailbox";
import { currentSaveVersion, loadFromStore, saveKey, saveToStore } from "../sim/save/core";
import type { PlayerEntity, SimState, Store } from "../sim/types";

const SEED = 20260613;

export function createPlayer(): PlayerEntity {
  return {
    id: "player",
    kind: "player",
    cls: "mage",
    level: 1,
    hp: 42,
    maxHp: 42,
    power: 12,
    defense: 3,
    range: 58,
    pos: { x: 0, y: 0 },
    facing: 1,
    cooldown: 0,
    motion: "idle",
    motionTick: 0,
    exp: 0,
    gold: 0,
  };
}

export function createInitialState(seed = SEED, started = true): SimState {
  const heroes = started ? createParty() : [];
  const player = started && heroes[0] ? { ...heroes[0], exp: 0, gold: 0 } : createPlayer();
  return {
    version: currentSaveVersion,
    tick: 0,
    rng: createRng(seed),
    rngSeed: seed,
    player,
    heroes,
    enemies: [],
    nextEnemyId: 1,
    progress: initialProgress(),
    roster: initialRoster(started),
    runes: initialRunes(),
    skillTactics: initialSkillTactics(),
    cube: initialCube(),
    rewards: initialRewards(),
    achievements: initialAchievements(),
    market: initialMarket(),
    pets: initialPets(),
    portal: initialPortal(),
    mailbox: initialMailbox(),
    audio: initialAudio(),
    manual: initialManualCombat(),
    stash: initialStash(),
    buildPresets: initialBuildPresets(),
    integrity: initialIntegrity(),
  };
}

export function localStorageStore(): Store {
  return {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
    removeItem: (key) => localStorage.removeItem(key),
  };
}

export function loadState(): SimState {
  if (isFreshPreview()) return createInitialState(SEED, false);
  const state = loadFromStore(localStorageStore(), createInitialState(SEED, false));
  // 누적 세이브에 heroes 가 비거나 누락된 경우 파티를 보장(캐릭터 미표시 방지).
  if (hasStartedRoster(state.roster) && (!Array.isArray(state.heroes) || state.heroes.length === 0)) {
    state.heroes = createParty();
  }
  return state;
}

export function saveState(state: SimState): void {
  if (isFreshPreview()) return;
  saveToStore(state, localStorageStore());
}

export function resetSavedState(): void {
  localStorageStore().removeItem?.(saveKey);
}

function isFreshPreview(): boolean {
  return typeof window !== "undefined" && window.location.search.includes("fresh=1");
}

export function startAutoSave(getState: () => SimState): void {
  window.setInterval(() => saveState(getState()), 5000);
  window.addEventListener("beforeunload", () => saveState(getState()));
}
