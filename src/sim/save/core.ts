import { normalizeAchievements } from "../achievements";
import { normalizeAudio } from "../audio";
import { normalizeBuildPresets } from "../buildPresets";
import { normalizeMarket } from "../market";
import { normalizeMailbox } from "../mailbox";
import { normalizeManualCombat } from "../manual";
import { normalizeStash } from "../stash";
import { normalizePets } from "../pets";
import { normalizePortal } from "../portal";
import { restoreRng } from "../rng";
import { normalizeParty } from "../heroes";
import { normalizeProgress } from "../progression";
import { normalizeRewards } from "../rewards";
import { normalizeRoster } from "../roster";
import { normalizeRunes, runeSystemBonus } from "../runes";
import { normalizeSkillTactics } from "../skillTactics";
import { normalizeCube } from "../cube";
import { normalizeIntegrity, type IntegrityReport } from "../integrity";
import { normalizeItem } from "../items";
import { isDead } from "../combat";
import { withBossMetadata } from "../spawn";
import type { Entity, Equipment, HeroEntity, Item, PlayerEntity, SerializedSimState, SimState, Store } from "../types";

export const currentSaveVersion = 38;
export const saveKey = "save";
export const brokenSaveBackupKey = `${saveKey}.broken-backup`;
export const balanceResetBackupKey = `${saveKey}.balance-reset-backup`;
const runawayGold = 500_000;
const runawayLevel = 120;
const runawayHp = 100_000;

export type SaveFile = {
  version: number;
  state: SerializedSimState;
};

export function serialize(state: SimState): string {
  return JSON.stringify({ version: currentSaveVersion, state: plainState(state) });
}

export function deserialize(json: string): SimState {
  const parsed = JSON.parse(json) as Partial<SaveFile>;
  return migrate(parsed.state, parsed.version);
}

export function migrate(obj: unknown, version = 0): SimState {
  if (version > currentSaveVersion) throw new Error("Unsupported save version");
  const state = obj as Partial<SerializedSimState> | undefined;
  if (!state?.player || !Array.isArray(state.enemies)) throw new Error("Invalid save");
  const calls = Math.max(0, Math.floor(state.rngCalls ?? 0));
  const progress = normalizeProgress(state.progress);
  const integrity = normalizeIntegrity(state.integrity, integrityReport(state, version));
  const runes = normalizeRunes(state.runes);
  const roster = normalizeRoster(state.roster, runeSystemBonus(runes).partySize);
  const restored = {
    ...state,
    version: currentSaveVersion,
    tick: Math.max(0, Math.floor(state.tick ?? 0)),
    rngSeed: state.rngSeed ?? 0,
    rng: restoreRng(state.rngSeed ?? 0, calls),
    heroes: Array.isArray(state.heroes) ? state.heroes.map(cloneHero) : [],
    enemies: state.enemies.filter((enemy) => !isDead(enemy)).map((enemy) => withBossMetadata(cloneEnemy(enemy), progress)),
    nextEnemyId: Math.max(1, Math.floor(state.nextEnemyId ?? 1)),
    progress,
    roster,
    runes,
    skillTactics: normalizeSkillTactics(state.skillTactics),
    cube: normalizeCube(state.cube),
    rewards: normalizeRewards(state.rewards),
    achievements: normalizeAchievements(state.achievements),
    market: normalizeMarket(state.market),
    pets: normalizePets(state.pets),
    portal: normalizePortal(state.portal),
    mailbox: normalizeMailbox(state.mailbox),
    audio: normalizeAudio(state.audio),
    manual: normalizeManualCombat(state.manual),
    stash: normalizeStash(state.stash),
    buildPresets: normalizeBuildPresets(state.buildPresets),
    integrity,
  } as SimState;
  return normalizeParty(migrateHeldChests(restored, version));
}

export function saveToStore(state: SimState, store: Store, key = saveKey): void {
  store.setItem(key, serialize(state));
}

export function loadFromStore(store: Store, fallback: SimState, key = saveKey): SimState {
  const raw = store.getItem(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveFile>;
    if (isRunawayPreviousBalance(parsed)) {
      preserveBalanceResetSave(raw, store);
      return fallback;
    }
    return migrate(parsed.state, parsed.version);
  } catch {
    preserveBrokenSave(raw, store);
    return fallback;
  }
}

function plainState(state: SimState): SerializedSimState {
  const runes = normalizeRunes(state.runes);
  const roster = normalizeRoster(state.roster, runeSystemBonus(runes).partySize);
  return {
    version: state.version,
    tick: state.tick,
    rngSeed: state.rngSeed,
    rngCalls: state.rng.calls,
    player: clonePlayer(state.player),
    heroes: state.heroes.map(cloneHero),
    enemies: state.enemies.map(cloneEntity),
    nextEnemyId: state.nextEnemyId,
    progress: normalizeProgress(state.progress),
    roster,
    runes,
    skillTactics: normalizeSkillTactics(state.skillTactics),
    cube: normalizeCube(state.cube),
    rewards: normalizeRewards(state.rewards),
    achievements: normalizeAchievements(state.achievements),
    market: normalizeMarket(state.market),
    pets: normalizePets(state.pets),
    portal: normalizePortal(state.portal),
    mailbox: normalizeMailbox(state.mailbox),
    audio: normalizeAudio(state.audio),
    manual: normalizeManualCombat(state.manual),
    stash: normalizeStash(state.stash),
    buildPresets: normalizeBuildPresets(state.buildPresets),
    integrity: normalizeIntegrity(state.integrity),
  };
}

