import { recordObtainedItem } from "./achievements";
import { bossLootTarget } from "../data/bosses";
import { eliteAffixById } from "../data/eliteAffixes";
import { rarityRank } from "../data/items";
import { withPrimary } from "./heroes";
import { autoEquipBest, makeItem, makeItemAtLeastRarity, partyMagicFind } from "./items";
import { enemyStatAt, gainExp, initialProgress, isBossDue, progressLevel } from "./progression";
import { supporterRewardBonus } from "./pets";
import { chestProvenance, withItemProvenance } from "./provenance";
import { addRewardLog, goldReward, itemReward } from "./reward_log";
import { runeSystemBonus } from "./runes";
import { stashUnequippedItem } from "./stash";
import type { Entity, ItemRarity, RewardLogEntry, RewardState, SimState } from "./types";

type ChestKind = "normal" | "boss" | "actBoss";
type AutoChestKind = "normal" | "boss";

const normalAutoCooldownTicks = 30 * 90;
const bossAutoCooldownTicks = 30 * 180;
const normalAutoBatchSize = 5;

export function initialRewards(): RewardState {
  return normalizeRewards();
}

export function normalizeRewards(value?: Partial<RewardState>): RewardState {
  const normalChests = whole(value?.normalChests ?? value?.chests);
  const bossChests = whole(value?.bossChests);
  const actBossChests = whole(value?.actBossChests);
  const normalOpened = whole(value?.normalOpened ?? value?.opened);
  const bossOpened = whole(value?.bossOpened);
  const actBossOpened = whole(value?.actBossOpened);
  return {
    chests: normalChests + bossChests + actBossChests,
    normalChests,
    bossChests,
    actBossChests,
    autoOpenNormal: flag(value?.autoOpenNormal),
    autoOpenBoss: flag(value?.autoOpenBoss),
    autoNormalReadyTick: whole(value?.autoNormalReadyTick),
    autoBossReadyTick: whole(value?.autoBossReadyTick),
    autoOpened: whole(value?.autoOpened),
    opened: normalOpened + bossOpened + actBossOpened,
    normalOpened,
    bossOpened,
    actBossOpened,
    chestGold: whole(value?.chestGold),
    chestProgress: fractional(value?.chestProgress),
    bossPity: whole(value?.bossPity),
    offlineClaims: whole(value?.offlineClaims),
    offlineGold: whole(value?.offlineGold),
    offlineExp: whole(value?.offlineExp),
    lastClaimTick: whole(value?.lastClaimTick),
    history: normalizeHistory(value?.history),
  };
}

export function recordRewardDrops(rewards: RewardState | undefined, dead: Entity[], state: SimState): RewardState {
  const next = normalizeRewards(rewards);
  const bonus = runeSystemBonus(state.runes);
  const bosses = dead.filter((enemy) => enemy.boss).length;
  const actBosses = dead.filter((enemy) => enemy.boss && isActBoss(state)).length;
  const regularBosses = Math.max(0, bosses - actBosses);
  const bossProgress = regularBosses * bossChestRate(bonus) + actBosses * actBossChestRate(bonus);
  const chestBonus = bonus.chestChance + supporterRewardBonus(state.pets).commonChest;
  const normalProgress = dead.reduce((sum, enemy) => sum + eliteChestWeight(enemy), 0) * chestBonus;
  const progress = next.chestProgress + normalProgress + bossProgress;
  const gained = Math.floor(progress);
  const actBossChests = Math.min(gained, actBosses);
  const bossChests = Math.min(gained - actBossChests, bosses - actBosses);
  const normalChests = gained - bossChests - actBossChests;
  return addChests(next, normalChests, bossChests, actBossChests, progress - gained);
}

export function openRewardChest(state: SimState): SimState {
  return openChest(state);
}

export function toggleAutoOpenChest(state: SimState, kind: AutoChestKind): SimState {
  const rewards = normalizeRewards(state.rewards);
  const patch = kind === "normal" ? { autoOpenNormal: !rewards.autoOpenNormal } : { autoOpenBoss: !rewards.autoOpenBoss };
  return { ...state, rewards: { ...rewards, ...patch } };
}

