import { rarityMeta, rarityRank } from "../data/items";
import { cubeOptionCount, cubeOptionSlots } from "./cube";
import type { AchievementState, Entity, Item, ItemRarity, ProgressState, SimState } from "./types";

type AchievementCheck = (state: SimState, progress: AchievementState) => boolean;
type AchievementValue = (state: SimState, progress: AchievementState) => number;
type StaticMilestone = { id: string; title: string; text: string; goal: number };
type StageMilestone = Omit<StaticMilestone, "goal"> & { key: string };

export type AchievementDef = {
  id: string;
  title: string;
  text: string;
  check: AchievementCheck;
};

const stageGoals: StageMilestone[] = [
  { id: "clear-1-1", title: "Hero Out of the Taskbar", text: "Clear stage 1-1 for the first time.", key: "1-1-1" },
  { id: "clear-1-10", title: "TBH, This Game Slaps", text: "Clear stage 1-10 for the first time!", key: "1-1-10" },
  { id: "clear-2-10", title: "Still Not Off the Clock", text: "Clear stage 2-10 for the first time!", key: "1-2-10" },
];
const killGoals = [
  { id: "kill-1000", title: "Gone Without a Trace", text: "Defeat 1,000 monsters.", goal: 1_000 },
  { id: "kill-10000", title: "I Was Just Idling...", text: "Defeat 10,000 monsters.", goal: 10_000 },
  { id: "kill-100000", title: "Monsters? What Monsters?", text: "Defeat 100,000 monsters.", goal: 100_000 },
];
const levelGoals = [
  { id: "level-10", title: "Hero's First Awakening", text: "Reach Hero level 10 for the first time.", goal: 10 },
  { id: "level-20", title: "Still Warming Up", text: "Reach Hero level 20 for the first time.", goal: 20 },
  { id: "level-30", title: "Getting the Hang of It", text: "Reach Hero level 30 for the first time.", goal: 30 },
  { id: "level-50", title: "Half-Legend", text: "Reach Hero level 50 for the first time.", goal: 50 },
  { id: "level-60", title: "Unleashed Potential", text: "Reach Hero level 60 for the first time.", goal: 60 },
  { id: "level-70", title: "Almost There", text: "Reach Hero level 70 for the first time.", goal: 70 },
  { id: "level-80", title: "Legend of the Taskbar", text: "Reach Hero level 80 for the first time.", goal: 80 },
];
const goldGoals = [
  { id: "gold-1000", title: "First Paycheck", text: "Earn 1,000 gold.", goal: 1_000 },
  { id: "gold-1000000", title: "Millionaire Dreams", text: "Earn 1,000,000 gold.", goal: 1_000_000 },
  { id: "gold-100000000", title: "Overflowing Vault", text: "Earn 100,000,000 gold.", goal: 100_000_000 },
];
const difficultyGoalsData = [
  { id: "difficulty-normal", title: "Normal? That's Boring.", text: "Clear Normal mode for the first time!", goal: 1 },
  { id: "difficulty-nightmare", title: "The Nightmare Begins", text: "Clear Nightmare mode for the first time!", goal: 2 },
  { id: "difficulty-hell", title: "Hell? Better Than Monday.", text: "Clear Hell mode for the first time!", goal: 3 },
];
const FAST_STAGE_TICKS = 10 * 30;

export const achievementDefs: AchievementDef[] = [
  ...stageClearGoals(),
  ...difficultyGoals(),
  ...staticMilestones(killGoals, (_, a) => a.kills),
  ...staticMilestones(levelGoals, (_, a) => a.maxLevel),
  ...staticMilestones(goldGoals, (_, a) => a.goldEarned),
  ...stateGoals(),
];

export function initialAchievements(): AchievementState {
  return achievementBase();
}

function achievementBase(): AchievementState {
  return {
    unlocked: [],
    kills: 0,
    bossKills: 0,
    goldEarned: 0,
    maxLevel: 1,
    clearedStages: [],
    clearedDifficulties: [],
    obtainedRarities: [],
    soloClears: 0,
    duoClears: 0,
    lastStandClears: 0,
    noHitClears: 0,
    fastStageClears: 0,
    bossDamageTaken: false,
  };
}

function difficultyGoals(): AchievementDef[] {
  return difficultyGoalsData.map(({ id, title, text, goal }) => simple(id, title, text, (_, a) => a.clearedDifficulties.includes(goal)));
}

