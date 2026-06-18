import { addMailboxItem } from "./mailbox";
import { itemScore, makeItem, normalizeItem } from "./items";
import { normalizeParty } from "./heroes";
import { addRewardLog, goldReward, itemReward } from "./reward_log";
import { marketProvenance, withItemProvenance } from "./provenance";
import { rarityRank } from "../data/items";
import type { EquipmentSlot, HeroEntity, Item, MarketListing, MarketState, SimState } from "./types";

const MARKET_OFFERS = 4;
export const tradeShipTicks = 30 * 120;
export const tradeShipSlots = 4;
export const tradeShipListingIntervalTicks = 8 * 60 * 60 * 30;
export const tradeDemandEventTicks = 30 * 60 * 30;
export type MarketDemand = "steady" | "premium" | "hot" | "collector";
export type MarketQuote = { demand: MarketDemand; multiplier: number; buyPrice: number; instantPrice: number; shipPrice: number; shipChance: number };
export type MarketDemandEvent = { slot: EquipmentSlot; multiplierBonus: number; chanceBonus: number; nextIn: number; cycle: number };
export type MarketDemandHistoryEntry = MarketDemandEvent & { active: boolean; startedTick: number };
export type ShipSettlement = { sold: boolean; returned: boolean; payout: number; chance: number; roll: number; bonus: number };

export function initialMarket(): MarketState {
  return { listings: [], shipListings: [], shipSlotReadyTicks: emptyShipSlots(), bought: 0, sold: 0, listed: 0, collected: 0, refreshed: 0 };
}

export function normalizeMarket(value?: Partial<MarketState>): MarketState {
  const shipListings = normalizeShipListings(value?.shipListings);
  return {
    listings: normalizeListings(value?.listings),
    shipListings,
    shipSlotReadyTicks: normalizeShipReadyTicks(value?.shipSlotReadyTicks),
    bought: whole(value?.bought),
    sold: whole(value?.sold),
    listed: whole(value?.listed),
    collected: whole(value?.collected),
    refreshed: whole(value?.refreshed),
  };
}

export function refreshMarket(state: SimState): SimState {
  const listings = Array.from({ length: MARKET_OFFERS }, (_, index) => guildListing(state, index));
  const market = normalizeMarket(state.market);
  return { ...state, market: { ...market, listings, refreshed: market.refreshed + 1 } };
}

export function buyMarketListing(state: SimState, id: unknown): SimState {
  const market = normalizeMarket(state.market);
  const listing = market.listings.find((item) => item.id === id);
  if (!listing || state.player.gold < listing.price) return { ...state, market };
  const listings = market.listings.filter((item) => item.id !== id);
  const player = { ...state.player, gold: state.player.gold - listing.price };
  const next = { ...state, player, market: { ...market, listings, bought: market.bought + 1 } };
  const mailed = addMailboxItem(next, "거래소 구매품", listing.item);
  return addRewardLog(mailed, itemReward("market", "거래소 구매", listing.item, -listing.price));
}

export function sellEquippedToMarket(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const slot = safeSlot(rawSlot);
  const hero = state.heroes[safeHeroIndex(state, heroIndex)];
  const item = slot ? hero?.equipment?.[slot] : undefined;
  if (!slot || !item) return { ...state, market: normalizeMarket(state.market) };
  const price = sellPrice(state, item);
  const heroes = equipAt(state.heroes, heroIndex, slot, undefined);
  const player = { ...state.player, gold: state.player.gold + price };
  const market = normalizeMarket(state.market);
  const sold = { ...state, player, heroes, market: { ...market, sold: market.sold + 1 } };
  return normalizeParty(addRewardLog(sold, itemReward("market", "즉시 판매", item, price)));
}

