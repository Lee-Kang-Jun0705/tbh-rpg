import { regionFor } from "../data/regions";
import { enemyPowerStage, expForLevel, progressLevel } from "../sim/progression";
import { visibleGoals } from "../sim/goals";
import { hasPendingActBossChest } from "../sim/rewards";
import type { SimState } from "../sim/types";
import { currentLocale, t, type Locale } from "./i18n";
import { goalText, rewardDetail, rewardTitle } from "./localize";

const htmlCache = new WeakMap<HTMLElement, string>();

export function updateHud(root: HTMLElement, state: SimState): void {
  if (state.roster.started === false || state.heroes.length === 0) return updateStarterHud(root);
  const needed = expForLevel(state.player.level);
  const ratio = Math.max(0, Math.min(1, state.player.exp / needed));
  const hpRatio = Math.max(0, Math.min(1, state.player.hp / state.player.maxHp));
  const locale = currentLocale();
  const boss = combatStatus(state, locale);
  const threat = enemyPowerStage(progressLevel(state.progress, state.player.level)).stage;
  const region = goalText(regionFor(state.progress).name, locale);
  setHtml(root, [
    `<div class="hud-row"><b>Lv ${state.player.level}</b><span>${state.player.gold}G</span></div>`,
    `<div class="hud-vital"><span>HP ${hpText(state)}</span><span>EXP ${state.player.exp}/${needed}</span></div>`,
    `<div class="hud-bar hud-hp"><i style="width:${Math.round(hpRatio * 100)}%"></i></div>`,
    `<div class="hud-bar hud-exp"><i style="width:${Math.round(ratio * 100)}%"></i></div>`,
    `<div class="hud-sub">A${state.progress.act}-${state.progress.stage} T${state.progress.difficulty} · ${region} · ${threatLabel(locale)} S${threat} · ${boss}</div>`,
  ].join(""));
  syncGoalFeed(state);
  syncRewardFeed(state);
}

function hpText(state: SimState): string {
  return `${Math.ceil(Math.max(0, state.player.hp))}/${state.player.maxHp}`;
}

function updateStarterHud(root: HTMLElement): void {
  setHtml(root, [
    `<div class="hud-row"><b>새 게임</b><span>0G</span></div>`,
    `<div class="hud-bar"><i style="width:0%"></i></div>`,
    `<div class="hud-sub">캐릭터 선택 · 장비 없음 · 펫 없음</div>`,
  ].join(""));
  hideGoalFeed();
  ensureRewardFeed().hidden = true;
}

export function combatStatus(state: SimState, locale: Locale = currentLocale()): string {
  if (hasPendingActBossChest(state)) return t("actChestWait", locale);
  if (state.enemies.some((enemy) => enemy.boss)) return t("boss", locale);
  return `${state.progress.stageKills}/10`;
}

function syncGoalFeed(state: SimState): void {
  const feed = ensureGoalFeed();
  setHidden(feed, false);
  setHtml(feed, visibleGoals(state).map(renderGoal).join(""));
}

function hideGoalFeed(): void {
  const feed = ensureGoalFeed();
  setHidden(feed, true);
  setHtml(feed, "");
}

function ensureGoalFeed(): HTMLElement {
  const existing = document.querySelector("#goal-feed");
  if (existing instanceof HTMLElement) return existing;
  const feed = document.createElement("div");
  feed.id = "goal-feed";
  document.body.appendChild(feed);
  return feed;
}

function renderGoal(goal: ReturnType<typeof visibleGoals>[number]): string {
  const locale = currentLocale();
  const pct = Math.round((Math.min(goal.progress, goal.total) / Math.max(1, goal.total)) * 100);
  return `<div class="goal-feed-item"><b>${escapeText(goalText(goal.title, locale))}</b><span>${escapeText(goalText(goal.detail, locale))}</span><i style="width:${pct}%"></i></div>`;
}

function syncRewardFeed(state: SimState): void {
  const feed = ensureRewardFeed();
  const rows = state.rewards.history.slice(0, 3).map(renderReward).join("");
  setHidden(feed, rows.length === 0);
  setHtml(feed, rows);
}

function ensureRewardFeed(): HTMLElement {
  const existing = document.querySelector("#reward-feed");
  if (existing instanceof HTMLElement) return existing;
  const feed = document.createElement("div");
  feed.id = "reward-feed";
  document.body.appendChild(feed);
  return feed;
}

function renderReward(entry: SimState["rewards"]["history"][number]): string {
  const locale = currentLocale();
  const gold = entry.gold ? ` · ${entry.gold > 0 ? "+" : ""}${entry.gold}G` : "";
  return `<div class="reward-feed-item"><b>${escapeText(rewardTitle(entry.title, locale))}</b><span>${escapeText(rewardDetail(entry, locale))}${gold}</span></div>`;
}

function escapeText(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

function setHtml(root: HTMLElement, html: string): void {
  if (htmlCache.get(root) === html) return;
  root.innerHTML = html;
  htmlCache.set(root, html);
}

function setHidden(root: HTMLElement, hidden: boolean): void {
  if (root.hidden !== hidden) root.hidden = hidden;
}

function threatLabel(locale: Locale): string {
  return locale === "ko" ? "위협" : "Threat";
}
