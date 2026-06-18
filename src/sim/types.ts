import type { HeroClass } from "../data/classes";
import type { EliteAffixId } from "../data/eliteAffixes";
import type { MonsterId } from "../data/monsters";
import type { Rng } from "./rng";

export type EntityKind = "player" | "enemy";
export type Facing = -1 | 1;
export type Motion = "idle" | "walk" | "attack" | "skill" | "hit" | "dead";
export type EquipmentSlot = "weapon" | "armor" | "accessory";
export type ItemType =
  | "sword"
  | "axe"
  | "bow"
  | "staff"
  | "dagger"
  | "helmet"
  | "body"
  | "gloves"
  | "boots"
  | "ring"
  | "amulet";
export type OriginalItemRarity =
  | "Common"
  | "Uncommon"
  | "Rare"
  | "Legendary"
  | "Immortal"
  | "Arcana"
  | "Beyond"
  | "Celestial"
  | "Divine"
  | "Cosmic";
export type LegacyItemRarity = "일반" | "고급" | "마법" | "희귀" | "영웅" | "전설" | "신화" | "태초";
export type ItemRarity = OriginalItemRarity | LegacyItemRarity;
export type ItemSetId = "vanguard" | "storm" | "oracle";
export type ItemStatKey =
  | "power"
  | "maxHp"
  | "defense"
  | "attackSpeed"
  | "critChance"
  | "critDamage"
  | "magicFind"
  | "lifeSteal"
  | "penetration"
  | "elementalDamage"
  | "cooldownReduction"
  | "moveSpeed"
  | "thorns";
export type ItemStats = Partial<Record<ItemStatKey, number>>;
export type Equipment = Partial<Record<EquipmentSlot, Item>>;
export type SkillKind = "damage" | "aoe" | "slow" | "dot" | "buff" | "heal";
export type StashFilter = "all" | EquipmentSlot;
export type StashSort = "new" | "score" | "rarity";

export type Position = {
  x: number;
  y: number;
};

export type ItemAffix = {
  id: string;
  name: string;
  stat: ItemStatKey;
  value: number;
};

export type ItemProvenance = {
  source: "drop" | "chest" | "market" | "cube";
  route?: string;
  region?: string;
  bossId?: string;
  bossTitle?: string;
  bossLootLabel?: string;
  chestKind?: "normal" | "boss" | "actBoss";
  monster?: MonsterId;
};

export type Item = {
  id: string;
  templateId?: string;
  name: string;
  slot: EquipmentSlot;
  type: ItemType;
  rarity: ItemRarity;
  level: number;
  power: number;
  stats: ItemStats;
  affixes: ItemAffix[];
  locked?: boolean;
  synthesizable?: boolean;
  upgrade?: number;
  setId?: ItemSetId;
  awakened?: boolean;
  decoration?: ItemStats;
  engraving?: ItemStats;
  inscription?: ItemStats;
  inscriptionAttempts?: number;
  decorationCount?: number;
  engravingCount?: number;
  inscriptionCount?: number;
  provenance?: ItemProvenance;
};

export type Skill = {
  id: string;
  name: string;
  cls: HeroClass;
  cooldownMs: number;
  power: number;
  aoe: number;
  kind: SkillKind;
  passive?: boolean;
  stat?: ItemStatKey;
  statValue?: number;
  durationMs?: number;
};

export type SkillState = {
  id: string;
  cooldownMs: number;
};

export type SkillTacticState = {
  priority: Partial<Record<HeroClass, string[]>>;
};

export type SkillEvent = {
  text: string;
  x: number;
  y: number;
  color: string;
  skillId?: string;
  targetX?: number;
  targetY?: number;
  silent?: boolean;
};

export type DotState = {
  power: number;
  remainingMs: number;
  tickAccMs: number;
};

export type Entity = {
  id: string;
  kind: EntityKind;
  cls: HeroClass;
  level: number;
  hp: number;
  maxHp: number;
  power: number;
  defense: number;
  range: number;
  pos: Position;
  facing: Facing;
  cooldown: number;
  motion: Motion;
  motionTick?: number;
  monster?: MonsterId;
  boss?: boolean;
  bossId?: string;
  bossTitle?: string;
  bossPattern?: string;
  bossLootSlot?: EquipmentSlot;
  bossLootTypes?: readonly ItemType[];
  bossLootLabel?: string;
  bossCooldownMul?: number;
  bossMoveMul?: number;
  packId?: number;
  packRoleIndex?: number;
  eliteAffix?: EliteAffixId;
  eliteTitle?: string;
  eliteRewardMul?: number;
  skills?: SkillState[];
  equipment?: Equipment;
  dot?: DotState;
  buffMs?: number;
  buffSkillId?: string;
};

export type HeroEntity = Entity & {
  kind: "player";
};

export type PlayerEntity = HeroEntity & {
  kind: "player";
  exp: number;
  gold: number;
  prestige?: number;
  prestigePoints?: number;
};

export type ProgressState = {
  act: number;
  stage: number;
  difficulty: number;
  stageKills: number;
  bossKills: number;
  stageStartedTick: number;
};

export type RosterState = {
  unlocked: HeroClass[];
  formation: HeroClass[];
  started?: boolean;
};

export type RuneState = {
  points: number;
  spent: string[];
  ranks: Record<string, number>;
  prestige: number;
  goldSpent: number;
};

export type RewardLogSource = "drop" | "chest" | "mailbox" | "market" | "ship" | "offline";

