import { initialProgress } from "./progression";
import type { ItemStats, ItemStatKey, RuneState, SimState } from "./types";

export type RuneNode = {
  id: string;
  name: string;
  cost: number;
  stat?: ItemStatKey;
  value: number;
  currency?: "point" | "gold";
  maxRank?: number;
  reward?: "gold" | "exp";
  system?: keyof RuneSystemBonus;
};

export type RuneSystemBonus = {
  partySize: number;
  skillSlots: number;
  chestChance: number;
  itemFind: number;
  rarityLuck: number;
  bossReward: number;
  offlineRate: number;
  autoNormalChest: number;
  autoBossChest: number;
};

export const runeNodes: RuneNode[] = [
  { id: "power-root", name: "공격 룬", cost: 1, stat: "power", value: 6 },
  { id: "vitality-root", name: "생명 룬", cost: 1, stat: "maxHp", value: 18 },
  { id: "guard-root", name: "방어 룬", cost: 1, stat: "defense", value: 3 },
  { id: "speed-root", name: "속공 룬", cost: 2, stat: "attackSpeed", value: 0.08 },
  { id: "gold-vein", name: "황금맥", cost: 120, value: 0.12, currency: "gold", maxRank: 5, reward: "gold" },
  { id: "sage-path", name: "현자의 길", cost: 140, value: 0.1, currency: "gold", maxRank: 5, reward: "exp" },
  { id: "blade-school", name: "검술 교본", cost: 180, stat: "power", value: 3, currency: "gold", maxRank: 4 },
  { id: "iron-oath", name: "철의 맹세", cost: 180, stat: "maxHp", value: 10, currency: "gold", maxRank: 4 },
  { id: "party-charter", name: "파티 헌장", cost: 500, value: 1, currency: "gold", maxRank: 2, system: "partySize" },
  { id: "rune-awakening", name: "각성 룬", cost: 50_000, value: 1, currency: "gold", maxRank: 1, system: "skillSlots" },
  { id: "skill-manual", name: "스킬 교본", cost: 320, value: 1, currency: "gold", maxRank: 2, system: "skillSlots" },
  { id: "chest-sense", name: "상자 감지", cost: 220, value: 0.18, currency: "gold", maxRank: 5, system: "chestChance" },
  { id: "treasure-map", name: "전리품 지도", cost: 700, value: 0.05, currency: "gold", maxRank: 5, system: "itemFind" },
  { id: "star-chart", name: "별빛 도감", cost: 900, value: 0.04, currency: "gold", maxRank: 5, system: "rarityLuck" },
  { id: "boss-contract", name: "보스 계약", cost: 1200, value: 0.2, currency: "gold", maxRank: 5, system: "bossReward" },
  { id: "auto-normal-chest", name: "일반 상자 자동개봉", cost: 1500, value: 1, currency: "gold", maxRank: 1, system: "autoNormalChest" },
  { id: "auto-boss-chest", name: "보스 상자 자동개봉", cost: 2500, value: 1, currency: "gold", maxRank: 1, system: "autoBossChest" },
  { id: "offline-ledger", name: "오프라인 장부", cost: 240, value: 0.5, currency: "gold", maxRank: 5, system: "offlineRate" },
];

export function initialRunes(): RuneState {
  return { points: 0, spent: [], ranks: {}, prestige: 0, goldSpent: 0 };
}

export function normalizeRunes(runes?: Partial<RuneState>): RuneState {
  const spent = (runes?.spent ?? []).filter((id, index, arr) => Boolean(runeById(id)) && arr.indexOf(id) === index);
  return {
    points: whole(runes?.points),
    spent,
    ranks: normalizeRanks(runes?.ranks),
    prestige: whole(runes?.prestige),
    goldSpent: whole(runes?.goldSpent),
  };
}

export function runeById(id: string): RuneNode | undefined {
  return runeNodes.find((node) => node.id === id);
}

export function performPrestige(state: SimState): SimState {
  const runes = normalizeRunes(state.runes);
  const gained = prestigeReward(state);
  const prestige = runes.prestige + 1;
  return { ...resetRun(state), runes: { ...runes, points: runes.points + gained, prestige } };
}

export function buyRune(state: SimState, id: string): SimState {
  const runes = normalizeRunes(state.runes);
  const node = runeById(id);
  if (node?.currency === "gold") return buyGoldRune(state, runes, node);
  if (!node || runes.spent.includes(id) || runes.points < node.cost) return { ...state, runes };
  return { ...state, runes: { ...runes, points: runes.points - node.cost, spent: [...runes.spent, id] } };
}

