import type { Item, RewardLogEntry, RewardLogSource, SimState } from "./types";

const HISTORY_LIMIT = 8;

type RewardDraft = Omit<RewardLogEntry, "id" | "tick">;

export function addRewardLog(state: SimState, entry: RewardDraft): SimState {
  const rewards = state.rewards;
  const history = [withMeta(state.tick, entry), ...(rewards.history ?? [])].slice(0, HISTORY_LIMIT);
  return { ...state, rewards: { ...rewards, history } };
}

export function itemReward(source: RewardLogSource, title: string, item: Item, gold = 0): RewardDraft {
  return {
    source,
    title,
    detail: `${item.rarity} · ${item.name}`,
    itemName: item.name,
    rarity: item.rarity,
    gold,
    provenance: item.provenance,
  };
}

export function goldReward(source: RewardLogSource, title: string, gold: number, detail?: string): RewardDraft {
  return { source, title, detail: detail ?? `${gold}G`, gold };
}

function withMeta(tick: number, entry: RewardDraft): RewardLogEntry {
  return { id: `reward-${tick}-${entry.source}-${entry.title}`, tick, ...entry };
}