export type RewardLogEntry = {
  id: string;
  tick: number;
  source: RewardLogSource;
  title: string;
  detail: string;
  itemName?: string;
  rarity?: ItemRarity;
  gold?: number;
  provenance?: ItemProvenance;
};

export type RewardState = {
  chests: number;
  normalChests: number;
  bossChests: number;
  actBossChests: number;
  autoOpenNormal: boolean;
  autoOpenBoss: boolean;
  autoNormalReadyTick: number;
  autoBossReadyTick: number;
  autoOpened: number;
  opened: number;
  normalOpened: number;
  bossOpened: number;
  actBossOpened: number;
  chestGold: number;
  chestProgress: number;
  bossPity: number;
  offlineClaims: number;
  offlineGold: number;
  offlineExp: number;
  lastClaimTick: number;
  history: RewardLogEntry[];
};

export type CubeState = {
  dust: number;
  level: number;
  crafts: number;
  salvages: number;
  enhancements: number;
  fusions: number;
  awakenings: number;
  engravings: number;
  decorations: number;
  inscriptions: number;
  bestFusionRank: number;
  bestDecorationTier: number;
  bestEngravingTier: number;
  bestInscriptionTier: number;
  bestSameItemInscriptions: number;
  craftedAccessories: number;
  bestCraftedAccessoryRank: number;
  alchemies: number;
  alchemyGold: number;
  extractions: number;
  offerings: number;
  offeringGold: number;
};

export type AchievementState = {
  unlocked: string[];
  kills: number;
  bossKills: number;
  goldEarned: number;
  maxLevel: number;
  clearedStages: string[];
  clearedDifficulties: number[];
  obtainedRarities: ItemRarity[];
  soloClears: number;
  duoClears: number;
  lastStandClears: number;
  noHitClears: number;
  fastStageClears: number;
  bossDamageTaken: boolean;
};

export type MarketListing = {
  id: string;
  item: Item;
  price: number;
  seller: "guild" | "player";
  listedTick?: number;
  readyTick?: number;
  shipSlot?: number;
  trendSlot?: EquipmentSlot;
  trendChanceBonus?: number;
  trendMultiplierBonus?: number;
};

export type MarketState = {
  listings: MarketListing[];
  shipListings: MarketListing[];
  shipSlotReadyTicks: number[];
  bought: number;
  sold: number;
  listed: number;
  collected: number;
  refreshed: number;
};

export type PetState = {
  kills: Record<string, number>;
  unlocked: string[];
  active?: string;
};

export type PortalState = {
  unlocked: string[];
  travels: number;
};

export type MailboxMessage = {
  id: string;
  title: string;
  item?: Item;
  gold?: number;
  chests?: {
    normal: number;
    boss: number;
    actBoss: number;
  };
  claimed?: boolean;
};

export type MailboxState = {
  messages: MailboxMessage[];
  claimed: number;
  refreshes: number;
  lastRefreshTick: number;
};

export type AudioSettings = {
  master: number;
  bgm: number;
  sfx: number;
  muted: boolean;
  soundtrack: SoundtrackId;
};

export type SoundtrackId = "taskbar" | "crystal" | "boss" | "forest" | "market" | "victory";
export type SoundCueId = "hit" | "slash" | "spell" | "coin" | "chest" | "boss" | "level" | "ui" | "heal" | "hurt" | "portal" | "loot" | "fire" | "victory";

export type ManualCombatState = {
  strikes: number;
  lastStrikeTick: number;
  combo: number;
};

export type StashState = {
  items: Item[];
  capacity: number;
  stored: number;
  sold: number;
  salvaged: number;
  discarded: number;
  autoSalvage: boolean;
  autoShip: boolean;
  autoSalvageMaxRank: OriginalItemRarity;
  filter: StashFilter;
  sort: StashSort;
};

export type BuildPresetStashPolicy = {
  autoSalvage: boolean;
  autoShip: boolean;
  autoSalvageMaxRank: OriginalItemRarity;
  filter: StashFilter;
  sort: StashSort;
};

export type BuildPreset = {
  slot: number;
  name: string;
  savedTick: number;
  formation: HeroClass[];
  skillPriority: Partial<Record<HeroClass, string[]>>;
  stash: BuildPresetStashPolicy;
  petActive?: string;
};

export type BuildPresetState = {
  presets: BuildPreset[];
  activeSlot?: number;
  saved: number;
  loaded: number;
};

export type IntegrityState = {
  cleanedItems: number;
  equipment: number;
  mailbox: number;
  market: number;
  stash: number;
  lastScanVersion: number;
  acknowledged: boolean;
};

export type SimState = {
  version: number;
  tick: number;
  rng: Rng;
  rngSeed: number;
  player: PlayerEntity;
  heroes: HeroEntity[];
  enemies: Entity[];
  nextEnemyId: number;
  progress: ProgressState;
  roster: RosterState;
  runes: RuneState;
  skillTactics: SkillTacticState;
  cube: CubeState;
  rewards: RewardState;
  achievements: AchievementState;
  market: MarketState;
  pets: PetState;
  portal: PortalState;
  mailbox: MailboxState;
  audio: AudioSettings;
  manual: ManualCombatState;
  stash: StashState;
  buildPresets: BuildPresetState;
  integrity: IntegrityState;
  events?: SkillEvent[];
};

export type SerializedSimState = Omit<SimState, "rng"> & {
  rngCalls: number;
};

export type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
};
