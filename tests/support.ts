import { createRng } from "../src/sim/rng";
import { createParty } from "../src/sim/heroes";
import { initialProgress } from "../src/sim/progression";
import { initialRoster } from "../src/sim/roster";
import { initialRunes } from "../src/sim/runes";
import { initialSkillTactics } from "../src/sim/skillTactics";
import { initialCube } from "../src/sim/cube";
import { initialRewards } from "../src/sim/rewards";
import { initialAchievements } from "../src/sim/achievements";
import { initialAudio } from "../src/sim/audio";
import { initialBuildPresets } from "../src/sim/buildPresets";
import { initialManualCombat } from "../src/sim/manual";
import { initialStash } from "../src/sim/stash";
import { initialMarket } from "../src/sim/market";
import { initialPets } from "../src/sim/pets";
import { initialPortal } from "../src/sim/portal";
import { initialMailbox } from "../src/sim/mailbox";
import type { SimState, Store } from "../src/sim/types";

export function baseState(seed: number): SimState {
  const heroes = createParty().map((hero) => ({ ...hero, power: 40 }));
  return {
    version: 1,
    tick: 0,
    rng: createRng(seed),
    rngSeed: seed,
    player: { ...heroes[0], exp: 0, gold: 0 },
    heroes,
    enemies: [],
    nextEnemyId: 1,
    progress: initialProgress(),
    roster: initialRoster(true),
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
  };
}

export function memoryStore(seed: Record<string, string>): Store {
  const data = { ...seed };
  return {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}
