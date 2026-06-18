import { describe, expect, test } from "vitest";
import { achievementDefs, addAchievementProgress, evaluateAchievements } from "../src/sim/achievements";
import { rarityRank } from "../src/data/items";
import { step } from "../src/sim/tick";
import type { Entity, Item, SimState } from "../src/sim/types";
import { baseState } from "./support";

describe("achievements", () => {
  test("matches the original 56 achievement target", () => {
    expect(achievementDefs).toHaveLength(56);
  });

  test("uses official achievement names instead of generic placeholders", () => {
    const titles = achievementDefs.map((def) => def.title);

    expect(titles).toEqual(
      expect.arrayContaining(["Hero Out of the Taskbar", "Friend of the Night", "Rookie Merchant", "Horroric Cube", "The Philosopher's Stone"]),
    );
    expect(titles).not.toEqual(expect.arrayContaining(["보스 1", "환생 1", "성장 5", "골드 100", "Cube Master", "Immortal 장비"]));
  });

  test("evaluateAchievements unlocks real tracked milestones", () => {
    const state = addAchievementProgress(baseState(42), { kills: 1_000, goldEarned: 1_000, maxLevel: 10 });
    const next = evaluateAchievements(state);

    expect(next.achievements.unlocked).toEqual(expect.arrayContaining(["kill-1000", "gold-1000", "level-10"]));
  });

  test("stage and difficulty achievements require permanent clear history", () => {
    const guessed = addAchievementProgress(baseState(43), { bossKills: 90 });
    const recorded = addAchievementProgress(baseState(43), { clearedStages: ["1-1-1", "1-1-10", "1-2-10"], clearedDifficulties: [1, 2] });

    expect(evaluateAchievements(guessed).achievements.unlocked).not.toContain("clear-1-1");
    expect(evaluateAchievements(guessed).achievements.unlocked).not.toContain("difficulty-normal");
    expect(evaluateAchievements(recorded).achievements.unlocked).toEqual(expect.arrayContaining(["clear-1-1", "clear-1-10", "clear-2-10", "difficulty-normal", "difficulty-nightmare"]));
  });

  test("step records monster kills before official kill thresholds unlock", () => {
    const state = { ...baseState(44), enemies: [deadEnemy(baseState(44))] };
    const next = step(state, 0);

    expect(next.achievements.kills).toBeGreaterThanOrEqual(1);
    expect(next.achievements.goldEarned).toBeGreaterThan(0);
    expect(next.achievements.unlocked).not.toContain("kill-1");
  });

  test("rarity achievements require real equipped high-tier gear", () => {
    const state = baseState(45);
    const heroes = state.heroes.map((hero, index) => (index === 0 ? { ...hero, equipment: { weapon: cosmicItem() } } : hero));
    const next = evaluateAchievements({ ...state, heroes, player: { ...state.player, equipment: { weapon: cosmicItem() } } });

    expect(next.achievements.unlocked).toEqual(expect.arrayContaining(["rarity-arcana", "rarity-beyond", "rarity-celestial", "rarity-divine", "rarity-cosmic"]));
    expect(next.achievements.unlocked).not.toContain("rarity-immortal");
  });

  test("official pet roster market cube and party achievements use real state", () => {
    const next = evaluateAchievements(officialSystemState());

    expect(next.achievements.unlocked).toEqual(
      expect.arrayContaining([
        "bat-pet",
        "priest-hero",
        "rookie-merchant",
        "alchemy-1000",
        "alchemy-1000000",
        "first-offering",
        "first-extract",
        "cube-level-10",
        "heroes-four-level-50",
        "accessory-common-craft",
        "accessory-immortal-craft",
      ]),
    );
  });

  test("original-shaped chest cube and challenge achievements use real state", () => {
    const base = baseState(46);
    const heroes = base.heroes.map((hero, index) => ({ ...hero, equipment: { weapon: perfectItem(`gear-${index}`) } }));
    const state = {
      ...base,
      heroes,
      player: { ...base.player, equipment: { weapon: perfectItem("player-gear") } },
      rewards: { ...base.rewards, normalOpened: 10, bossOpened: 10, actBossOpened: 10 },
      cube: {
        ...base.cube,
        level: 50,
        bestFusionRank: rarityRank("Immortal"),
        bestDecorationTier: 5,
        bestEngravingTier: 5,
        bestInscriptionTier: 5,
        bestSameItemInscriptions: 100,
      },
      achievements: { ...base.achievements, soloClears: 1, duoClears: 1, lastStandClears: 1, noHitClears: 1, fastStageClears: 1 },
    };
    const next = evaluateAchievements(state);

    expect(next.achievements.unlocked).toEqual(expect.arrayContaining(["normal-box-10", "boss-box-10", "act-boss-box-10", "cube-level-50"]));
    expect(next.achievements.unlocked).toEqual(expect.arrayContaining(["decoration-tier-5", "engraving-tier-5", "inscription-tier-5", "no-hit-nightmare"]));
    expect(next.achievements.unlocked).toEqual(
      expect.arrayContaining(["synthesis-immortal", "the-perfectionist", "solo-hell", "duo-torment", "last-stand", "fast-stage-10s", "same-item-inscription-100"]),
    );
  });

  test("original 10 second stage clear achievement uses stage timer", () => {
    expect(step(stageBossClear(300, 1), 0).achievements.unlocked).toContain("fast-stage-10s");
    expect(step(stageBossClear(400, 0), 0).achievements.unlocked).not.toContain("fast-stage-10s");
  });

  test("nightmare final boss no-hit achievement depends on boss damage flag", () => {
    const clean = finalBossClear(false);
    const damaged = finalBossClear(true);

    expect(step(clean, 0).achievements.unlocked).toContain("no-hit-nightmare");
    expect(step(damaged, 0).achievements.unlocked).not.toContain("no-hit-nightmare");
  });

  test("boss clear records exact stage and difficulty history before progress advances", () => {
    const next = step(finalBossClear(false), 0);

    expect(next.achievements.clearedStages).toContain("2-3-10");
    expect(next.achievements.clearedDifficulties).toContain(2);
    expect(next.achievements.unlocked).toContain("difficulty-nightmare");
  });

  test("boss attacks mark the current boss fight as hit", () => {
    const state = liveBossFight();
    const next = step(state, 0);

    expect(next.achievements.bossDamageTaken).toBe(true);
  });
});

