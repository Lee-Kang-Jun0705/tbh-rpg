import { describe, expect, test } from "vitest";
import { classSkills } from "../src/data/skills";
import { normalizeParty } from "../src/sim/heroes";
import { normalizeRoster, setFormationClass } from "../src/sim/roster";
import { openRewardChest, claimOfflineRewards } from "../src/sim/rewards";
import { buyRune, performPrestige, runeById, runeRewardBonus, runeSystemBonus } from "../src/sim/runes";
import { step } from "../src/sim/tick";
import type { RuneState, SimState } from "../src/sim/types";
import { baseState } from "./support";

describe("rune tree prestige", () => {
  test("performPrestige grants points and resets the run", () => {
    const state = {
      ...baseState(12),
      player: { ...baseState(12).player, level: 11, exp: 40, gold: 500 },
      progress: { ...baseState(12).progress, stage: 6, bossKills: 4 },
      enemies: [{ ...baseState(12).player, id: "enemy-1", kind: "enemy" as const }],
    };
    const next = performPrestige(state);

    expect(next.runes.points).toBe(3);
    expect(next.runes.prestige).toBe(1);
    expect(next.player.level).toBe(1);
    expect(next.enemies).toHaveLength(0);
  });

  test("buyRune spends points once and unlocks a node", () => {
    const state = { ...baseState(2), runes: runeState({ points: 2 }) };
    const next = buyRune(state, "power-root");
    const again = buyRune(next, "power-root");

    expect(next.runes.spent).toEqual(["power-root"]);
    expect(next.runes.points).toBe(1);
    expect(again.runes).toEqual(next.runes);
  });

  test("normalizeParty applies unlocked rune stat bonuses", () => {
    const plain = normalizeParty(baseState(3));
    const state = { ...baseState(3), runes: runeState({ spent: ["power-root", "vitality-root"] }) };
    const next = normalizeParty(state);

    expect(runeById("power-root")?.stat).toBe("power");
    expect(next.heroes[0].power).toBeGreaterThan(plain.heroes[0].power);
    expect(next.heroes[0].maxHp).toBeGreaterThan(plain.heroes[0].maxHp);
  });

  test("speed rune reduces the real attack cooldown", () => {
    const plain = step(cooldownState(7, runeState()), 0);
    const boosted = step(cooldownState(7, runeState({ spent: ["speed-root"] })), 0);

    expect(boosted.heroes[0].cooldown).toBeLessThan(plain.heroes[0].cooldown);
  });

  test("gold runes spend gold and rank up multiple times", () => {
    const state = { ...baseState(9), player: { ...baseState(9).player, gold: 1_000 } };
    const first = buyRune(state, "gold-vein");
    const second = buyRune(first, "gold-vein");

    expect(first.player.gold).toBeLessThan(state.player.gold);
    expect(first.runes.ranks["gold-vein"]).toBe(1);
    expect(second.runes.ranks["gold-vein"]).toBe(2);
    expect(second.runes.goldSpent).toBeGreaterThan(first.runes.goldSpent);
  });

  test("reward runes increase real kill rewards", () => {
    const plain = step(rewardState(13, runeState(), false, 12), 0);
    const boosted = step(rewardState(13, runeState({ ranks: { "gold-vein": 2, "sage-path": 2 } }), false, 12), 0);

    expect(runeRewardBonus(boosted.runes).gold).toBeGreaterThan(0);
    expect(boosted.player.gold).toBeGreaterThan(plain.player.gold);
    expect(boosted.player.level * 1000 + boosted.player.exp).toBeGreaterThan(plain.player.level * 1000 + plain.player.exp);
  });

  test("party charter rune unlocks fourth and fifth formation slots", () => {
    const runes = runeState({ ranks: { "party-charter": 2 } });
    const roster = normalizeRoster({ unlocked: ["mage", "warrior", "archer", "priest", "rogue"] }, runeSystemBonus(runes).partySize);
    const state = { ...baseState(14), runes, roster };
    const next = normalizeParty(state);

    expect(next.heroes.map((hero) => hero.cls)).toEqual(["mage", "warrior", "archer", "priest", "rogue"]);
    expect(setFormationClass(roster, 4, "rogue", 5).formation[4]).toBe("rogue");
  });

  test("skill manual rune expands active skill slots", () => {
    const plain = runeSystemBonus(runeState());
    const boosted = runeSystemBonus(runeState({ ranks: { "skill-manual": 2 } }));

    expect(plain.skillSlots).toBe(1);
    expect(boosted.skillSlots).toBe(3);
  });

  test("rune of awakening unlocks the original second active skill slot", () => {
    const node = runeById("rune-awakening");
    const state = { ...baseState(19), player: { ...baseState(19).player, gold: 50_000 } };
    const next = buyRune(state, "rune-awakening");
    const bonus = runeSystemBonus(next.runes);

    expect(node?.name).toBe("각성 룬");
    expect(node?.cost).toBe(50_000);
    expect(node?.maxRank).toBe(1);
    expect(next.runes.ranks["rune-awakening"]).toBe(1);
    expect(next.player.gold).toBe(0);
    expect(bonus.skillSlots).toBe(2);
  });

  test("chest and offline runes create claimable rewards", () => {
    const runes = runeState({ ranks: { "chest-sense": 5, "offline-ledger": 2 } });
    const withChest = step(rewardState(15, runes, true), 0);
    const opened = openRewardChest(withChest);
    const claimed = claimOfflineRewards({ ...opened, tick: 30 * 60 * 10 });

    expect(withChest.rewards.chests).toBeGreaterThan(0);
    expect(opened.rewards.opened).toBeGreaterThan(0);
    expect(claimed.rewards.offlineClaims).toBeGreaterThan(0);
    expect(claimed.player.gold).toBeGreaterThan(opened.player.gold);
  });

  test("late rune nodes expose loot rarity and boss rewards", () => {
    let state = { ...baseState(16), player: { ...baseState(16).player, gold: 20_000 } };
    state = buyRune(state, "treasure-map");
    state = buyRune(state, "star-chart");
    state = buyRune(state, "boss-contract");
    const bonus = runeSystemBonus(state.runes);

    expect(state.runes.ranks["treasure-map"]).toBe(1);
    expect(state.runes.ranks["star-chart"]).toBe(1);
    expect(state.runes.ranks["boss-contract"]).toBe(1);
    expect(bonus.itemFind).toBeGreaterThan(0);
    expect(bonus.rarityLuck).toBeGreaterThan(0);
    expect(bonus.bossReward).toBeGreaterThan(0);
  });

  test("auto-open chest runes expose normal and boss unlocks", () => {
    let state = { ...baseState(18), player: { ...baseState(18).player, gold: 20_000 } };
    state = buyRune(state, "auto-normal-chest");
    state = buyRune(state, "auto-boss-chest");
    const bonus = runeSystemBonus(state.runes);

    expect(state.runes.ranks["auto-normal-chest"]).toBe(1);
    expect(state.runes.ranks["auto-boss-chest"]).toBe(1);
    expect(bonus.autoNormalChest).toBe(1);
    expect(bonus.autoBossChest).toBe(1);
  });

  test("boss contract increases boss chest progress", () => {
    const plain = step(rewardState(17, runeState(), true), 0);
    const boosted = step(rewardState(17, runeState({ ranks: { "boss-contract": 1 } }), true), 0);

    expect(boosted.rewards.chestProgress).toBeGreaterThan(plain.rewards.chestProgress);
  });
});

