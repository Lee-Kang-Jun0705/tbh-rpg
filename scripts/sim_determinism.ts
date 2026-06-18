import assert from "node:assert/strict";
import { createRng } from "../src/sim/rng";
import { createParty } from "../src/sim/heroes";
import { initialProgress } from "../src/sim/progression";
import { initialRoster } from "../src/sim/roster";
import { initialRunes } from "../src/sim/runes";
import { initialCube } from "../src/sim/cube";
import { initialAchievements } from "../src/sim/achievements";
import { initialMarket } from "../src/sim/market";
import { initialPets } from "../src/sim/pets";
import { initialPortal } from "../src/sim/portal";
import { initialMailbox } from "../src/sim/mailbox";
import { step } from "../src/sim/tick";
import type { SerializedSimState, SimState } from "../src/sim/types";

const SEED = 20260613;
const TICKS = 1000;

function createState(seed: number): SimState {
  const heroes = createParty();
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
    roster: initialRoster(),
    runes: initialRunes(),
    cube: initialCube(),
    achievements: initialAchievements(),
    market: initialMarket(),
    pets: initialPets(),
    portal: initialPortal(),
    mailbox: initialMailbox(),
  };
}

function run(seed: number): SerializedSimState {
  let state = createState(seed);
  for (let i = 0; i < TICKS; i += 1) state = step(state, 0.1);
  return plainState(state);
}

function plainState(state: SimState): SerializedSimState {
  const { rng, ...plain } = state;
  return { ...plain, rngCalls: rng.calls };
}

assert.deepEqual(run(SEED), run(SEED));
console.log(`sim determinism PASS seed=${SEED} ticks=${TICKS}`);