function deadEnemy(state: SimState): Entity {
  const { exp, gold, ...enemy } = state.player;
  void exp;
  void gold;
  return { ...enemy, id: "enemy-1", kind: "enemy", hp: 0, level: 1 };
}

function cosmicItem(): Item {
  return { id: "cosmic", name: "Cosmic 검", slot: "weapon", type: "sword", rarity: "Cosmic", level: 99, power: 100, stats: { power: 100 }, affixes: [] };
}

function perfectItem(id: string): Item {
  return {
    id,
    name: "완성 장비",
    slot: "weapon",
    type: "sword",
    rarity: "희귀",
    level: 30,
    power: 20,
    stats: { power: 20 },
    affixes: [],
    engraving: { power: 8 },
    decoration: { critChance: 0.03 },
    inscription: { elementalDamage: 6 },
    engravingCount: 2,
    decorationCount: 2,
    inscriptionCount: 2,
  };
}

function officialSystemState(): SimState {
  const base = baseState(50);
  const heroes = [...base.heroes.map((hero) => ({ ...hero, level: 50 })), { ...base.heroes[0], id: "hero-4-priest", cls: "priest" as const, level: 50 }];
  return {
    ...base,
    heroes,
    player: { ...base.player, level: 50 },
    pets: { ...base.pets, unlocked: ["bat"] },
    roster: { ...base.roster, unlocked: [...base.roster.unlocked, "priest"] },
    market: { ...base.market, listed: 1 },
    cube: {
      ...base.cube,
      level: 10,
      alchemyGold: 1_000_000,
      offerings: 1,
      extractions: 1,
      craftedAccessories: 1,
      bestCraftedAccessoryRank: rarityRank("Immortal"),
    },
  };
}

function finalBossClear(bossDamageTaken: boolean): SimState {
  const state = baseState(47);
  return {
    ...state,
    progress: { difficulty: 2, act: 3, stage: 10, stageKills: 10, bossKills: 0, stageStartedTick: 0 },
    achievements: { ...state.achievements, bossDamageTaken },
    enemies: [finalBoss(state, 0)],
  };
}

function stageBossClear(tick: number, stageStartedTick: number): SimState {
  const state = baseState(49);
  return {
    ...state,
    tick,
    progress: { ...state.progress, stageKills: 10, stageStartedTick },
    enemies: [finalBoss(state, 0)],
  };
}

function liveBossFight(): SimState {
  const state = baseState(48);
  const heroes = state.heroes.map((hero, index) => ({ ...hero, hp: 100, maxHp: 100, cooldown: 9, pos: { x: index * 10, y: 0 } }));
  return { ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [finalBoss(state, 200)] };
}

function finalBoss(state: SimState, hp: number): Entity {
  return { ...deadEnemy(state), id: "boss-final", boss: true, bossPattern: "crusher", hp, maxHp: 200, power: 20, range: 120, pos: { x: 5, y: 0 }, cooldown: 0 };
}
