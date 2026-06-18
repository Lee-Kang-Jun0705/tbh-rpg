import { describe, expect, test } from "vitest";
import { bossLootTarget } from "../src/data/bosses";
import { normalizeRewards, openRewardChest, processAutoOpenChests, recordRewardDrops, toggleAutoOpenChest } from "../src/sim/rewards";
import type { Rng } from "../src/sim/rng";
import type { ProgressState, SimState } from "../src/sim/types";
import { baseState } from "./support";

describe("reward chests", () => {
  test("opening a chest grants gear and records the obtained rarity", () => {
    const state = withNormalChest(baseState(31));
    const opened = openRewardChest(state);
    const item = opened.heroes[0].equipment?.weapon ?? opened.heroes[0].equipment?.armor ?? opened.heroes[0].equipment?.accessory;

    expect(opened.rewards.opened).toBe(1);
    expect(item).toBeTruthy();
    expect(opened.achievements.obtainedRarities).toContain(item?.rarity);
    expect(opened.rewards.history[0]).toMatchObject({ source: "chest", itemName: item?.name, gold: expect.any(Number) });
  });

  test("normalizing rewards keeps chest progress fractional after reconnect", () => {
    const rewards = normalizeRewards({ chestProgress: 3.75, chests: 1 });

    expect(rewards.chestProgress).toBe(0.75);
    expect(rewards.chests).toBe(1);
  });

  test("unselected supporter does not add common chest progress", () => {
    const state = baseState(32);
    const dead = { ...state.player, id: "enemy-common", kind: "enemy" as const, hp: 0 };
    const rewards = recordRewardDrops(state.rewards, [dead], state);

    expect(rewards.chestProgress).toBe(0);
  });

  test("active supporter dragon adds common chest progress", () => {
    const base = baseState(32);
    const state = { ...base, pets: { ...base.pets, active: "supporter-dragon" } };
    const dead = { ...state.player, id: "enemy-common", kind: "enemy" as const, hp: 0 };
    const rewards = recordRewardDrops(state.rewards, [dead], state);

    expect(rewards.chestProgress).toBe(0.2);
  });

  test("normal chest experience is modest at level one", () => {
    const opened = openRewardChest(withNormalChest(baseState(33)));

    expect(opened.player.level).toBe(1);
    expect(opened.player.exp).toBe(3);
  });

  test("warrior first reward chest grants a sword", () => {
    const opened = openRewardChest(warriorFirstRewardState(baseState(1)));
    const item = equippedItem(opened);

    expect(opened.rewards.opened).toBe(1);
    expect(item?.slot).toBe("weapon");
    expect(item?.type).toBe("sword");
  });

  test("server migration act boss stages can award accessories", () => {
    const cases = [
      { difficulty: 2, act: 2 },
      { difficulty: 3, act: 1 },
      { difficulty: 4, act: 3 },
    ];

    for (const progress of cases) {
      const opened = openRewardChest(withActBossChest(baseState(progress.difficulty * 10 + progress.act), progress));
      expect(equippedItem(opened)?.slot).toBe("accessory");
    }
  });

  test("boss chest follows the current boss loot target", () => {
    const progress = { difficulty: 1, act: 1, stage: 2 };
    const opened = openRewardChest(withBossChest(baseState(74), progress));
    const item = equippedItem(opened);
    const target = bossLootTarget({ ...opened.progress, ...progress });

    expect(opened.rewards.bossOpened).toBe(1);
    expect(item?.slot).toBe(target.slot);
    expect(target.types).toContain(item?.type);
    expect(item?.provenance).toMatchObject({ source: "chest", chestKind: "boss", bossLootLabel: target.label });
    expect(opened.rewards.history[0].provenance).toMatchObject({ source: "chest", chestKind: "boss" });
  });

  test("late boss chests keep a minimum rarity floor", () => {
    const opened = openRewardChest(withBossChest(baseState(75), { difficulty: 4, act: 2, stage: 6 }));

    expect(equippedItem(opened)?.rarity).toBe("Immortal");
  });

  test("late act boss chests floor above regular boss rewards", () => {
    const opened = openRewardChest(withActBossChest(baseState(76), { difficulty: 4, act: 3 }));
    const item = equippedItem(opened);

    expect(item?.rarity).toBe("Arcana");
    expect(item?.slot).toBe("accessory");
  });

  test("boss pity raises late boss chest rarity and resets on Beyond gear", () => {
    const state = withBossChest(baseState(78), { difficulty: 4, act: 3, stage: 8 }, { bossPity: 12 });
    const opened = openRewardChest(state);

    expect(equippedItem(opened)?.rarity).toBe("Beyond");
    expect(opened.rewards.bossPity).toBe(0);
  });

  test("boss pity increments on sub-Beyond boss rewards", () => {
    const opened = openRewardChest(withBossChest(baseState(79), { difficulty: 4, act: 2, stage: 6 }));

    expect(equippedItem(opened)?.rarity).toBe("Immortal");
    expect(opened.rewards.bossPity).toBe(1);
  });

  test("normal chests do not inherit boss rarity floors", () => {
    const state = { ...withNormalChest(baseState(77)), rewards: { ...withNormalChest(baseState(77)).rewards, bossPity: 5 } };
    const late = { ...state, rng: fixedRng([0.01, 0, 0, 0, 0]), progress: { ...state.progress, difficulty: 4, act: 3, stage: 10 } };
    const opened = openRewardChest(late);

    expect(equippedItem(opened)?.rarity).toBe("Common");
    expect(opened.rewards.bossPity).toBe(5);
  });

  test("normal auto-open rune opens one ready common chest and starts cooldown", () => {
    const state = toggleAutoOpenChest(autoChestState("normal"), "normal");
    const opened = processAutoOpenChests(state);

    expect(opened.rewards.normalOpened).toBe(1);
    expect(opened.rewards.autoOpened).toBe(1);
    expect(opened.rewards.autoNormalReadyTick).toBe(30 * 90);
    expect(opened.rewards.chests).toBe(0);
  });

  test("boss auto-open rune opens boss chest on the longer cooldown", () => {
    const state = toggleAutoOpenChest(autoChestState("boss"), "boss");
    const opened = processAutoOpenChests(state);

    expect(opened.rewards.bossOpened).toBe(1);
    expect(opened.rewards.autoOpened).toBe(1);
    expect(opened.rewards.autoBossReadyTick).toBe(30 * 180);
    expect(opened.rewards.chests).toBe(0);
  });

  test("auto-open cadence keeps idle farming visible within three minutes", () => {
    const state = toggleAutoOpenChest(autoChestState("normal"), "normal");
    const queued = { ...state, rewards: { ...state.rewards, chests: 2, normalChests: 2 } };
    const first = processAutoOpenChests(queued);
    const second = processAutoOpenChests({ ...first, tick: first.rewards.autoNormalReadyTick });

    expect(first.rewards.autoNormalReadyTick).toBeLessThanOrEqual(30 * 90);
    expect(second.rewards.normalOpened).toBe(2);
    expect(second.rewards.chests).toBe(0);
  });

  test("normal auto-open clears an idle batch per cycle", () => {
    const state = toggleAutoOpenChest(autoChestState("normal"), "normal");
    const queued = { ...state, rewards: { ...state.rewards, chests: 5, normalChests: 5 } };
    const opened = processAutoOpenChests(queued);

    expect(opened.rewards.normalOpened).toBe(5);
    expect(opened.rewards.autoOpened).toBe(5);
    expect(opened.rewards.chests).toBe(0);
  });

  test("auto-open waits for cooldown and rune unlock", () => {
    const locked = processAutoOpenChests({ ...autoChestState("normal", false), rewards: { ...autoChestState("normal", false).rewards, autoOpenNormal: true } });
    const cooling = processAutoOpenChests({ ...autoChestState("normal"), rewards: { ...autoChestState("normal").rewards, autoOpenNormal: true, autoNormalReadyTick: 99 } });

    expect(locked.rewards.normalOpened).toBe(0);
    expect(cooling.rewards.normalOpened).toBe(0);
    expect(cooling.rewards.chests).toBe(1);
  });
});