export function normalizeAchievements(value?: Partial<AchievementState>): AchievementState {
  const valid = new Set(achievementDefs.map((def) => def.id));
  const unlocked = (value?.unlocked ?? []).filter((id, index, arr) => valid.has(id) && arr.indexOf(id) === index);
  return {
    ...achievementBase(),
    unlocked,
    kills: whole(value?.kills),
    bossKills: whole(value?.bossKills),
    goldEarned: whole(value?.goldEarned),
    maxLevel: Math.max(1, whole(value?.maxLevel)),
    clearedStages: uniqueStrings(value?.clearedStages),
    clearedDifficulties: uniqueInts(value?.clearedDifficulties, 1, 4),
    obtainedRarities: uniqueRarities(value?.obtainedRarities),
    soloClears: whole(value?.soloClears),
    duoClears: whole(value?.duoClears),
    lastStandClears: whole(value?.lastStandClears),
    noHitClears: whole(value?.noHitClears),
    fastStageClears: whole(value?.fastStageClears),
    bossDamageTaken: Boolean(value?.bossDamageTaken),
  };
}

export function addAchievementProgress(state: SimState, delta: Partial<Omit<AchievementState, "unlocked">>): SimState {
  const next = normalizeAchievements(state.achievements);
  next.kills += whole(delta.kills);
  next.bossKills += whole(delta.bossKills);
  next.goldEarned += whole(delta.goldEarned);
  next.maxLevel = Math.max(next.maxLevel, whole(delta.maxLevel));
  next.clearedStages = mergeStrings(next.clearedStages, delta.clearedStages);
  next.clearedDifficulties = mergeInts(next.clearedDifficulties, delta.clearedDifficulties, 1, 4);
  next.obtainedRarities = mergeRarities(next.obtainedRarities, delta.obtainedRarities);
  next.soloClears += whole(delta.soloClears);
  next.duoClears += whole(delta.duoClears);
  next.lastStandClears += whole(delta.lastStandClears);
  next.noHitClears += whole(delta.noHitClears);
  next.fastStageClears += whole(delta.fastStageClears);
  if (delta.bossDamageTaken !== undefined) next.bossDamageTaken = Boolean(delta.bossDamageTaken);
  return { ...state, achievements: next };
}

export function bossClearProgress(progress: ProgressState, bossKills: number): Partial<Omit<AchievementState, "unlocked">> {
  if (bossKills <= 0) return {};
  return { clearedStages: [stageHistoryKey(progress)], clearedDifficulties: finalActClear(progress) ? [progress.difficulty] : [] };
}

export function recordObtainedItem(state: SimState, item?: Item): SimState {
  if (!item) return state;
  const achievements = normalizeAchievements(state.achievements);
  const obtainedRarities = mergeRarities(achievements.obtainedRarities, [item.rarity]);
  return { ...state, achievements: { ...achievements, obtainedRarities } };
}

export function bossChallengeProgress(state: SimState, dead: Entity[]): Partial<Omit<AchievementState, "unlocked">> {
  if (!dead.some((enemy) => enemy.boss)) return {};
  const alive = state.heroes.filter((hero) => hero.hp > 0).length;
  const finalAct = state.progress.act === 3 && state.progress.stage === 10;
  return {
    lastStandClears: finalAct && state.progress.difficulty === 1 && alive <= 1 ? 1 : 0,
    noHitClears: finalAct && state.progress.difficulty === 2 && !state.achievements.bossDamageTaken ? 1 : 0,
    fastStageClears: isFastStageClear(state) ? 1 : 0,
    soloClears: finalAct && state.progress.difficulty >= 3 && alive <= 1 ? 1 : 0,
    duoClears: finalAct && state.progress.difficulty >= 4 && alive <= 2 ? 1 : 0,
  };
}

function isFastStageClear(state: SimState): boolean {
  const elapsed = state.tick - state.progress.stageStartedTick;
  return elapsed >= 0 && elapsed <= FAST_STAGE_TICKS;
}

export function evaluateAchievements(state: SimState): SimState {
  const progress = observeEquipmentRarities(normalizeAchievements(state.achievements), state);
  progress.maxLevel = Math.max(progress.maxLevel, maxHeroLevel(state));
  const unlocked = new Set(progress.unlocked);
  for (const def of achievementDefs) if (def.check(state, progress)) unlocked.add(def.id);
  return { ...state, achievements: { ...progress, unlocked: [...unlocked] } };
}

function staticMilestones(goals: StaticMilestone[], read: AchievementValue): AchievementDef[] {
  return goals.map(({ id, title, text, goal }) => ({ id, title, text, check: (state, progress) => read(state, progress) >= goal }));
}

function stageClearGoals(): AchievementDef[] {
  return stageGoals.map(({ id, title, text, key }) => simple(id, title, text, (_, progress) => progress.clearedStages.includes(key)));
}