export function processAutoOpenChests(state: SimState): SimState {
  const normalized = { ...state, rewards: normalizeRewards(state.rewards) };
  return autoOpenBoss(autoOpenNormal(normalized));
}

function openChest(state: SimState, preferred?: ChestKind): SimState {
  const rewards = normalizeRewards(state.rewards);
  const kind = preferred ?? nextChestKind(rewards);
  if (!hasChestKind(rewards, kind)) return { ...state, rewards };
  const value = chestValue(state, kind);
  const item = chestItem(state, kind, rewards);
  const player = gainExp({ ...state.player, gold: state.player.gold + value.gold }, value.exp);
  const heroes = autoEquipBest(state.heroes, item);
  const equipped = withPrimary({ ...state, player, heroes });
  const stashed = stashUnequippedItem(equipped, item);
  const awarded = recordObtainedItem(stashed, item);
  const opened = { ...awarded, rewards: openTypedChest(rewards, value.gold, kind, item.rarity) };
  return addRewardLog(opened, itemReward("chest", chestTitle(kind), item, value.gold));
}

function autoOpenNormal(state: SimState): SimState {
  const rewards = normalizeRewards(state.rewards);
  if (!canAutoNormal(state, rewards)) return { ...state, rewards };
  const limit = Math.min(normalAutoBatchSize, rewards.normalChests);
  const opened = openChestBatch({ ...state, rewards }, "normal", limit);
  return markAutoOpened(opened.state, "normal", state.tick + normalAutoCooldownTicks, opened.count);
}

function autoOpenBoss(state: SimState): SimState {
  const rewards = normalizeRewards(state.rewards);
  if (!canAutoBoss(state, rewards)) return { ...state, rewards };
  const kind = rewards.actBossChests > 0 ? "actBoss" : "boss";
  const opened = openChest({ ...state, rewards }, kind);
  return markAutoOpened(opened, "boss", state.tick + bossAutoCooldownTicks);
}

function openChestBatch(state: SimState, kind: ChestKind, limit: number): { state: SimState; count: number } {
  let next = state;
  let count = 0;
  for (let index = 0; index < limit; index += 1) {
    const rewards = normalizeRewards(next.rewards);
    if (!hasChestKind(rewards, kind)) break;
    next = openChest({ ...next, rewards }, kind);
    count += 1;
  }
  return { state: next, count };
}

function canAutoNormal(state: SimState, rewards: RewardState): boolean {
  return runeSystemBonus(state.runes).autoNormalChest > 0 && rewards.autoOpenNormal && rewards.normalChests > 0 && state.tick >= rewards.autoNormalReadyTick;
}

function canAutoBoss(state: SimState, rewards: RewardState): boolean {
  const count = rewards.bossChests + rewards.actBossChests;
  return runeSystemBonus(state.runes).autoBossChest > 0 && rewards.autoOpenBoss && count > 0 && state.tick >= rewards.autoBossReadyTick;
}

function markAutoOpened(state: SimState, kind: AutoChestKind, readyTick: number, count = 1): SimState {
  const rewards = normalizeRewards(state.rewards);
  const patch = kind === "normal" ? { autoNormalReadyTick: readyTick } : { autoBossReadyTick: readyTick };
  return { ...state, rewards: { ...rewards, ...patch, autoOpened: rewards.autoOpened + count } };
}

export function hasPendingActBossChest(state: Pick<SimState, "progress" | "rewards">): boolean {
  const progress = state.progress ?? initialProgress();
  return progress.stage === 10 && isBossDue(progress) && (state.rewards?.actBossChests ?? 0) > 0;
}

export function claimOfflineRewards(state: SimState): SimState {
  const rewards = normalizeRewards(state.rewards);
  const bonus = runeSystemBonus(state.runes).offlineRate;
  const ticks = Math.max(0, state.tick - rewards.lastClaimTick);
  if (bonus <= 0 || ticks < 30) return { ...state, rewards: { ...rewards, lastClaimTick: state.tick } };
  const value = offlineValue(state, ticks, bonus);
  const player = gainExp({ ...state.player, gold: state.player.gold + value.gold }, value.exp);
  const claimed = { ...state, player, rewards: { ...rewards, offlineClaims: rewards.offlineClaims + 1, offlineGold: rewards.offlineGold + value.gold, offlineExp: rewards.offlineExp + value.exp, lastClaimTick: state.tick } };
  return addRewardLog(claimed, goldReward("offline", "오프라인 수령", value.gold, `${value.gold}G · EXP ${value.exp}`));
}