export function runeStatBonus(runes?: RuneState): ItemStats {
  const out: ItemStats = {};
  for (const id of normalizeRunes(runes).spent) addNode(out, runeById(id));
  for (const [id, rank] of Object.entries(normalizeRunes(runes).ranks)) addRank(out, runeById(id), rank);
  return out;
}

export function runeRewardBonus(runes?: RuneState): { gold: number; exp: number } {
  const normalized = normalizeRunes(runes);
  return Object.entries(normalized.ranks).reduce((out, [id, rank]) => addReward(out, runeById(id), rank), { gold: 0, exp: 0 });
}

export function runeSystemBonus(runes?: Partial<RuneState>): RuneSystemBonus {
  const base: RuneSystemBonus = { partySize: 3, skillSlots: 1, chestChance: 0, itemFind: 0, rarityLuck: 0, bossReward: 0, offlineRate: 0, autoNormalChest: 0, autoBossChest: 0 };
  return Object.entries(normalizeRunes(runes).ranks).reduce((out, [id, rank]) => addSystem(out, runeById(id), rank), base);
}

export function runeRankCost(node: RuneNode, rank: number): number {
  return Math.max(1, Math.round(node.cost * (rank + 1) ** 1.35));
}

export function runeRank(runes: RuneState | undefined, id: string): number {
  const node = runeById(id);
  if (!node) return 0;
  if (node.currency === "gold") return normalizeRunes(runes).ranks[id] ?? 0;
  return normalizeRunes(runes).spent.includes(id) ? 1 : 0;
}

function prestigeReward(state: SimState): number {
  const levelPoints = Math.floor(state.player.level / 5);
  const bossPoints = Math.floor(state.progress.bossKills / 4);
  return Math.max(1, levelPoints + bossPoints);
}

function buyGoldRune(state: SimState, runes: RuneState, node: RuneNode): SimState {
  const rank = runes.ranks[node.id] ?? 0;
  const max = node.maxRank ?? 1;
  const cost = runeRankCost(node, rank);
  if (rank >= max || state.player.gold < cost) return { ...state, runes };
  const ranks = { ...runes.ranks, [node.id]: rank + 1 };
  const player = { ...state.player, gold: state.player.gold - cost };
  return { ...state, player, runes: { ...runes, ranks, goldSpent: runes.goldSpent + cost } };
}

function resetRun(state: SimState): SimState {
  return { ...state, player: resetPlayer(state.player), heroes: state.heroes.map(resetHero), enemies: [], progress: initialProgress() };
}

function resetHero<T extends SimState["heroes"][number]>(hero: T): T {
  return { ...hero, level: 1, cooldown: 0, motion: "idle" as const, motionTick: 0 };
}

function resetPlayer(player: SimState["player"]): SimState["player"] {
  return { ...resetHero(player), exp: 0, prestige: (player.prestige ?? 0) + 1 };
}

function addNode(out: ItemStats, node?: RuneNode): void {
  if (node?.stat) out[node.stat] = Number(((out[node.stat] ?? 0) + node.value).toFixed(3));
}

function addRank(out: ItemStats, node: RuneNode | undefined, rank: number): void {
  if (node?.stat) out[node.stat] = Number(((out[node.stat] ?? 0) + node.value * rank).toFixed(3));
}

function addReward(out: { gold: number; exp: number }, node: RuneNode | undefined, rank: number): { gold: number; exp: number } {
  if (node?.reward === "gold") return { ...out, gold: Number((out.gold + node.value * rank).toFixed(3)) };
  if (node?.reward === "exp") return { ...out, exp: Number((out.exp + node.value * rank).toFixed(3)) };
  return out;
}

function addSystem(out: RuneSystemBonus, node: RuneNode | undefined, rank: number): RuneSystemBonus {
  if (!node?.system) return out;
  const value = Number((node.value * rank).toFixed(3));
  if (node.system === "partySize") return { ...out, partySize: Math.min(5, out.partySize + value) };
  if (node.system === "skillSlots") return { ...out, skillSlots: Math.min(3, out.skillSlots + value) };
  return { ...out, [node.system]: Number((out[node.system] + value).toFixed(3)) };
}

function normalizeRanks(ranks?: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, value] of Object.entries(ranks ?? {})) {
    const node = runeById(id);
    const rank = Math.min(node?.maxRank ?? 1, whole(value));
    if (node?.currency === "gold" && rank > 0) out[id] = rank;
  }
  return out;
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
