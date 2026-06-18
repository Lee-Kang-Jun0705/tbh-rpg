import { describe, expect, test } from "vitest";
import { claimMailboxMessage } from "../src/sim/mailbox";
import {
  collectShipSales,
  listEquippedOnShip,
  marketDemandEvent,
  marketDemandHistory,
  marketShipSettlement,
  marketQuote,
  marketQuoteForState,
  refreshMarket,
  buyMarketListing,
  sellEquippedToMarket,
  tradeShipListingIntervalTicks,
  tradeDemandEventTicks,
  tradeShipSlots,
  tradeShipTicks,
} from "../src/sim/market";
import type { EquipmentSlot, Item, ItemStats, SimState } from "../src/sim/types";
import { baseState } from "./support";

describe("local market", () => {
  test("refreshMarket creates purchasable catalog-backed offers", () => {
    const next = refreshMarket(baseState(90));

    expect(next.market.listings).toHaveLength(4);
    expect(next.market.refreshed).toBe(1);
    expect(next.market.listings.every((listing) => listing.item.templateId)).toBe(true);
  });

  test("buyMarketListing spends gold and sends the item to mailbox", () => {
    const state = withMarketItem({ ...refreshMarket(baseState(91)), player: { ...baseState(91).player, gold: 10_000 } }, "Arcana");
    const listing = state.market.listings[0];
    const next = buyMarketListing(state, listing.id);
    const claimed = claimMailboxMessage(next, next.mailbox.messages[0].id);

    expect(next.player.gold).toBe(10_000 - listing.price);
    expect(next.market.bought).toBe(1);
    expect(next.mailbox.messages[0].item?.id).toBe(listing.item.id);
    expect(next.achievements.obtainedRarities).toContain("Arcana");
    expect(next.rewards.history[0]).toMatchObject({ source: "market", itemName: listing.item.name });
    expect(next.rewards.history.some((entry) => entry.source === "mailbox")).toBe(true);
    expect(hasItem(claimed, listing.item.id)).toBe(true);
    expect(claimed.rewards.history[0]).toMatchObject({ source: "mailbox", title: "우편 수령" });
  });

  test("sellEquippedToMarket removes gear and pays gold", () => {
    const state = equippedState("weapon", item("sell-blade", "weapon", { power: 12 }));
    const next = sellEquippedToMarket(state, 0, "weapon");

    expect(next.player.gold).toBeGreaterThan(state.player.gold);
    expect(next.market.sold).toBe(1);
    expect(next.heroes[0].equipment?.weapon).toBeUndefined();
    expect(next.rewards.history[0]).toMatchObject({ source: "market", title: "즉시 판매" });
  });

  test("listEquippedOnShip removes gear and waits for collection", () => {
    const state = { ...equippedState("weapon", item("ship-blade", "weapon", { power: 15 })), tick: 20 };
    const listed = listEquippedOnShip(state, 0, "weapon");
    const early = collectShipSales({ ...listed, tick: listed.tick + tradeShipTicks - 1 });

    expect(listed.market.shipListings).toHaveLength(1);
    expect(listed.market.listed).toBe(1);
    expect(listed.heroes[0].equipment?.weapon).toBeUndefined();
    expect(listed.player.gold).toBe(state.player.gold);
    expect(early.player.gold).toBe(state.player.gold);
  });

  test("collectShipSales pays matured player listings", () => {
    const gear = collectorItem("cosmic-sell");
    const state = { ...baseState(94), tick: 0, market: { ...baseState(94).market, shipListings: [maturedListing("ship-cosmic-1", gear)] } };
    const listed = { ...state, tick: tradeShipTicks };
    const collected = collectShipSales({ ...listed, tick: listed.tick + tradeShipTicks });

    expect(collected.market.shipListings).toHaveLength(0);
    expect(collected.market.sold).toBe(1);
    expect(collected.market.collected).toBe(1);
    expect(collected.player.gold).toBeGreaterThan(state.player.gold);
    expect(collected.rewards.history[0]).toMatchObject({ source: "ship", title: "선적 정산" });
  });

  test("collectShipSales can return low-demand shipments without item loss", () => {
    const gear = tunedItem("steady-return", "armor", { defense: 12 });
    const listing = maturedListing("ship-return-0", gear);
    const state = { ...baseState(114), tick: tradeShipTicks, market: { ...baseState(114).market, shipListings: [listing] } };
    const collected = collectShipSales(state);

    expect(collected.player.gold).toBe(state.player.gold);
    expect(collected.market.shipListings).toHaveLength(0);
    expect(collected.market.sold).toBe(0);
    expect(collected.market.collected).toBe(1);
    expect(collected.mailbox.messages[0].title).toBe("선적 반송");
    expect(collected.mailbox.messages[0].item).toMatchObject({ id: gear.id, setId: "storm", awakened: true, decorationCount: 1 });
    expect(collected.mailbox.messages[0].item?.affixes[0]).toMatchObject({ id: "steady-affix" });
    expect(collected.rewards.history[0]).toMatchObject({ source: "ship", title: "선적 정산" });
  });

  test("collector shipment settlement pays but does not inflate beyond cap", () => {
    const steady = tunedItem("steady-ev", "armor", { defense: 12 });
    const premium = { ...item("premium-ev", "weapon", { power: 80 }), rarity: "Immortal" as const };
    const collector = collectorItem("cosmic-sell");
    const sold = marketShipSettlement(maturedListing("ship-cosmic-1", collector));

    expect(sold.sold).toBe(true);
    expect(sold.payout).toBeGreaterThanOrEqual(marketQuote(collector).shipPrice);
    expect(avgShipPayout(steady)).toBeLessThanOrEqual(marketQuote(steady).instantPrice * 1.08);
    expect(avgShipPayout(collector)).toBeGreaterThan(avgShipPayout(premium));
    expect(avgShipPayout(collector)).toBeLessThanOrEqual(marketQuote(collector).instantPrice * 1.35);
  });

  test("trade ship enforces four slots and eight hour slot cooldown", () => {
    const state = multiEquippedState();
    const full = listPairs(state, [[0, "weapon"], [0, "armor"], [0, "accessory"], [1, "weapon"]]);
    const blocked = listEquippedOnShip(full, 2, "armor");
    const collected = collectShipSales({ ...full, tick: full.tick + tradeShipTicks });
    const cooldownBlocked = listEquippedOnShip(collected, 2, "armor");
    const reopened = listEquippedOnShip({ ...cooldownBlocked, tick: state.tick + tradeShipListingIntervalTicks }, 2, "armor");

    expect(full.market.shipListings).toHaveLength(tradeShipSlots);
    expect(new Set(full.market.shipListings.map((listing) => listing.shipSlot)).size).toBe(tradeShipSlots);
    expect(blocked.market.shipListings).toHaveLength(tradeShipSlots);
    expect(cooldownBlocked.market.shipListings).toHaveLength(0);
    expect(reopened.market.shipListings).toHaveLength(1);
  });

  test("market quote rewards high-rarity collector items", () => {
    const common = { ...item("common-market", "weapon", { power: 12 }), rarity: "Common" as const };
    const cosmic = {
      ...item("cosmic-market", "weapon", { power: 120, critChance: 0.08 }),
      rarity: "Cosmic" as const,
      setId: "storm" as const,
      affixes: [{ id: "cosmic-crit", name: "정밀", stat: "critChance" as const, value: 0.08 }],
    };
    const low = marketQuote(common);
    const high = marketQuote(cosmic);

    expect(high.demand).toBe("collector");
    expect(high.multiplier).toBeGreaterThan(low.multiplier);
    expect(high.shipPrice).toBeGreaterThan(high.instantPrice);
  });

  test("market demand event rotates and boosts matching slots", () => {
    const state = { ...baseState(116), tick: 0 };
    const weapon = { ...item("trend-weapon", "weapon", { power: 30 }), rarity: "Common" as const };
    const armor = { ...item("trend-armor", "armor", { defense: 30 }), rarity: "Common" as const };
    const event = marketDemandEvent(state);
    const nextEvent = marketDemandEvent({ ...state, tick: tradeDemandEventTicks });

    expect(event.slot).toBe("weapon");
    expect(event.nextIn).toBe(tradeDemandEventTicks);
    expect(nextEvent.slot).toBe("armor");
    expect(marketQuoteForState(state, weapon).shipPrice).toBeGreaterThan(marketQuote(weapon).shipPrice);
    expect(marketQuoteForState(state, weapon).shipChance).toBeGreaterThan(marketQuote(weapon).shipChance);
    expect(marketQuoteForState(state, armor).shipPrice).toBe(marketQuote(armor).shipPrice);
  });

  test("market demand history shows current and previous cycles without duplicates", () => {
    const state = { ...baseState(126), tick: tradeDemandEventTicks * 2 + 20 };
    const history = marketDemandHistory(state);
    const early = marketDemandHistory({ ...state, tick: 0 });

    expect(history.map((entry) => entry.slot)).toEqual(["accessory", "armor", "weapon"]);
    expect(history.map((entry) => entry.active)).toEqual([true, false, false]);
    expect(history.map((entry) => entry.startedTick)).toEqual([tradeDemandEventTicks * 2, tradeDemandEventTicks, 0]);
    expect(early).toHaveLength(1);
    expect(early[0]).toMatchObject({ slot: "weapon", active: true, startedTick: 0 });
  });

  test("trade ship persists active demand event for settlement", () => {
    const gear = { ...item("trend-ship", "weapon", { power: 40 }), rarity: "Common" as const };
    const state = { ...equippedState("weapon", gear), tick: 0 };
    const listed = listEquippedOnShip(state, 0, "weapon");
    const listing = listed.market.shipListings[0];
    const quote = marketQuoteForState(state, gear);

    expect(listing.price).toBe(quote.shipPrice);
    expect(listing.trendSlot).toBe("weapon");
    expect(listing.trendChanceBonus).toBeGreaterThan(0);
    expect(marketShipSettlement(listing).chance).toBe(quote.shipChance);
  });

  test("trade ship uses the same demand quote shown by market", () => {
    const gear = { ...item("ship-cosmic", "weapon", { power: 120 }), rarity: "Cosmic" as const };
    const state = { ...equippedState("weapon", gear), tick: 80 };
    const listed = listEquippedOnShip(state, 0, "weapon");

    expect(listed.market.shipListings[0].price).toBe(marketQuoteForState(state, gear).shipPrice);
  });
});