function chestValue(state: SimState, kind: ChestKind): { gold: number; exp: number } {
  const stats = enemyStatAt(progressLevel(state.progress, state.player.level));
  const mult = chestMultiplier(kind);
  return { gold: Math.floor(stats.gold * mult.gold), exp: withSupporterExp(state, stats.exp * mult.exp) };
}

function chestItem(state: SimState, kind: ChestKind, rewards: RewardState) {
  const luck = runeSystemBonus(state.runes).rarityLuck;
  const firstSword = isWarriorFirstReward(state, rewards);
  const target = firstSword ? undefined : chestTarget(state, kind);
  const slot = firstSword ? "weapon" : target?.slot;
  const types = firstSword ? (["sword"] as const) : undefined;
  const threat = chestThreat(state, kind);
  const magicFind = partyMagicFind(state.heroes) + chestLuck(kind) + luck;
  const floor = chestRarityFloor(state.progress, kind, rewards.bossPity);
  const item = floor
    ? makeItemAtLeastRarity(state.rng, threat, floor, magicFind, slot, types ?? target?.types)
    : makeItem(state.rng, threat, magicFind, slot, types ?? target?.types);
  return withItemProvenance(item, chestProvenance(state.progress, kind));
}

function chestTarget(state: SimState, kind: ChestKind) {
  return kind === "normal" ? undefined : bossLootTarget(state.progress);
}

function isWarriorFirstReward(state: SimState, rewards: RewardState): boolean {
  return rewards.opened === 0 && state.heroes[0]?.cls === "warrior";
}

function chestThreat(state: SimState, kind: ChestKind): number {
  const base = progressLevel(state.progress, state.player.level);
  return base + (kind === "actBoss" ? 5 : kind === "boss" ? 2 : 1);
}

function chestLuck(kind: ChestKind): number {
  if (kind === "actBoss") return 0.08;
  return kind === "boss" ? 0.04 : 0.01;
}

export function bossPityProgress(pity: number): { progress: number; total: number } {
  const safe = whole(pity);
  const total = safe < 6 ? 6 : safe < 12 ? 12 : safe < 20 ? 20 : 30;
  return { progress: Math.min(safe, total), total };
}

export function bossPityFloor(pity: number): ItemRarity | undefined {
  const safe = whole(pity);
  if (safe >= 30) return "Divine";
  if (safe >= 20) return "Celestial";
  if (safe >= 12) return "Beyond";
  if (safe >= 6) return "Arcana";
  return undefined;
}

function chestRarityFloor(progress: SimState["progress"], kind: ChestKind, pity: number): ItemRarity | undefined {
  if (kind === "normal") return undefined;
  const index = Math.max(0, Math.min(3, Math.floor(progress.difficulty) - 1));
  const bossFloors: Array<ItemRarity | undefined> = [undefined, "Rare", "Legendary", "Immortal"];
  const actBossFloors: ItemRarity[] = ["Rare", "Legendary", "Immortal", "Arcana"];
  return highestRarity(kind === "actBoss" ? actBossFloors[index] : bossFloors[index], bossPityFloor(pity));
}

function chestMultiplier(kind: ChestKind): { gold: number; exp: number } {
  if (kind === "actBoss") return { gold: 2.2, exp: 1.7 };
  return kind === "boss" ? { gold: 1.35, exp: 1.05 } : { gold: 0.9, exp: 0.8 };
}

function chestTitle(kind: ChestKind): string {
  if (kind === "actBoss") return "Act 보스 상자";
  return kind === "boss" ? "보스 상자" : "일반 상자";
}