function migrateHeldChests(state: SimState, version: number): SimState {
  const rewards = normalizeRewards(state.rewards);
  if (version >= 27 || rewards.chests <= 0) return { ...state, rewards };
  const chests = { normal: rewards.normalChests, boss: rewards.bossChests, actBoss: rewards.actBossChests };
  const message = { id: `mail-migration-chests-${version}`, title: "보유 상자 이전", chests };
  const mailbox = normalizeMailbox(state.mailbox);
  return { ...state, rewards: clearHeldChests(rewards), mailbox: { ...mailbox, messages: [message, ...mailbox.messages] } };
}

function clearHeldChests(rewards: SimState["rewards"]): SimState["rewards"] {
  return { ...rewards, chests: 0, normalChests: 0, bossChests: 0, actBossChests: 0 };
}

function clonePlayer(player: PlayerEntity): PlayerEntity {
  return { ...cloneEntity(player), kind: "player", exp: player.exp, gold: player.gold };
}

function cloneHero(hero: Entity): HeroEntity {
  return { ...cloneEntity(hero), kind: "player" };
}

function cloneEnemy(enemy: Entity): Entity {
  return { ...cloneEntity(enemy), kind: "enemy", cls: enemy.cls ?? "warrior", range: enemy.range ?? 12 };
}

function cloneEntity<T extends Entity>(entity: T): T {
  return { ...entity, pos: { ...entity.pos }, equipment: cloneEquipment(entity.equipment) };
}

function preserveBrokenSave(raw: string, store: Store): void {
  preserveSave(raw, store, brokenSaveBackupKey);
}

function preserveBalanceResetSave(raw: string, store: Store): void {
  preserveSave(raw, store, balanceResetBackupKey);
}

function preserveSave(raw: string, store: Store, key: string): void {
  if (store.getItem(key)) return;
  store.setItem(key, raw);
}

function cloneEquipment(equipment?: Equipment): Equipment | undefined {
  if (!equipment) return undefined;
  return { weapon: cloneItem(equipment.weapon), armor: cloneItem(equipment.armor), accessory: cloneItem(equipment.accessory) };
}

function cloneItem(item?: Item): Item | undefined {
  return normalizeItem(item);
}

function integrityReport(state: Partial<SerializedSimState>, version: number): IntegrityReport {
  return {
    equipment: invalidEquipment(state),
    mailbox: invalidMailbox(state),
    market: invalidMarket(state),
    stash: invalidStash(state),
    version,
  };
}

function invalidEquipment(state: Partial<SerializedSimState>): number {
  const heroes = Array.isArray(state.heroes) ? state.heroes : [];
  return heroes.reduce((sum, hero) => sum + invalidEquipmentItems(hero), invalidEquipmentItems(state.player));
}

function invalidEquipmentItems(entity: unknown): number {
  const equipment = (entity as { equipment?: Record<string, unknown> } | undefined)?.equipment;
  if (!equipment) return 0;
  return ["weapon", "armor", "accessory"].reduce((sum, slot) => sum + invalidItem(equipment[slot]), 0);
}

function invalidMailbox(state: Partial<SerializedSimState>): number {
  const messages = Array.isArray(state.mailbox?.messages) ? state.mailbox.messages : [];
  return messages.reduce((sum, message) => sum + invalidItem(message.item), 0);
}

function invalidMarket(state: Partial<SerializedSimState>): number {
  const listings = invalidListings(state.market?.listings);
  return listings + invalidListings(state.market?.shipListings);
}

function invalidListings(listings: unknown): number {
  if (!Array.isArray(listings)) return 0;
  return listings.reduce((sum, listing) => sum + invalidItem((listing as { item?: unknown }).item), 0);
}

function invalidStash(state: Partial<SerializedSimState>): number {
  const items = state.stash?.items;
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, item) => sum + invalidItem(item), 0);
}

function invalidItem(value: unknown): number {
  return value && typeof value === "object" && !normalizeItem(value) ? 1 : 0;
}

function isRunawayPreviousBalance(file: Partial<SaveFile>): boolean {
  if (Math.floor(file.version ?? 0) >= currentSaveVersion) return false;
  const state = file.state as Partial<SerializedSimState> | undefined;
  return runawayEntity(state?.player) || (Array.isArray(state?.heroes) && state.heroes.some(runawayEntity));
}

function runawayEntity(entity: unknown): boolean {
  const value = entity as Partial<Entity> & { gold?: number } | undefined;
  return over(value?.gold, runawayGold) || over(value?.level, runawayLevel) || over(value?.maxHp, runawayHp);
}

function over(value: unknown, limit: number): boolean {
  return typeof value === "number" && Number.isFinite(value) && value > limit;
}