export function listEquippedOnShip(state: SimState, heroIndex: number, rawSlot: unknown): SimState {
  const slot = safeSlot(rawSlot);
  const hero = state.heroes[safeHeroIndex(state, heroIndex)];
  const item = slot ? hero?.equipment?.[slot] : undefined;
  if (!slot || !item || !canListItemOnShip(state)) return { ...state, market: normalizeMarket(state.market) };
  const heroes = equipAt(state.heroes, heroIndex, slot, undefined);
  return listItemOnShip({ ...state, heroes }, item);
}

export function canListItemOnShip(state: SimState): boolean {
  return availableShipSlot(normalizeMarket(state.market), state.tick) >= 0;
}

export function listItemOnShip(state: SimState, item: Item): SimState {
  const market = normalizeMarket(state.market);
  const shipSlot = availableShipSlot(market, state.tick);
  if (shipSlot < 0) return { ...state, market };
  const listing = playerListing(state, item, shipSlot);
  const listed = { ...state, market: listOnShip(market, listing, shipSlot, state.tick) };
  return normalizeParty(addRewardLog(listed, itemReward("ship", "선적 등록", item, listing.price)));
}

export function collectShipSales(state: SimState): SimState {
  const market = normalizeMarket(state.market);
  const ready = market.shipListings.filter((listing) => (listing.readyTick ?? 0) <= state.tick);
  if (ready.length === 0) return { ...state, market };
  const shipListings = market.shipListings.filter((listing) => !ready.includes(listing));
  const settlements = ready.map((listing) => ({ listing, result: marketShipSettlement(listing) }));
  const sold = settlements.filter((item) => item.result.sold);
  const returns = settlements.filter((item) => item.result.returned);
  const gold = sold.reduce((sum, item) => sum + item.result.payout, 0);
  const player = { ...state.player, gold: state.player.gold + gold };
  const base = { ...state, player, market: { ...market, shipListings, sold: market.sold + sold.length, collected: market.collected + ready.length } };
  const returned = returns.reduce((next, item) => addMailboxItem(next, "선적 반송", item.listing.item), base);
  return addRewardLog(returned, goldReward("ship", "선적 정산", gold, shipSettlementDetail(sold.length, returns.length, gold)));
}

export function marketQuote(item: Item): MarketQuote {
  const score = Math.max(1, itemScore(item));
  const multiplier = demandMultiplier(item);
  const instantPrice = Math.max(20, Math.round(score * 2 * multiplier));
  const shipPrice = Math.max(instantPrice + 5, Math.round(score * 2.15 * (multiplier + 0.03)));
  const buyPrice = Math.max(35, Math.round(score * 3 * (multiplier + 0.05)));
  const demand = demandTier(item, multiplier);
  return { demand, multiplier, buyPrice, instantPrice, shipPrice, shipChance: shipChance(demand) };
}

export function marketDemandEvent(value: Pick<SimState, "tick"> | number): MarketDemandEvent {
  const tick = typeof value === "number" ? value : value.tick;
  const cycle = Math.floor(Math.max(0, tick) / tradeDemandEventTicks);
  const slots: EquipmentSlot[] = ["weapon", "armor", "accessory"];
  const nextIn = tradeDemandEventTicks - (Math.max(0, tick) % tradeDemandEventTicks);
  return { slot: slots[cycle % slots.length], multiplierBonus: 0.18, chanceBonus: 0.1, nextIn, cycle };
}

export function marketDemandHistory(value: Pick<SimState, "tick"> | number, count = 3): MarketDemandHistoryEntry[] {
  const tick = typeof value === "number" ? value : value.tick;
  const current = marketDemandEvent(tick);
  const size = Math.min(current.cycle + 1, Math.max(1, Math.min(5, Math.floor(count) || 3)));
  return Array.from({ length: size }, (_, index) => demandHistoryEntry(current.cycle - index, current.cycle));
}

export function marketQuoteForState(state: Pick<SimState, "tick">, item: Item): MarketQuote {
  return applyDemandEvent(marketQuote(item), item, marketDemandEvent(state));
}