function stateGoals(): AchievementDef[] {
  return [
    ...rarityGoals(),
    ...chestGoals(),
    ...cubeGoals(),
    ...fusionGoals(),
    ...craftAccessoryGoals(),
    ...optionTierGoals(),
    simple("bat-pet", "Friend of the Night", "Unlock the Bat pet.", (s) => s.pets.unlocked.includes("bat")),
    simple("priest-hero", "The Sacred Calling", "Unlock the Priest hero.", (s) => s.roster.unlocked.includes("priest")),
    simple("rookie-merchant", "Rookie Merchant", "List an item on the Trading Ship for the first time.", (s) => s.market.listed >= 1),
    simple("alchemy-1000", "Alchemy 101", "Earn 1,000 gold through alchemy.", (s) => s.cube.alchemyGold >= 1_000),
    simple("alchemy-1000000", "The Philosopher's Stone", "Earn 1,000,000 gold through alchemy.", (s) => s.cube.alchemyGold >= 1_000_000),
    simple("first-offering", "First Wish", "Successfully make an offering for the first time.", (s) => s.cube.offerings >= 1),
    simple("first-extract", "Essence Extracted", "Successfully extract for the first time.", (s) => s.cube.extractions >= 1),
    simple("heroes-four-level-50", "Heroes Never Walk Alone", "Raise 4 heroes to level 50 or above.", (s) => level50Heroes(s) >= 4),
    simple("same-item-inscription-100", "Obsession? No, Dedication.", "같은 아이템에 명문 100회", (s) => s.cube.bestSameItemInscriptions >= 100),
    simple("the-perfectionist", "The Perfectionist", "착용 장비 전체 2/2/2 옵션 완성", (s) => hasPerfectEquippedGear(s)),
    simple("last-stand", "...Wait, I'm the Only One Left?", "Clear Normal 3-10 act boss with 2 party members dead in a 3-player party.", (_, a) => a.lastStandClears >= 1),
    simple("no-hit-nightmare", "Like a Ghost", "Nightmare 3-10 act boss 노히트 클리어", (_, a) => a.noHitClears >= 1),
    simple("fast-stage-10s", "In the Blink of an Eye", "10초 이내 스테이지 클리어", (_, a) => a.fastStageClears >= 1),
    simple("solo-hell", "Solo Shift in Hell", "Clear Hell 3-10 solo.", (_, a) => a.soloClears >= 1),
    simple("duo-torment", "Two's Company", "Torment 3-10을 2명 이하 생존으로 클리어", (_, a) => a.duoClears >= 1),
  ];
}

function rarityGoals(): AchievementDef[] {
  return [
    simple("rarity-arcana", "Starlit Gear", "Obtain an Arcana grade gear for the first time.", (_, a) => hasRarity(a, "Arcana")),
    simple("rarity-cosmic", "Chosen by the Cosmos", "Obtain a Cosmic grade gear for the first time.", (_, a) => hasRarity(a, "Cosmic")),
    simple("rarity-beyond", "Gear Beyond Limits", "Obtain a Beyond grade gear for the first time.", (_, a) => hasRarity(a, "Beyond")),
    simple("rarity-divine", "Blessed by the Divine", "Obtain a Divine grade gear for the first time.", (_, a) => hasRarity(a, "Divine")),
    simple("rarity-celestial", "Heaven-Sent Gear", "Obtain a Celestial grade gear for the first time.", (_, a) => hasRarity(a, "Celestial")),
  ];
}

function hasRarity(progress: AchievementState, rarity: string): boolean {
  return progress.obtainedRarities.some((found) => rarityRank(found) >= rarityRank(rarity as Item["rarity"]));
}

function chestGoals(): AchievementDef[] {
  return [
    simple("normal-box-10", "Package Delivered~", "Open 10 normal boxes.", (s) => s.rewards.normalOpened >= 10),
    simple("boss-box-10", "A Gift from the Boss", "Open 10 stage boss boxes.", (s) => s.rewards.bossOpened >= 10),
    simple("act-boss-box-10", "The Big Boss's Treasure", "Open 10 act boss boxes.", (s) => s.rewards.actBossOpened >= 10),
  ];
}

function cubeGoals(): AchievementDef[] {
  return [
    simple("cube-level-10", "Horroric Cube", "Reach Cube level 10.", (s) => s.cube.level >= 10),
    simple("cube-level-50", "Decubed Cain", "Reach Cube level 50.", (s) => s.cube.level >= 50),
  ];
}

function fusionGoals(): AchievementDef[] {
  return [
    simple("synthesis-uncommon", "Tasted the Power of Synthesis", "Successfully synthesize an Uncommon grade item for the first time.", (s) => hasFusion(s, "Uncommon")),
    simple("synthesis-rare", "Hey, Not Bad!", "Successfully synthesize a Rare grade item for the first time.", (s) => hasFusion(s, "Rare")),
    simple("synthesis-legendary", "Legends Are Made, Not Born", "Successfully synthesize a Legendary grade item for the first time.", (s) => hasFusion(s, "Legendary")),
    simple("synthesis-immortal", "Recipe for Immortality", "Successfully synthesize an Immortal grade item for the first time.", (s) => hasFusion(s, "Immortal")),
  ];
}