function withNormalChest(state: ReturnType<typeof baseState>): ReturnType<typeof baseState> {
  const rewards = { ...state.rewards, chests: 1, normalChests: 1 };
  return { ...state, rewards };
}

function warriorFirstRewardState(state: SimState): SimState {
  const heroes = [state.heroes[1], state.heroes[0], state.heroes[2]].map((hero, index) => ({ ...hero, id: index === 0 ? "player" : `hero-${index + 1}-${hero.cls}`, equipment: {} }));
  return {
    ...state,
    heroes,
    player: { ...heroes[0], exp: 0, gold: 0, equipment: {} },
    roster: { unlocked: ["mage", "warrior", "archer"], formation: ["warrior", "mage", "archer"] },
    rewards: { ...state.rewards, chests: 1, normalChests: 1 },
  };
}

function withActBossChest(state: SimState, progress: Pick<ProgressState, "difficulty" | "act">): SimState {
  const rng = fixedRng([0.01, 0.01, 0.01, 0.01, 0.01, 0.01]);
  const rewards = { ...state.rewards, chests: 1, actBossChests: 1 };
  return { ...state, rng, rewards, progress: { ...state.progress, ...progress, stage: 10 } };
}

function withBossChest(state: SimState, progress: Pick<ProgressState, "difficulty" | "act" | "stage">, patch: Partial<SimState["rewards"]> = {}): SimState {
  const rewards = { ...state.rewards, chests: 1, normalChests: 0, bossChests: 1, actBossChests: 0, ...patch };
  return { ...state, rng: fixedRng([0.01, 0.01, 0.01, 0.01, 0.01]), rewards, progress: { ...state.progress, ...progress } };
}

function autoChestState(kind: "normal" | "boss", unlocked = true): SimState {
  const state = baseState(kind === "normal" ? 81 : 82);
  const rewards = { ...state.rewards, chests: 1, normalChests: kind === "normal" ? 1 : 0, bossChests: kind === "boss" ? 1 : 0 };
  const ranks = unlocked ? { [kind === "normal" ? "auto-normal-chest" : "auto-boss-chest"]: 1 } : {};
  return { ...state, rewards, runes: { ...state.runes, ranks } };
}

function equippedItem(state: SimState) {
  const items = state.heroes.flatMap((hero) => Object.values(hero.equipment ?? {}));
  return items.find(Boolean);
}

function fixedRng(values: number[]): Rng {
  let index = 0;
  const rng = (() => {
    rng.calls += 1;
    return values[Math.min(index++, values.length - 1)];
  }) as Rng;
  rng.seed = 0;
  rng.calls = 0;
  return rng;
}