export function marketShipSettlement(listing: MarketListing): ShipSettlement {
  const quote = marketQuoteForListing(listing);
  const roll = settlementRoll(listing, "sale");
  const sold = roll < quote.shipChance;
  const bonus = sold ? shipBonus(listing, quote) : 0;
  return { sold, returned: !sold, payout: sold ? listing.price + bonus : 0, chance: quote.shipChance, roll, bonus };
}

function guildListing(state: SimState, index: number): MarketListing {
  const raw = makeItem(state.rng, state.player.level + state.progress.bossKills + index + 3, 0.12);
  const item = withItemProvenance(raw, marketProvenance(state.progress));
  return { id: `market-${state.tick}-${state.market.refreshed}-${index}`, item, price: buyPrice(state, item), seller: "guild" };
}

function playerListing(state: SimState, item: Item, shipSlot: number): MarketListing {
  const trend = marketDemandEvent(state);
  const quote = marketQuoteForState(state, item);
  return { id: `ship-${state.tick}-${state.market.listed}`, item, price: quote.shipPrice, seller: "player", listedTick: state.tick, readyTick: state.tick + tradeShipTicks, shipSlot, ...listingTrend(item, trend) };
}

function listOnShip(market: MarketState, listing: MarketListing, shipSlot: number, tick: number): MarketState {
  const shipSlotReadyTicks = market.shipSlotReadyTicks.map((ready, index) => (index === shipSlot ? tick + tradeShipListingIntervalTicks : ready));
  return { ...market, listed: market.listed + 1, shipSlotReadyTicks, shipListings: [...market.shipListings, listing] };
}

function availableShipSlot(market: MarketState, tick: number): number {
  const occupied = new Set(market.shipListings.map((listing) => listing.shipSlot).filter((slot) => slot !== undefined));
  return market.shipSlotReadyTicks.findIndex((ready, index) => ready <= tick && !occupied.has(index));
}

function buyPrice(state: Pick<SimState, "tick">, item: Item): number {
  return marketQuoteForState(state, item).buyPrice;
}

function sellPrice(state: SimState, item: Item): number {
  return marketQuoteForState(state, item).instantPrice;
}

function demandMultiplier(item: Item): number {
  const rank = rarityRank(item.rarity);
  const rarity = rank >= 9 ? 1.15 : rank >= 8 ? 0.9 : rank >= 6 ? 0.58 : rank >= 4 ? 0.28 : 0;
  const affix = Math.min(0.24, item.affixes.length * 0.04);
  const set = item.setId ? 0.18 : 0;
  const tuned = item.awakened || item.decorationCount || item.engravingCount || item.inscriptionCount ? 0.12 : 0;
  return Math.round((1 + rarity + affix + set + tuned) * 100) / 100;
}

function applyDemandEvent(quote: MarketQuote, item: Item, event: MarketDemandEvent): MarketQuote {
  if (item.slot !== event.slot) return quote;
  const multiplier = Math.round((quote.multiplier + event.multiplierBonus) * 100) / 100;
  return {
    ...quote,
    multiplier,
    instantPrice: Math.round(quote.instantPrice * (1 + event.multiplierBonus)),
    shipPrice: Math.round(quote.shipPrice * (1 + event.multiplierBonus)),
    buyPrice: Math.round(quote.buyPrice * (1 + event.multiplierBonus)),
    shipChance: Math.min(0.9, Math.round((quote.shipChance + event.chanceBonus) * 100) / 100),
  };
}

function demandHistoryEntry(cycle: number, currentCycle: number): MarketDemandHistoryEntry {
  const safeCycle = Math.max(0, cycle);
  return {
    ...marketDemandEvent(safeCycle * tradeDemandEventTicks),
    active: safeCycle === currentCycle,
    startedTick: safeCycle * tradeDemandEventTicks,
  };
}