function hasItem(state: SimState, id: string): boolean {
  return state.heroes.some((hero) => Object.values(hero.equipment ?? {}).some((item) => item?.id === id));
}

function equippedState(slot: EquipmentSlot, gear: Item): SimState {
  const state = baseState(92);
  const heroes = state.heroes.map((hero, i) => (i === 0 ? { ...hero, equipment: { [slot]: gear } } : hero));
  return { ...state, heroes, player: { ...state.player, equipment: { [slot]: gear } } };
}

function multiEquippedState(): SimState {
  const state = baseState(93);
  const heroes = state.heroes.map((hero, index) => ({
    ...hero,
    equipment: {
      weapon: item(`ship-weapon-${index}`, "weapon", { power: 10 + index }),
      armor: item(`ship-armor-${index}`, "armor", { defense: 9 + index }),
      accessory: item(`ship-accessory-${index}`, "accessory", { power: 4 + index }),
    },
  }));
  return { ...state, tick: 100, heroes, player: { ...state.player, equipment: heroes[0].equipment } };
}

function listPairs(state: SimState, pairs: Array<[number, EquipmentSlot]>): SimState {
  return pairs.reduce((next, [hero, slot]) => listEquippedOnShip(next, hero, slot), state);
}

function withMarketItem(state: SimState, rarity: Item["rarity"]): SimState {
  const listing = { ...state.market.listings[0], item: { ...item("market-arcana", "weapon", { power: 1 }), rarity } };
  return { ...state, market: { ...state.market, listings: [listing, ...state.market.listings.slice(1)] } };
}