function runeState(overrides: Partial<RuneState> = {}): RuneState {
  return { points: 0, spent: [], ranks: {}, prestige: 0, goldSpent: 0, ...overrides };
}

function cooldownState(seed: number, runes: RuneState): SimState {
  const state = baseState(seed);
  const heroes = state.heroes.map((hero) => ({ ...hero, cooldown: 0, skills: lockedSkills(hero.cls), pos: { x: 0, y: 0 } }));
  const enemy = { ...state.player, id: "enemy-1", kind: "enemy" as const, hp: 999, maxHp: 999, pos: { x: 10, y: 0 } };
  return { ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [enemy], runes };
}

function lockedSkills(cls: SimState["heroes"][number]["cls"]) {
  return classSkills[cls].filter((skill) => !skill.passive).map((skill) => ({ id: skill.id, cooldownMs: 999_999 }));
}

function rewardState(seed: number, runes: RuneState, boss = false, level = 1): SimState {
  const state = baseState(seed);
  const heroes = state.heroes.map((hero) => ({ ...hero, power: 999, cooldown: 0, pos: { x: 0, y: 0 } }));
  const enemy = { ...state.player, id: "enemy-1", kind: "enemy" as const, level, boss, hp: 1, maxHp: 1, pos: { x: 10, y: 0 } };
  return { ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [enemy], runes };
}