function listingTrend(item: Item, event: MarketDemandEvent): Partial<MarketListing> {
  if (item.slot !== event.slot) return {};
  return { trendSlot: event.slot, trendChanceBonus: event.chanceBonus, trendMultiplierBonus: event.multiplierBonus };
}

export function marketQuoteForListing(listing: MarketListing): MarketQuote {
  const quote = marketQuote(listing.item);
  if (listing.trendSlot !== listing.item.slot) return quote;
  const event = { slot: listing.trendSlot, chanceBonus: listing.trendChanceBonus ?? 0, multiplierBonus: listing.trendMultiplierBonus ?? 0, nextIn: 0, cycle: 0 };
  return applyDemandEvent(quote, listing.item, event);
}

function demandTier(item: Item, multiplier: number): MarketDemand {
  const rank = rarityRank(item.rarity);
  if (rank >= 9 || multiplier >= 2.1) return "collector";
  if (rank >= 7 || multiplier >= 1.75) return "hot";
  if (rank >= 4 || multiplier >= 1.35) return "premium";
  return "steady";
}

function shipChance(demand: MarketDemand): number {
  if (demand === "collector") return 0.62;
  if (demand === "hot") return 0.42;
  if (demand === "premium") return 0.24;
  return 0.1;
}

function shipBonus(listing: MarketListing, quote: MarketQuote): number {
  const premium = Math.max(0, listing.price - quote.instantPrice);
  if (quote.demand === "collector" && settlementRoll(listing, "bonus") < 0.2) return Math.round(premium * 0.15);
  if (quote.demand === "hot" && settlementRoll(listing, "bonus") < 0.08) return Math.round(premium * 0.08);
  return 0;
}

function settlementRoll(listing: MarketListing, salt: string): number {
  const key = `${salt}|${listing.id}|${listing.item.id}|${listing.listedTick ?? 0}|${listing.readyTick ?? 0}|${listing.price}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  return (hash >>> 0) / 4294967295;
}

function shipSettlementDetail(sold: number, returned: number, gold: number): string {
  return `판매 ${sold}건 · 반송 ${returned}건 · ${gold}G`;
}

function equipAt(heroes: HeroEntity[], index: number, slot: EquipmentSlot, item?: Item): HeroEntity[] {
  return heroes.map((hero, i) => (i === safeIndex(heroes, index) ? { ...hero, equipment: { ...hero.equipment, [slot]: item } } : hero));
}

function safeHeroIndex(state: SimState, index: number): number {
  return safeIndex(state.heroes, index);
}

function safeIndex(items: unknown[], index: number): number {
  return Math.min(Math.max(0, Math.floor(index || 0)), Math.max(0, items.length - 1));
}

function safeSlot(value: unknown): EquipmentSlot | undefined {
  return value === "weapon" || value === "armor" || value === "accessory" ? value : undefined;
}

function cloneListing(listing: MarketListing): MarketListing | undefined {
  const item = normalizeItem(listing.item);
  const price = whole(listing.price);
  if (!item || price <= 0) return undefined;
  return { ...listing, item, price };
}

function normalizeShipListings(listings?: MarketListing[]): MarketListing[] {
  return normalizeListings(listings).map((listing, index) => ({ ...listing, shipSlot: shipSlot(listing.shipSlot, index) }));
}

function normalizeListings(listings?: MarketListing[]): MarketListing[] {
  return (listings ?? []).map(cloneListing).filter((listing): listing is MarketListing => Boolean(listing));
}

function normalizeShipReadyTicks(values?: number[]): number[] {
  return emptyShipSlots().map((_, index) => whole(values?.[index]));
}

function emptyShipSlots(): number[] {
  return Array.from({ length: tradeShipSlots }, () => 0);
}

function shipSlot(value: unknown, fallback: number): number {
  if (value === undefined || value === null) return fallback % tradeShipSlots;
  const slot = whole(value);
  return slot < tradeShipSlots ? slot : fallback % tradeShipSlots;
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