function craftAccessoryGoals(): AchievementDef[] {
  return [
    simple("accessory-common-craft", "Accessory Workshop: OPEN!", "Successfully craft a Common grade or higher accessory for the first time.", (s) => s.cube.craftedAccessories >= 1),
    simple("accessory-immortal-craft", "The Immortal Artisan", "Successfully craft an Immortal grade or higher accessory for the first time.", (s) => s.cube.bestCraftedAccessoryRank >= rarityRank("Immortal")),
  ];
}

function optionTierGoals(): AchievementDef[] {
  return [
    simple("decoration-tier-1", "A Decorative Awakening", "Successfully apply a Tier 1+ decoration option for the first time.", (s) => s.cube.bestDecorationTier >= 1),
    simple("engraving-tier-1", "Baby Steps in Engraving", "Successfully apply a Tier 1+ engraving option for the first time.", (s) => s.cube.bestEngravingTier >= 1),
    simple("inscription-tier-1", "Let's Try Inscribing", "Successfully apply a Tier 1+ inscription option for the first time.", (s) => s.cube.bestInscriptionTier >= 1),
    simple("decoration-tier-5", "Decoration is an Art", "Successfully apply a Tier 5+ decoration option for the first time.", (s) => s.cube.bestDecorationTier >= 5),
    simple("engraving-tier-5", "Outshining Jewels", "Successfully apply a Tier 5+ engraving option for the first time.", (s) => s.cube.bestEngravingTier >= 5),
    simple("inscription-tier-5", "Etched into the Soul", "Successfully apply a Tier 5+ inscription option for the first time.", (s) => s.cube.bestInscriptionTier >= 5),
  ];
}

function simple(id: string, title: string, text: string, check: AchievementCheck): AchievementDef {
  return { id, title, text, check };
}

function hasFusion(state: SimState, rarity: Item["rarity"]): boolean {
  return state.cube.bestFusionRank >= rarityRank(rarity);
}

function allEquipment(state: SimState): Item[] {
  return state.heroes.flatMap((hero) => Object.values(hero.equipment ?? {})).filter(isItem);
}

function observeEquipmentRarities(progress: AchievementState, state: SimState): AchievementState {
  const rarities = allEquipment(state).map((item) => item.rarity);
  return { ...progress, obtainedRarities: mergeRarities(progress.obtainedRarities, rarities) };
}

function level50Heroes(state: SimState): number {
  return state.heroes.filter((hero) => hero.level >= 50).length;
}

function hasPerfectEquippedGear(state: SimState): boolean {
  const items = allEquipment(state);
  return items.length > 0 && items.every(isPerfectItem);
}

function isPerfectItem(item: Item): boolean {
  return (
    cubeOptionCount(item, "engraving") >= cubeOptionSlots &&
    cubeOptionCount(item, "decoration") >= cubeOptionSlots &&
    cubeOptionCount(item, "inscription") >= cubeOptionSlots
  );
}

function isItem(item: Item | undefined): item is Item {
  return Boolean(item);
}

function maxHeroLevel(state: SimState): number {
  return Math.max(state.player.level, ...state.heroes.map((hero) => hero.level));
}

function stageHistoryKey(progress: ProgressState): string {
  return `${whole(progress.difficulty)}-${whole(progress.act)}-${whole(progress.stage)}`;
}

function finalActClear(progress: ProgressState): boolean {
  return whole(progress.act) === 3 && whole(progress.stage) === 10;
}

function uniqueStrings(values: unknown): string[] {
  return [...new Set((Array.isArray(values) ? values : []).filter((value): value is string => typeof value === "string" && value.length > 0))];
}

function uniqueInts(values: unknown, min: number, max: number): number[] {
  const nums = (Array.isArray(values) ? values : []).map(whole).filter((value) => value >= min && value <= max);
  return [...new Set(nums)];
}

function uniqueRarities(values: unknown): ItemRarity[] {
  return (Array.isArray(values) ? values : []).filter((value, index, arr): value is ItemRarity => isKnownRarity(value) && arr.indexOf(value) === index);
}

function isKnownRarity(value: unknown): value is ItemRarity {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(rarityMeta, value);
}

function mergeStrings(base: string[], extra: unknown): string[] {
  return uniqueStrings([...base, ...(Array.isArray(extra) ? extra : [])]);
}

function mergeInts(base: number[], extra: unknown, min: number, max: number): number[] {
  return uniqueInts([...base, ...(Array.isArray(extra) ? extra : [])], min, max);
}

function mergeRarities(base: ItemRarity[], extra: unknown): ItemRarity[] {
  return uniqueRarities([...base, ...(Array.isArray(extra) ? extra : [])]);
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
