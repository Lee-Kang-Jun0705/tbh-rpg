import { describe, expect, test } from "vitest";
import { createInitialState } from "../src/render/state";
import { selectStarterHero } from "../src/sim/heroes";
import { claimOfflineRewards, openRewardChest } from "../src/sim/rewards";
import { step } from "../src/sim/tick";
import { collectShipSales, listItemOnShip, marketQuoteForListing, tradeShipTicks } from "../src/sim/market";
import type { Item, SimState } from "../src/sim/types";

describe("fresh progression balance", () => {
  test("boss chest farming stays inside the first-act budget", () => {
    const state = runFreshMage(90, true);

    expect(state.progress.bossKills).toBeLessThanOrEqual(6);
    expect(state.rewards.bossOpened).toBeLessThanOrEqual(4);
    expect(state.player.gold).toBeLessThanOrEqual(320);
    expect(state.player.power).toBeLessThanOrEqual(140);
    expect(state.player.defense).toBeLessThanOrEqual(80);
    expect(state.player.maxHp).toBeLessThanOrEqual(320);
  });

  test("early ship listings mature slowly and pay a capped premium", () => {
    const state = runFreshMage(90, true);
    const item = firstTradableItem(state);
    expect(item).toBeTruthy();

    const listed = listItemOnShip(state, item!);
    const listing = listed.market.shipListings[0];
    const early = collectShipSales({ ...listed, tick: listing.readyTick! - 1 });
    const settled = collectShipSales({ ...listed, tick: listing.readyTick! });
    const quote = marketQuoteForListing(listing);

    expect(tradeShipTicks).toBeGreaterThanOrEqual(30 * 120);
    expect(early.player.gold).toBe(state.player.gold);
    expect(settled.player.gold - state.player.gold).toBeLessThanOrEqual(Math.ceil(quote.instantPrice * 1.2));
  });

  test("offline ledger cannot out-earn active early play by multiples", () => {
    const state = runFreshMage(90, true);
    const offline = withOfflineLedger(state, 120);
    const claimed = claimOfflineRewards(offline);

    expect(claimed.player.gold - state.player.gold).toBeLessThanOrEqual(700);
  });

  test("long idle farming does not recursively explode gear rewards", () => {
    const state = runFreshMage(900, true, 2);

    expect(state.progress.bossKills).toBeLessThanOrEqual(70);
    expect(state.rewards.bossOpened).toBeLessThanOrEqual(45);
    expect(state.player.gold).toBeLessThanOrEqual(20000);
    expect(state.player.power).toBeLessThanOrEqual(2400);
    expect(state.player.maxHp).toBeLessThanOrEqual(7000);
  });
});

function runFreshMage(seconds: number, openChests: boolean, seed?: number): SimState {
  let state = selectStarterHero(createInitialState(seed, false), "mage");
  for (let frame = 0; frame < seconds * 30; frame += 1) {
    state = step(state, 1 / 30);
    if (openChests) state = openAllChests(state);
  }
  return state;
}

function openAllChests(state: SimState): SimState {
  let next = state;
  while (next.rewards.chests > 0) next = openRewardChest(next);
  return next;
}

function firstTradableItem(state: SimState): Item | undefined {
  return state.heroes.flatMap((hero) => Object.values(hero.equipment ?? {})).find(Boolean) ?? state.stash.items[0];
}

function withOfflineLedger(state: SimState, minutes: number): SimState {
  return {
    ...state,
    tick: state.tick + minutes * 60 * 30,
    rewards: { ...state.rewards, lastClaimTick: state.tick },
    runes: { ...state.runes, ranks: { ...state.runes.ranks, "offline-ledger": 5 } },
  };
}