function item(id: string, slot: EquipmentSlot, stats: ItemStats): Item {
  const type = slot === "weapon" ? "sword" : slot === "armor" ? "body" : "ring";
  return { id, name: id, slot, type, rarity: "희귀", level: 5, power: 10, stats, affixes: [] };
}

function tunedItem(id: string, slot: EquipmentSlot, stats: ItemStats): Item {
  return { ...item(id, slot, stats), rarity: "Common", setId: "storm", awakened: true, decorationCount: 1, affixes: [{ id: "steady-affix", name: "정밀", stat: "defense", value: 2 }] };
}

function collectorItem(id: string): Item {
  return { ...item(id, "weapon", { power: 120, critChance: 0.08 }), rarity: "Cosmic", level: 50, power: 120, setId: "storm", awakened: true, affixes: [{ id: "cosmic-crit", name: "정밀", stat: "critChance", value: 0.08 }] };
}

function maturedListing(id: string, gear: Item) {
  return { id, item: gear, price: marketQuote(gear).shipPrice, seller: "player" as const, listedTick: 0, readyTick: tradeShipTicks, shipSlot: 0 };
}

function avgShipPayout(gear: Item): number {
  const total = Array.from({ length: 10_000 }, (_, index) => marketShipSettlement(maturedListing(`ship-${gear.id}-${index}`, gear)).payout).reduce((sum, price) => sum + price, 0);
  return total / 10_000;
}
