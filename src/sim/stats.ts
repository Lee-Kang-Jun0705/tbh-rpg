import { rarityMeta, rarityRank } from "../data/items";
import type { ItemRarity, SimState } from "./types";

export type StatCard = {
  id: string;
  title: string;
  value: string;
  detail: string;
};

export function visibleStats(state: SimState): StatCard[] {
  const market = state.market;
  const rewards = state.rewards;
  return [
    card("growth", "성장", `Lv ${state.player.level}`, `T${state.progress.difficulty} A${state.progress.act}-${state.progress.stage} · ${timeLabel(state.tick)}`),
    card("combat", "전투", fmt(state.achievements.kills), `보스 ${fmt(state.achievements.bossKills)} · 스테이지 ${state.progress.stageKills}`),
    card("wealth", "재화", `${fmt(state.player.gold)}G`, `누적 ${fmt(state.achievements.goldEarned)}G`),
    card("gear", "장비", bestRarity(state.achievements.obtainedRarities), `획득 등급 ${state.achievements.obtainedRarities.length}`),
    card("cube", "큐브", `Lv ${state.cube.level}`, `제작 ${state.cube.crafts} · 옵션 ${cubeOptions(state)}`),
    card("market", "거래", fmt(market.bought + market.sold + market.listed + market.collected), `구매 ${market.bought} · 선적 ${market.listed}`),
    card("rewards", "보상", fmt(rewards.opened), `오프라인 ${rewards.offlineClaims} · 상자골드 ${fmt(rewards.chestGold)}`),
    card("systems", "시스템", `${state.pets.unlocked.length}P/${state.portal.travels}T`, `보관 ${state.stash.items.length}/${state.stash.capacity} · 강타 ${state.manual.strikes}`),
  ];
}

function card(id: string, title: string, value: string, detail: string): StatCard {
  return { id, title, value, detail };
}

function timeLabel(tick: number): string {
  const seconds = Math.floor(Math.max(0, tick) / 30);
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${seconds % 60}s`;
}

function bestRarity(values: ItemRarity[]): string {
  const found = values.reduce<ItemRarity | undefined>((best, rarity) => (best && rarityRank(best) > rarityRank(rarity) ? best : rarity), undefined);
  return found ? rarityMeta[found].label : "없음";
}

function cubeOptions(state: SimState): number {
  return state.cube.engravings + state.cube.decorations + state.cube.inscriptions;
}

function fmt(value: number): string {
  return Math.max(0, Math.floor(value)).toLocaleString("en-US");
}