function offlineValue(state: SimState, ticks: number, rate: number): { gold: number; exp: number } {
  const stats = enemyStatAt(progressLevel(state.progress, state.player.level));
  const minutes = Math.max(1, Math.floor(ticks / (30 * 60)));
  const tuned = stats.gold * minutes * rate * offlineEfficiency(state);
  return { gold: Math.floor(tuned), exp: withSupporterExp(state, stats.exp * minutes * rate * 0.22) };
}

function bossChestRate(bonus: ReturnType<typeof runeSystemBonus>): number {
  return 0.75 + bonus.chestChance * 0.8 + bonus.bossReward * 0.2;
}

function actBossChestRate(bonus: ReturnType<typeof runeSystemBonus>): number {
  return 1 + bonus.bossReward * 0.4;
}

function offlineEfficiency(state: SimState): number {
  return isBossDue(state.progress) ? 0.2 : 0.28;
}

function withSupporterExp(state: SimState, value: number): number {
  return Math.floor(value * (1 + supporterRewardBonus(state.pets).exp));
}

function addChests(rewards: RewardState, normal: number, boss: number, actBoss: number, progress: number): RewardState {
  return {
    ...rewards,
    chests: rewards.chests + normal + boss + actBoss,
    normalChests: rewards.normalChests + normal,
    bossChests: rewards.bossChests + boss,
    actBossChests: rewards.actBossChests + actBoss,
    chestProgress: Number(progress.toFixed(3)),
  };
}

function openTypedChest(rewards: RewardState, gold: number, kind: ChestKind, rarity: ItemRarity): RewardState {
  const actBoss = kind === "actBoss";
  const boss = kind === "boss";
  return {
    ...rewards,
    chests: rewards.chests - 1,
    actBossChests: Math.max(0, rewards.actBossChests - (actBoss ? 1 : 0)),
    bossChests: Math.max(0, rewards.bossChests - (boss ? 1 : 0)),
    normalChests: Math.max(0, rewards.normalChests - (boss || actBoss ? 0 : 1)),
    opened: rewards.opened + 1,
    bossOpened: rewards.bossOpened + (boss ? 1 : 0),
    actBossOpened: rewards.actBossOpened + (actBoss ? 1 : 0),
    normalOpened: rewards.normalOpened + (boss || actBoss ? 0 : 1),
    chestGold: rewards.chestGold + gold,
    bossPity: nextBossPity(rewards.bossPity, kind, rarity),
  };
}

function highestRarity(left?: ItemRarity, right?: ItemRarity): ItemRarity | undefined {
  if (!left) return right;
  if (!right) return left;
  return rarityRank(left) >= rarityRank(right) ? left : right;
}

function nextBossPity(current: number, kind: ChestKind, rarity: ItemRarity): number {
  if (kind === "normal") return whole(current);
  if (rarityRank(rarity) >= rarityRank("Beyond")) return 0;
  return Math.min(30, whole(current) + 1);
}

function nextChestKind(rewards: RewardState): ChestKind {
  if (rewards.actBossChests > 0) return "actBoss";
  return rewards.bossChests > 0 ? "boss" : "normal";
}

function hasChestKind(rewards: RewardState, kind: ChestKind): boolean {
  if (kind === "actBoss") return rewards.actBossChests > 0;
  return kind === "boss" ? rewards.bossChests > 0 : rewards.normalChests > 0;
}

function normalizeHistory(history?: RewardLogEntry[]): RewardLogEntry[] {
  return (Array.isArray(history) ? history : []).filter(isLog).slice(0, 8).map((entry) => ({ ...entry }));
}

function isLog(entry: RewardLogEntry): boolean {
  return Boolean(entry?.id && entry.source && entry.title && entry.detail);
}

function isActBoss(state: SimState): boolean {
  return state.progress.stage === 10;
}

function eliteChestWeight(enemy: Entity): number {
  const affix = eliteAffixById(enemy.eliteAffix);
  return enemy.boss ? 1 : 1 + (affix?.dropFindBonus ?? 0) * 2;
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}

function flag(value: unknown): boolean {
  return value === true;
}

function fractional(value: unknown): number {
  const safe = Math.max(0, Number(value) || 0);
  return Number((safe - Math.floor(safe)).toFixed(3));
}
