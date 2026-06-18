import { classMeta, heroClasses, type HeroClass } from "../data/classes";
import { itemSlots, rarities, rarityMeta, rarityRank } from "../data/items";
import { regionFor, regionRoute } from "../data/regions";
import { classSkills, skillById } from "../data/skills";
import { achievementDefs } from "../sim/achievements";
import { defaultAudioSettings, soundtrackTrack, soundtrackTracks } from "../sim/audio";
import { classBuildPlan, gearFit, preferredTypes } from "../sim/classBuilds";
import { heroStats } from "../sim/heroes";
import { visibleStats, type StatCard } from "../sim/stats";
import { stashAutoEquipPlan, stashItemAdvice, stashRecommendedAction, stashShipPlan, stashViewItems, type StashAdviceReason, type StashRecommendedAction } from "../sim/stash";
import {
  cubeAwakenCost,
  cubeCraftCost,
  cubeDecorateCost,
  cubeEnhanceCost,
  cubeEngraveCost,
  cubeExtractCost,
  cubeExtractLevel,
  cubeFuseCost,
  cubeInscribeCost,
  cubeOptionCount,
  cubeOptionSlots,
  cubeOfferCost,
  cubeOfferLevel,
  cubeStashSynthesisCount,
} from "../sim/cube";
import { activeSetBonuses, isSynthesizableItem, itemScore, itemTotalStats } from "../sim/items";
import { bossFarmPlan, type BossFarmPlan } from "../sim/goals";
import { mailboxRefreshWait } from "../sim/mailbox";
import { manualStrikeWait } from "../sim/manual";
import { activePartySynergies } from "../sim/partySynergy";
import { petDefs, petOffer, supporterPetDefs, supporterRewardBonus, type PetOffer } from "../sim/pets";
import { itemOriginText } from "../sim/provenance";
import { stageKey } from "../sim/portal";
import { marketDemandEvent, marketDemandHistory, marketQuoteForListing, marketQuoteForState, tradeShipListingIntervalTicks, tradeShipSlots } from "../sim/market";
import { recruitmentOffer, type RecruitmentOffer } from "../sim/roster";
import { runeNodes, runeRank, runeRankCost, runeSystemBonus } from "../sim/runes";
import { ensureSkillStates } from "../sim/skills";
import { orderedActiveSkills } from "../sim/skillTactics";
import type { CloudBackup } from "../sim/cloud";
import type { AudioSettings, BuildPreset, Equipment, EquipmentSlot, HeroEntity, IntegrityState, Item, ItemStats, ItemStatKey, OriginalItemRarity, SimState, Skill, SkillTacticState, SoundtrackId, StashFilter, StashSort } from "../sim/types";
import { browserStore, currentLocale, supportedLocales, t, writeLocale, type Locale, type UiKey } from "./i18n";
import { achievementBody, achievementTitle, affixLabel, classLabel, classRole, goalText, itemLabel, itemTypeLabel, phrase, rarityLabel, setLabel, skillKindLabel, skillLabel, slotLabel, statLabel, textLabel } from "./localize";
import { setOverlayInteractive } from "./overlayWindow";

type PanelName = "party" | "inventory" | "skills" | "runes" | "cube" | "achievements" | "market" | "pets" | "portal" | "mailbox" | "stash" | "stats" | "settings";

const panels: PanelName[] = ["party", "inventory", "skills", "runes", "cube", "achievements", "market", "pets", "portal", "mailbox", "stash", "stats", "settings"];
const stashFilters: StashFilter[] = ["all", "weapon", "armor", "accessory"];
const stashSorts: StashSort[] = ["score", "rarity", "new"];
const stashAutoRanks: OriginalItemRarity[] = ["Common", "Uncommon", "Rare"];
const buildPresetSlots = [1, 2, 3];
let latestState: SimState | null = null;
let root: HTMLElement | null = null;
let dock: HTMLElement | null = null;
let combatDock: HTMLElement | null = null;
let starterRoot: HTMLElement | null = null;
let activePanel: PanelName | null = null;
let didBind = false;
let paused = false;
let dockLocale = "";
let combatDockHtml = "";
let pendingCombatAction = "";
let suppressCombatClick = false;
let pendingPanelButton: HTMLButtonElement | null = null;
let pendingPanelPoint = { x: 0, y: 0 };
let suppressPanelClick = false;
let renderedPanel: PanelName | null = null;
let renderedLocale = "";
let starterRenderedLocale = "";
let panelNotice = "";
let panelNoticeUntil = 0;
const panelScrollPositions: Partial<Record<PanelName, number>> = {};

export function syncPanels(state: SimState, isPaused = false, forcePanel = false): void {
  latestState = state;
  paused = isPaused;
  ensureRoot();
  ensureDock();
  ensureCombatDock();
  ensureStarterSelect();
  bindInputs();
  if (syncStarterSelect(state)) return;
  renderPanels(forcePanel);
}

function ensureRoot(): HTMLElement {
  if (root) return root;
  root = document.createElement("div");
  root.id = "party-panels";
  root.hidden = true;
  root.addEventListener("pointerdown", handlePanelPointerDown);
  root.addEventListener("pointerup", handlePanelPointerUp);
  root.addEventListener("pointercancel", clearPendingPanelPointer);
  root.addEventListener("click", handleClick);
  root.addEventListener("input", handleInput);
  document.body.appendChild(root);
  return root;
}

function ensureDock(): HTMLElement {
  if (dock) return dock;
  dock = document.createElement("nav");
  dock.id = "panel-dock";
  dock.innerHTML = renderDock();
  dock.addEventListener("click", handleDockClick);
  document.body.appendChild(dock);
  return dock;
}

function ensureCombatDock(): HTMLElement {
  if (combatDock) return combatDock;
  combatDock = document.createElement("div");
  combatDock.id = "combat-dock";
  combatDock.addEventListener("pointerdown", handleCombatPointerDown);
  combatDock.addEventListener("pointerup", handleCombatPointerUp);
  combatDock.addEventListener("click", handleCombatClick);
  document.body.appendChild(combatDock);
  return combatDock;
}

function ensureStarterSelect(): HTMLElement {
  if (starterRoot) return starterRoot;
  starterRoot = document.createElement("section");
  starterRoot.id = "starter-select";
  starterRoot.addEventListener("click", handleStarterClick);
  document.body.appendChild(starterRoot);
  return starterRoot;
}

function syncStarterSelect(state: SimState): boolean {
  const waiting = state.roster.started === false || state.heroes.length === 0;
  if (starterRoot) starterRoot.hidden = !waiting;
  if (root) root.hidden = true;
  if (dock) dock.hidden = waiting;
  if (combatDock) combatDock.hidden = waiting;
  setOverlayInteractive(waiting || activePanel !== null);
  if (!waiting) return false;
  activePanel = null;
  renderStarterSelectIfNeeded();
  return true;
}

function renderStarterSelectIfNeeded(): void {
  if (!starterRoot) return;
  const locale = currentLocale();
  if (starterRenderedLocale === locale && starterRoot.innerHTML) return;
  starterRenderedLocale = locale;
  starterRoot.innerHTML = renderStarterSelect();
}

function renderStarterSelect(): string {
  const cards = heroClasses.map(starterButton).join("");
  return `<div class="starter-card"><div class="starter-head"><b>캐릭터 선택</b><span>장비와 펫 없이 한 명으로 시작합니다.</span></div><div class="starter-grid">${cards}</div></div>`;
}

function starterButton(cls: HeroClass): string {
  const locale = currentLocale();
  const label = classLabel(cls, locale);
  const role = classRole(cls, locale);
  return `<button data-action="starter" data-class="${cls}"><span class="starter-name"><b>${label}</b><small>${role}</small></span>${starterStats(cls)}</button>`;
}

function starterStats(cls: HeroClass): string {
  const stats = heroStats(cls, 1);
  return `<span class="starter-stat-row"><i>HP ${stats.maxHp}</i><i>ATK ${stats.power}</i><i>DEF ${stats.defense}</i></span>`;
}

function handleStarterClick(event: MouseEvent): void {
  const button = event.target instanceof HTMLElement ? event.target.closest("button[data-action='starter']") : null;
  if (!(button instanceof HTMLButtonElement)) return;
  event.preventDefault();
  window.selectStarterClass?.(button.dataset.class);
}

function renderDock(): string {
  const locale = currentLocale();
  return panels.map((panel) => dockButton(panel, locale)).join("");
}

function dockButton(panel: PanelName, locale: Locale): string {
  const title = escapeHtml(panelTitle(panel, locale));
  return `<button data-panel="${panel}" title="${title}" aria-label="${title}">${dockLabel(panel)}</button>`;
}

function renderCombatDock(state: SimState, isPaused: boolean): string {
  const locale = currentLocale();
  const wait = manualStrikeWait(state);
  const disabled = wait > 0 ? " disabled" : "";
  const label = wait > 0 ? `${wait}T` : phrase("강타", locale);
  const pause = isPaused ? "▶" : "⏸";
  return `<button data-action="toggle-pause">${pause}</button><button data-action="manual-strike"${disabled}>${label}</button><span>x${state.manual.combo} · ${state.manual.strikes}</span>`;
}

function handleDockClick(event: MouseEvent): void {
  const button = event.target instanceof HTMLElement ? event.target.closest("button[data-panel]") : null;
  if (!(button instanceof HTMLButtonElement)) return;
  event.preventDefault();
  togglePanel(readPanel(button.dataset.panel));
}

function handleCombatClick(event: MouseEvent): void {
  const button = event.target instanceof HTMLElement ? event.target.closest("button[data-action]") : null;
  if (suppressCombatClick) return clearSuppressedCombatClick(event);
  if (!(button instanceof HTMLButtonElement) || button.disabled) return;
  event.preventDefault();
  runCombatAction(button.dataset.action);
}

function handleCombatPointerDown(event: PointerEvent): void {
  const button = event.target instanceof HTMLElement ? event.target.closest("button[data-action]") : null;
  pendingCombatAction = button instanceof HTMLButtonElement && !button.disabled ? button.dataset.action ?? "" : "";
}

function handleCombatPointerUp(event: PointerEvent): void {
  if (!pendingCombatAction) return;
  event.preventDefault();
  suppressCombatClick = true;
  runCombatAction(pendingCombatAction);
  pendingCombatAction = "";
}

function clearSuppressedCombatClick(event: MouseEvent): void {
  event.preventDefault();
  suppressCombatClick = false;
}

function runCombatAction(action: string | undefined): void {
  if (action === "manual-strike") window.manualStrike?.();
  if (action === "toggle-pause") window.togglePause?.();
}

function bindInputs(): void {
  if (didBind) return;
  didBind = true;
  window.addEventListener("keydown", handleKey);
  bindTrayEvents();
}

function bindTrayEvents(): void {
  if (!("__TAURI_INTERNALS__" in window)) return;
  void import("@tauri-apps/api/event")
    .then(({ listen }) => {
      void listen<string>("toggle_panel", (event) => togglePanel(readPanel(event.payload)));
      void listen("toggle_pause", requestPauseToggle);
    })
    .catch(() => undefined);
}

function handleKey(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    activePanel = null;
    applyInteractive();
  }
  if (event.key === " ") {
    event.preventDefault();
    window.togglePause?.();
  }
  if (event.key.toLowerCase() === "p") togglePanel("party");
  if (event.key.toLowerCase() === "i") togglePanel("inventory");
  if (event.key.toLowerCase() === "s") togglePanel("skills");
  if (event.key.toLowerCase() === "r") togglePanel("runes");
  if (event.key.toLowerCase() === "c") togglePanel("cube");
  if (event.key.toLowerCase() === "a") togglePanel("achievements");
  if (event.key.toLowerCase() === "m") togglePanel("market");
  if (event.key.toLowerCase() === "t") togglePanel("pets");
  if (event.key.toLowerCase() === "o") togglePanel("portal");
  if (event.key.toLowerCase() === "l") togglePanel("mailbox");
  if (event.key.toLowerCase() === "b") togglePanel("stash");
  if (event.key.toLowerCase() === "k") togglePanel("stats");
  if (event.key.toLowerCase() === "v") togglePanel("settings");
  renderPanels(true);
}

function handlePanelPointerDown(event: PointerEvent): void {
  const source = panelActionButton(event.target);
  pendingPanelButton = source && !source.disabled ? source : null;
  pendingPanelPoint = { x: event.clientX, y: event.clientY };
}

function handlePanelPointerUp(event: PointerEvent): void {
  if (!pendingPanelButton) return;
  const source = panelActionButton(event.target);
  const moved = Math.hypot(event.clientX - pendingPanelPoint.x, event.clientY - pendingPanelPoint.y);
  if (source !== pendingPanelButton || moved > 8) return clearPendingPanelPointer();
  event.preventDefault();
  suppressPanelClick = true;
  runPanelAction(pendingPanelButton);
  clearPendingPanelPointer();
}

function clearPendingPanelPointer(): void {
  pendingPanelButton = null;
  pendingPanelPoint = { x: 0, y: 0 };
}

function handleClick(event: MouseEvent): void {
  if (suppressPanelClick) return clearSuppressedPanelClick(event);
  const source = panelActionButton(event.target);
  if (!source || source.disabled) return;
  event.preventDefault();
  runPanelAction(source);
}

function clearSuppressedPanelClick(event: MouseEvent): void {
  event.preventDefault();
  suppressPanelClick = false;
}

function panelActionButton(target: EventTarget | null): HTMLButtonElement | null {
  const source = target instanceof HTMLElement ? target.closest("button[data-action]") : null;
  return source instanceof HTMLButtonElement ? source : null;
}

function runPanelAction(source: HTMLButtonElement): void {
  const cls = source.dataset.class;
  if (source.dataset.action === "recruit") handleRecruitClick(cls);
  if (source.dataset.action === "formation") handleFormationClick(source);
  if (source.dataset.action === "build-preset-save") window.saveBuildPreset?.(source.dataset.slot);
  if (source.dataset.action === "build-preset-load") window.loadBuildPreset?.(source.dataset.slot);
  if (source.dataset.action === "prestige") window.prestigeRun?.();
  if (source.dataset.action === "buy-rune") window.buyRuneNode?.(source.dataset.rune);
  if (source.dataset.action === "open-chest") window.openRewardChest?.();
  if (source.dataset.action === "toggle-auto-chest") window.toggleAutoOpenChest?.(source.dataset.kind);
  if (source.dataset.action === "claim-offline") window.claimOfflineRewards?.();
  if (source.dataset.action === "cube-salvage") window.cubeSalvage?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-enhance") window.cubeEnhance?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-fuse") window.cubeFuse?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-awaken") window.cubeAwaken?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-craft") window.cubeCraft?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-engrave") window.cubeEngrave?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-decorate") window.cubeDecorate?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-inscribe") window.cubeInscribe?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-alchemy") window.cubeAlchemy?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "cube-extract") window.cubeExtract?.(Number(source.dataset.hero), source.dataset.slot, source.dataset.option);
  if (source.dataset.action === "cube-offer") window.cubeOffer?.(source.dataset.slot);
  if (source.dataset.action === "cube-synthesize-stash") window.cubeSynthesizeStash?.(source.dataset.rarity);
  if (source.dataset.action === "market-refresh") window.marketRefresh?.();
  if (source.dataset.action === "market-buy") window.marketBuy?.(source.dataset.listing);
  if (source.dataset.action === "market-sell") window.marketSell?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "market-ship-list") window.marketShipList?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "market-ship-collect") window.marketShipCollect?.();
  if (source.dataset.action === "portal-travel") window.portalTravel?.(source.dataset.key);
  if (source.dataset.action === "mailbox-claim") window.mailboxClaim?.(source.dataset.mail);
  if (source.dataset.action === "mailbox-refresh") window.mailboxRefresh?.();
  if (source.dataset.action === "integrity-ack") window.integrityAcknowledge?.();
  if (source.dataset.action === "pet-buy") window.buyPet?.(source.dataset.pet);
  if (source.dataset.action === "pet-select") window.selectPet?.(source.dataset.pet);
  if (source.dataset.action === "skill-priority") window.setSkillPriority?.(cls, source.dataset.skill);
  if (source.dataset.action === "inventory-stash") window.stashEquipped?.(Number(source.dataset.hero), source.dataset.slot);
  if (source.dataset.action === "stash-equip") window.stashEquip?.(source.dataset.item);
  if (source.dataset.action === "stash-equip-set") window.stashEquipSet?.();
  if (source.dataset.action === "stash-ship-recommended") window.stashShipRecommended?.();
  if (source.dataset.action === "stash-ship-list") window.stashShipList?.(source.dataset.item);
  if (source.dataset.action === "stash-sell") window.stashSell?.(source.dataset.item);
  if (source.dataset.action === "stash-salvage") window.stashSalvage?.(source.dataset.item);
  if (source.dataset.action === "stash-lock") window.stashLock?.(source.dataset.item);
  if (source.dataset.action === "stash-auto-salvage") window.toggleStashAutoSalvage?.();
  if (source.dataset.action === "stash-auto-ship") window.toggleStashAutoShip?.();
  if (source.dataset.action === "stash-auto-rank") window.setStashAutoRank?.(source.dataset.rank);
  if (source.dataset.action === "stash-filter") window.setStashFilter?.(source.dataset.filter);
  if (source.dataset.action === "stash-sort") window.setStashSort?.(source.dataset.sort);
  if (source.dataset.action === "audio-muted") window.setAudioSettings?.({ muted: source.dataset.nextMuted === "true" });
  if (source.dataset.action === "audio-reset") window.setAudioSettings?.(defaultAudioSettings);
  if (source.dataset.action === "save-reset") window.resetGameSave?.();
  if (source.dataset.action === "cloud-backup") window.cloudBackup?.();
  if (source.dataset.action === "cloud-restore") window.cloudRestore?.();
  if (source.dataset.action === "cloud-delete") window.cloudDelete?.();
  renderPanels(true);
}

function handleInput(event: Event): void {
  const source = inputSource(event.target);
  if (source?.dataset.locale === "ui") return setPanelLocale(source.value);
  if (source instanceof HTMLSelectElement && source.dataset.audioTrack === "soundtrack") return window.setAudioSettings?.({ soundtrack: source.value as SoundtrackId });
  const key = source instanceof HTMLInputElement ? source.dataset.audio as keyof Pick<AudioSettings, "master" | "bgm" | "sfx"> | undefined : undefined;
  if (!source || !key) return;
  window.setAudioSettings?.({ [key]: Number(source.value) / 100 });
}

function inputSource(target: EventTarget | null): HTMLInputElement | HTMLSelectElement | null {
  if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) return target;
  return null;
}

function setPanelLocale(value: string): void {
  const store = browserStore();
  if (!store) return;
  writeLocale(store, value);
  dockLocale = "";
  renderedLocale = "";
  renderPanels(true);
}

function togglePanel(panel: PanelName): void {
  activePanel = activePanel === panel ? null : panel;
  applyInteractive();
  renderPanels(true);
}

// 패널 열림 여부에 따라 오버레이를 조작 모드(클릭통과 해제+확대)로 전환한다.
function applyInteractive(): void {
  setOverlayInteractive(activePanel !== null);
}

function requestPauseToggle(): void {
  window.togglePause?.();
}

function renderPanels(force = false): void {
  if (!root) return;
  syncCombatDock();
  syncDockLocale();
  root.hidden = !activePanel;
  highlightDock();
  if (!activePanel || !latestState) return resetPanelCache();
  const locale = currentLocale();
  if (!force && activePanel === renderedPanel && renderedLocale === locale) return updatePanelStatus(latestState);
  const restoreTop = nextPanelScrollTop(activePanel);
  root.innerHTML = renderShell(activePanel, latestState);
  renderedPanel = activePanel;
  renderedLocale = locale;
  restorePanelScroll(restoreTop);
}

function syncCombatDock(): void {
  if (!combatDock || !latestState) return;
  const html = renderCombatDock(latestState, paused);
  if (html === combatDockHtml) return;
  combatDockHtml = html;
  combatDock.innerHTML = html;
}

function resetPanelCache(): void {
  renderedPanel = null;
  renderedLocale = "";
}

function nextPanelScrollTop(panel: PanelName): number {
  const previous = renderedPanel;
  const current = root?.querySelector<HTMLElement>(".panel-card")?.scrollTop ?? 0;
  if (previous) panelScrollPositions[previous] = current;
  return previous === panel ? current : panelScrollPositions[panel] ?? 0;
}

function updatePanelStatus(state: SimState): void {
  const notice = currentPanelNotice();
  const node = root?.querySelector<HTMLElement>("[data-panel-status]");
  const detail = root?.querySelector<HTMLElement>("[data-panel-notice]");
  if (node) node.textContent = panelStatus(state, notice);
  if (!detail) return;
  detail.hidden = !notice;
  detail.textContent = notice;
}

function restorePanelScroll(scrollTop: number): void {
  const card = root?.querySelector<HTMLElement>(".panel-card");
  if (!card || scrollTop <= 0) return;
  card.scrollTop = Math.min(scrollTop, card.scrollHeight - card.clientHeight);
}

function syncDockLocale(): void {
  if (!dock) return;
  const locale = currentLocale();
  if (dockLocale === locale) return;
  dockLocale = locale;
  dock.innerHTML = renderDock();
}

function renderShell(panel: PanelName, state: SimState): string {
  const title = panelTitle(panel, currentLocale());
  const notice = currentPanelNotice();
  return `<section class="panel-card">${renderHead(title, panelStatus(state, notice))}${renderPanelNotice(notice)}${renderBody(panel, state)}</section>`;
}

function renderHead(title: string, status: string): string {
  return `<div class="panel-head"><b class="panel-title">${escapeHtml(title)}</b><span class="panel-status" data-panel-status>${escapeHtml(status)}</span></div>`;
}

function panelStatus(state: SimState, notice = currentPanelNotice()): string {
  if (notice) return notice;
  return paused ? "PAUSE" : `T${state.tick}`;
}

function renderPanelNotice(notice: string): string {
  const hidden = notice ? "" : " hidden";
  return `<div class="panel-notice" data-panel-notice${hidden}>${escapeHtml(notice)}</div>`;
}

function currentPanelNotice(): string {
  if (!panelNotice || Date.now() <= panelNoticeUntil) return panelNotice;
  panelNotice = "";
  return "";
}

function flashPanelNotice(message: string): void {
  panelNotice = message;
  panelNoticeUntil = Date.now() + 2200;
}

function renderBody(panel: PanelName, state: SimState): string {
  if (panel === "inventory") return renderInventory(state);
  if (panel === "skills") return renderSkills(state);
  if (panel === "runes") return renderRunes(state);
  if (panel === "cube") return renderCube(state);
  if (panel === "achievements") return renderAchievements(state);
  if (panel === "market") return renderMarket(state);
  if (panel === "pets") return renderPets(state);
  if (panel === "portal") return renderPortal(state);
  if (panel === "mailbox") return renderMailbox(state);
  if (panel === "stash") return renderStash(state);
  if (panel === "stats") return renderStats(state);
  if (panel === "settings") return renderSettings(state);
  return renderParty(state);
}

function renderParty(state: SimState): string {
  const slots = runeSystemBonus(state.runes).skillSlots;
  const heroes = state.heroes.map((hero) => renderHero(hero, slots, state.skillTactics)).join("");
  return `${renderRosterControls(state)}${renderBuildPresets(state)}${renderPartySynergies(state)}<div class="panel-grid">${heroes}</div>`;
}

function renderBuildPresets(state: SimState): string {
  const locale = currentLocale();
  const cards = buildPresetSlots.map((slot) => renderBuildPresetCard(state, slot, locale)).join("");
  const counts = `${phrase("저장", locale)} ${state.buildPresets.saved} · ${phrase("불러오기", locale)} ${state.buildPresets.loaded}`;
  return `<section class="build-presets"><div class="build-presets-head"><b>${phrase("빌드 프리셋", locale)}</b><span>${counts}</span></div><div class="build-preset-grid">${cards}</div></section>`;
}

function renderBuildPresetCard(state: SimState, slot: number, locale: Locale): string {
  const preset = state.buildPresets.presets.find((item) => item.slot === slot);
  const active = state.buildPresets.activeSlot === slot ? " active" : "";
  const disabled = preset ? "" : " disabled";
  const body = preset ? renderBuildPresetBody(preset, locale) : `<span>${phrase("비어 있음", locale)}</span>`;
  return `<article class="build-preset-card${active}"><b>S${slot}</b>${body}<div class="preset-actions"><button data-action="build-preset-save" data-slot="${slot}">${phrase("저장", locale)}</button><button data-action="build-preset-load" data-slot="${slot}"${disabled}>${phrase("불러오기", locale)}</button></div></article>`;
}

function renderBuildPresetBody(preset: BuildPreset, locale: Locale): string {
  const formation = preset.formation.map((cls) => classLabel(cls, locale)).join(" · ");
  const stash = `${stashFilterLabel(preset.stash.filter, locale)} / ${stashSortLabel(preset.stash.sort, locale)}`;
  const pet = preset.petActive ? petLabel(preset.petActive, locale) : phrase("대기", locale);
  return `<span>${escapeHtml(formation)}</span><small>${presetSkillLabel(preset, locale)}</small><small>${phrase("정리", locale)} ${stash} · ${phrase("펫", locale)} ${pet}</small>`;
}

function presetSkillLabel(preset: BuildPreset, locale: Locale): string {
  const entry = Object.entries(preset.skillPriority).find(([, skills]) => (skills?.length ?? 0) > 0);
  if (!entry) return `${phrase("우선", locale)} -`;
  const skill = skillById(entry[1]?.[0] ?? "");
  return `${phrase("우선", locale)} ${skill ? skillLabel(skill, locale) : entry[1]?.[0]}`;
}

function petLabel(id: string, locale: Locale): string {
  const pet = [...petDefs, ...supporterPetDefs].find((item) => item.id === id);
  return pet ? phrase(pet.name, locale) : escapeHtml(id);
}

function renderRosterControls(state: SimState): string {
  const controls = heroClasses.map((cls) => renderClassControl(state, cls)).join("");
  const locale = currentLocale();
  return `<div class="roster-controls"><b>${phrase("용병 선택", locale)}</b><div class="roster-grid">${controls}</div></div>`;
}

function renderClassControl(state: SimState, cls: HeroClass): string {
  const locale = currentLocale();
  const unlocked = state.roster.unlocked.includes(cls);
  const label = `${classLabel(cls, locale)}${classSourceBadge(cls)}`;
  const role = escapeHtml(classRole(cls, locale));
  const active = activeSlot(state, cls);
  const build = renderClassBuildHint(cls, locale);
  if (!unlocked) return renderLockedClassControl(state, cls, label, role, build, locale);
  const buttons = renderFormationButtons(state.roster.formation, cls, locale);
  const status = `<small class="hire-status">${phrase("고용 완료", locale)}</small>`;
  return `<article class="roster-class"><b>${label}<em>${active}</em></b><span>${role}</span>${status}${build}${renderRosterFit(state, cls, locale)}${buttons}</article>`;
}

function renderLockedClassControl(state: SimState, cls: HeroClass, label: string, role: string, build: string, locale: Locale): string {
  const offer = recruitmentOffer(state, cls);
  const ready = offer.canRecruit ? ' data-ready="true"' : ' data-ready="false"';
  const button = recruitButtonLabel(offer, locale);
  const title = escapeHtml(recruitNotice(offer, cls, locale));
  return `<article class="roster-class locked"><b>${label}</b><span>${role}</span>${build}${renderUnlockHint(state, cls, locale)}<button data-action="recruit" data-class="${cls}" title="${title}"${ready}>${button}</button></article>`;
}

function handleRecruitClick(cls: unknown): void {
  if (!latestState) return;
  const locale = currentLocale();
  const offer = recruitmentOffer(latestState, cls);
  flashPanelNotice(recruitNotice(offer, cls, locale));
  if (offer.canRecruit) window.recruitHero?.(cls);
}

function handleFormationClick(source: HTMLButtonElement): void {
  const slot = Number(source.dataset.slot);
  const cls = source.dataset.class;
  flashPanelNotice(formationNotice(cls, slot, currentLocale()));
  window.setFormationSlot?.(slot, cls);
}

function formationNotice(cls: unknown, slot: number, locale: Locale): string {
  const name = heroClasses.includes(cls as HeroClass) ? classLabel(cls as HeroClass, locale) : String(cls ?? "");
  const label = Number.isFinite(slot) ? `S${Math.max(0, Math.floor(slot)) + 1}` : "S?";
  return `${name}: ${label} ${phrase("편성", locale)}`;
}

function recruitNotice(offer: RecruitmentOffer, cls: unknown, locale: Locale): string {
  const name = heroClasses.includes(cls as HeroClass) ? classLabel(cls as HeroClass, locale) : String(cls ?? "");
  return `${name}: ${offer.canRecruit ? phrase("고용", locale) : recruitButtonLabel(offer, locale)}`;
}

function recruitButtonLabel(offer: RecruitmentOffer, locale: Locale): string {
  if (offer.canRecruit) return `${phrase("고용", locale)} ${offer.cost}G`;
  if (!offer.stageReady) return phrase("지역 부족", locale);
  if (!offer.goldReady) return phrase("골드 부족", locale);
  return phrase("조건 미충족", locale);
}

function classSourceBadge(cls: HeroClass): string {
  const source = classMeta[cls].source;
  if (source === "dlc") return `<i class="class-badge">DLC</i>`;
  if (source === "free") return `<i class="class-badge">FREE</i>`;
  return "";
}

function renderSlotButton(cls: HeroClass, active: HeroClass, slot: number, locale: Locale): string {
  const isCurrent = active === cls;
  const disabled = isCurrent ? " disabled" : "";
  const label = formationButtonLabel(isCurrent, slot, locale);
  const title = classControlTitle(cls, slot, isCurrent, locale);
  return `<button data-action="formation" data-class="${cls}" data-slot="${slot}" title="${title}" aria-label="${title}"${disabled}>${label}</button>`;
}

function renderFormationButtons(formation: HeroClass[], cls: HeroClass, locale: Locale): string {
  const buttons = formation.map((active, slot) => renderSlotButton(cls, active, slot, locale)).join("");
  return `<div class="formation-buttons" aria-label="${phrase("편성", locale)}">${buttons}</div>`;
}

function formationButtonLabel(isCurrent: boolean, slot: number, locale: Locale): string {
  const label = isCurrent ? phrase("현재", locale) : phrase("편성", locale);
  return `${label} S${slot + 1}`;
}

function classControlTitle(cls: HeroClass, slot: number, active: boolean, locale: Locale): string {
  const name = classLabel(cls, locale);
  const prefix = active ? phrase("현재", locale) : phrase("편성", locale);
  return `${prefix} ${name} S${slot + 1}`;
}

function activeSlot(state: SimState, cls: HeroClass): string {
  const index = state.roster.formation.indexOf(cls);
  return index >= 0 ? `S${index + 1}` : "";
}

function renderPartySynergies(state: SimState): string {
  const synergies = activePartySynergies(state.heroes.map((hero) => hero.cls));
  const chips = synergies.map(renderPartySynergy).join("");
  return `<div class="party-synergies"><b>조합 효과</b>${chips || "<span>대기</span>"}</div>`;
}

function renderClassBuildHint(cls: HeroClass, locale: Locale): string {
  const plan = classBuildPlan(cls);
  const weapon = preferredTypeText(preferredTypes(cls, "weapon"), locale);
  const armor = preferredTypeText(preferredTypes(cls, "armor"), locale);
  const stats = plan.stats.slice(0, 3).map((stat) => statLabel(stat, locale)).join("/");
  return `<small class="build-hint">${phrase("추천", locale)} ${weapon} · ${armor} · ${stats}</small>`;
}

function preferredTypeText(types: ReturnType<typeof preferredTypes>, locale: Locale): string {
  return types.map((type) => itemTypeLabel(type, locale)).join("/");
}

function renderUnlockHint(state: SimState, cls: HeroClass, locale: Locale): string {
  const source = classMeta[cls].source === "dlc" ? "DLC" : classMeta[cls].source === "free" ? "FREE" : "BASE";
  const offer = recruitmentOffer(state, cls);
  const ready = offer.stageReady && offer.goldReady ? phrase("준비됨", locale) : phrase("진행 중", locale);
  return `<small class="unlock-hint">${phrase("해금 목표", locale)} ${source} · ${stageLabel(offer.requiredScore)} · ${offer.cost}G · ${ready}</small>`;
}

function stageLabel(score: number): string {
  const safe = Math.max(1, Math.floor(score));
  const difficulty = Math.floor((safe - 1) / 30) + 1;
  const act = Math.floor(((safe - 1) % 30) / 10) + 1;
  const stage = ((safe - 1) % 10) + 1;
  return `T${difficulty} A${act}-${stage}`;
}

function renderRosterFit(state: SimState, cls: HeroClass, locale: Locale): string {
  const hero = state.heroes.find((item) => item.cls === cls);
  if (!hero) return "";
  return `<small class="fit-hint">${phrase("적합", locale)} ${gearFit(hero).score}%</small>`;
}

function renderPartySynergy(synergy: ReturnType<typeof activePartySynergies>[number]): string {
  const stats = Object.entries(synergy.stats).map(([key, value]) => statChip(key as ItemStatKey, Number(value))).join("");
  return `<span class="synergy-chip">${escapeHtml(synergy.name)} ${stats}</span>`;
}

function renderHero(hero: HeroEntity, skillSlots: number, tactics: SkillTacticState): string {
  const hp = `${Math.ceil(hero.hp)}/${hero.maxHp}`;
  return `<article class="hero-card">${renderHeroTop(hero, hp)}${renderGearFit(hero)}${renderSetBonuses(hero.equipment ?? {})}${renderEquipList(hero)}${renderSkillTags(hero, skillSlots, tactics)}</article>`;
}

function renderHeroTop(hero: HeroEntity, hp: string): string {
  const pct = Math.round((Math.max(0, hero.hp) / Math.max(1, hero.maxHp)) * 100);
  return `<div class="hero-top"><b>${classLabel(hero.cls, currentLocale())}</b><span>Lv ${hero.level}</span></div><div class="hero-hp" data-role="hero-hp"><span><b>HP</b><em>${hp}</em></span><i style="width:${pct}%"></i></div>`;
}

function renderSetBonuses(equipment: Equipment): string {
  const locale = currentLocale();
  const chips = activeSetBonuses(equipment).map((bonus) => renderSetBonus(bonus, locale)).join("");
  return `<div class="set-bonuses"><b>${phrase("세트 효과", locale)}</b>${chips || `<span>${phrase("대기", locale)}</span>`}</div>`;
}

function renderSetBonus(bonus: ReturnType<typeof activeSetBonuses>[number], locale: Locale): string {
  const stats = Object.entries(bonus.stats).map(([key, value]) => statChip(key as ItemStatKey, Number(value))).join("");
  return `<span class="set-chip">${setLabel(bonus.id, locale)} ${bonus.pieces}/3 ${stats}</span>`;
}

function renderGearFit(hero: HeroEntity): string {
  const locale = currentLocale();
  const fit = gearFit(hero);
  const missing = fit.missing.slice(0, 2).map((stat) => statLabel(stat, locale)).join("/");
  const detail = missing ? `${fit.score}% · ${phrase("부족", locale)} ${missing}` : `${fit.score}% · ${phrase("완료", locale)}`;
  return `<div class="gear-fit"><b>${phrase("장비 추천", locale)}</b><span>${detail}</span></div>`;
}

function renderEquipList(hero: HeroEntity): string {
  const rows = itemSlots.map((slot) => renderEquipRow(hero.equipment?.[slot], slot));
  return `<div class="equip-list">${rows.join("")}</div>`;
}

function renderEquipRow(item: Item | undefined, slot: EquipmentSlot): string {
  const locale = currentLocale();
  const name = item ? escapeHtml(itemLabel(item, locale)) : textLabel("empty", locale);
  const style = item ? ` style="--rarity:${rarityColor(item)}"` : "";
  return `<div class="equip-row"${style}><span>${slotLabel(slot, locale)}</span><b>${name}</b>${equipMeta(item)}${equipStatSummary(item)}${itemOriginLine(item)}</div>`;
}

function equipMeta(item?: Item): string {
  if (!item) return "";
  const locale = currentLocale();
  const rarity = rarityLabel(item.rarity, locale);
  return `<span class="equip-meta">${rarity} · ${phrase("점수", locale)} ${itemScore(item)}</span>`;
}

function equipStatSummary(item?: Item): string {
  if (!item) return "";
  const stats = Object.entries(itemTotalStats(item))
    .filter(([, value]) => value)
    .sort((a, b) => Math.abs(Number(b[1])) - Math.abs(Number(a[1])))
    .slice(0, 2)
    .map(([key, value]) => statChip(key as ItemStatKey, Number(value), statLabel(key as ItemStatKey, currentLocale())));
  return `<span class="equip-stats">${stats.join("")}</span>`;
}

function renderSkillTags(hero: HeroEntity, skillSlots: number, tactics: SkillTacticState): string {
  const skills = knownSkills(hero, skillSlots, tactics).slice(0, 4).map(renderSkillTag).join("");
  return `<div class="skill-tags">${skills}</div>`;
}

function renderSkillTag(skill: Skill): string {
  const locale = currentLocale();
  return `<span>${escapeHtml(skillLabel(skill, locale))} · ${skillKindLabel(skill, locale)}</span>`;
}

function renderInventory(state: SimState): string {
  const cards = state.heroes.flatMap((hero, index) => itemSlots.map((slot) => renderItem(state, hero, index, slot)));
  const html = cards.filter(Boolean).join("");
  return html ? `<div class="item-grid">${html}</div>` : emptyPanel(textLabel("noGear", currentLocale()));
}

function renderItem(state: SimState, hero: HeroEntity, heroIndex: number, slot: EquipmentSlot): string {
  const item = hero.equipment?.[slot];
  if (!item) return "";
  return `<article class="item-card" style="--rarity:${rarityColor(item)}">${itemHead(hero, item)}${inventoryMarketLine(state, item)}${itemStats(item)}${itemAffixes(item)}${inventoryActions(state, heroIndex, item)}</article>`;
}

function itemHead(hero: HeroEntity, item: Item): string {
  const locale = currentLocale();
  const cls = classLabel(hero.cls, locale);
  return `<div class="item-head"><b>${escapeHtml(itemLabel(item, locale))}</b><span>${itemMetaText(cls, item)}</span></div>`;
}

function itemMetaText(cls: string, item: Item): string {
  const locale = currentLocale();
  const set = item.setId ? ` · ${setLabel(item.setId, locale)}` : "";
  const synth = isSynthesizableItem(item) ? "" : ` · ${textLabel("nonSynth", locale)}`;
  const options = itemOptionLabels(item);
  const awaken = item.awakened ? `${textLabel("awakened", locale)} · ` : "";
  return `${awaken}${cls} · ${slotLabel(item.slot, locale)}${set}${synth}${options}`;
}

function itemOptionLabels(item: Item): string {
  const labels = [];
  if (item.engraving) labels.push(optionLabel(item, "engraving", optionName("engraving")));
  if (item.decoration) labels.push(optionLabel(item, "decoration", optionName("decoration")));
  if (item.inscription) labels.push(optionLabel(item, "inscription", optionName("inscription")));
  return labels.length ? ` · ${labels.join("/")}` : "";
}

function itemStats(item: Item): string {
  const entries = Object.entries(itemTotalStats(item)).filter(([, value]) => value);
  const stats = entries.map(([key, value]) => statChip(key as ItemStatKey, Number(value)));
  return `<div class="stat-line">${stats.join("") || `<span>${textLabel("baseStats", currentLocale())}</span>`}</div>`;
}

function itemAffixes(item: Item): string {
  const locale = currentLocale();
  const affixes = item.affixes.map((affix) => {
    const label = `${affixLabel(affix.id, affix.name, locale)} ${statLabel(affix.stat, locale)}`;
    return statChip(affix.stat, affix.value, label);
  });
  return `<div class="affix-line">${affixes.join("") || `<span>${textLabel("noAffixes", locale)}</span>`}</div>`;
}

function inventoryMarketLine(state: SimState, item: Item): string {
  const quote = marketQuoteForState(state, item);
  return `<div class="market-demand">${marketQuoteText(state, item)} · ${goalText("즉시판매", currentLocale())} ${quote.instantPrice}G · ${goalText("선적", currentLocale())} ${quote.shipPrice}G</div>`;
}

function inventoryActions(state: SimState, heroIndex: number, item: Item): string {
  const locale = currentLocale();
  const stashDisabled = state.stash.items.length < state.stash.capacity ? "" : " disabled";
  const shipDisabled = availableShipSlots(state) > 0 ? "" : " disabled";
  return `<div class="item-actions"><button data-action="inventory-stash" data-hero="${heroIndex}" data-slot="${item.slot}"${stashDisabled}>${phrase("보관", locale)}</button><button data-action="market-ship-list" data-hero="${heroIndex}" data-slot="${item.slot}"${shipDisabled}>${goalText("선적", locale)}</button><button data-action="market-sell" data-hero="${heroIndex}" data-slot="${item.slot}">${goalText("판매", locale)}</button><button data-action="cube-salvage" data-hero="${heroIndex}" data-slot="${item.slot}">${goalText("분해", locale)}</button></div>`;
}

function statChip(key: ItemStatKey, value: number, label = statLabel(key, currentLocale())): string {
  return `<span>${label} ${formatValue(value)}</span>`;
}

function renderSkills(state: SimState): string {
  const slots = runeSystemBonus(state.runes).skillSlots;
  const groups = state.heroes.map((hero) => renderSkillGroup(hero, state.skillTactics, slots)).join("");
  return `<div class="skill-grid">${groups}</div>`;
}

function renderRunes(state: SimState): string {
  const cards = runeNodes.map((node) => renderRuneNode(state, node)).join("");
  return `<div class="rune-summary">${runeSummary(state)}</div><div class="rune-grid">${cards}</div>`;
}

function runeSummary(state: SimState): string {
  const locale = currentLocale();
  const bonus = runeSystemBonus(state.runes);
  const chestDisabled = state.rewards.chests > 0 ? "" : " disabled";
  const offlineDisabled = bonus.offlineRate > 0 ? "" : " disabled";
  return `<b>${phrase("룬 포인트", locale)} ${state.runes.points}</b><span>${runeSystemText(state)}</span><button data-action="prestige">${phrase("환생", locale)}</button><button data-action="open-chest"${chestDisabled}>${phrase("상자", locale)}</button>${autoChestButtons(state)}<button data-action="claim-offline"${offlineDisabled}>${phrase("오프라인", locale)}</button>`;
}

function autoChestButtons(state: SimState): string {
  const locale = currentLocale();
  const bonus = runeSystemBonus(state.runes);
  const normal = autoButtonLabel("일반 자동", state.rewards.autoOpenNormal, locale);
  const boss = autoButtonLabel("보스 자동", state.rewards.autoOpenBoss, locale);
  const normalLocked = bonus.autoNormalChest > 0 ? "" : " disabled";
  const bossLocked = bonus.autoBossChest > 0 ? "" : " disabled";
  return `<button data-action="toggle-auto-chest" data-kind="normal"${normalLocked}>${normal}</button><button data-action="toggle-auto-chest" data-kind="boss"${bossLocked}>${boss}</button>`;
}

function autoButtonLabel(label: string, enabled: boolean, locale: Locale): string {
  return `${phrase(label, locale)} ${phrase(enabled ? "켜짐" : "꺼짐", locale)}`;
}

function renderRuneNode(state: SimState, node: (typeof runeNodes)[number]): string {
  const locale = currentLocale();
  const rank = runeRank(state.runes, node.id);
  const max = node.maxRank ?? 1;
  const cost = node.currency === "gold" ? runeRankCost(node, rank) : node.cost;
  const disabled = runeDisabled(state, node, rank, cost);
  const label = rank >= max ? phrase("완료", locale) : node.currency === "gold" ? `${cost}G` : `${cost}P`;
  return `<article class="rune-node"><b>${phrase(node.name, locale)}</b><span>${runeText(node, rank, max)}</span><button data-action="buy-rune" data-rune="${node.id}"${disabled}>${label}</button></article>`;
}

function runeDisabled(state: SimState, node: (typeof runeNodes)[number], rank: number, cost: number): string {
  if (rank >= (node.maxRank ?? 1)) return " disabled";
  return node.currency === "gold" ? (state.player.gold < cost ? " disabled" : "") : state.runes.points < cost ? " disabled" : "";
}

function runeText(node: (typeof runeNodes)[number], rank: number, max: number): string {
  const locale = currentLocale();
  const progress = max > 1 ? ` Lv ${rank}/${max}` : "";
  if (node.reward === "gold") return `${phrase("골드", locale)} ${formatValue(node.value)}${progress}`;
  if (node.reward === "exp") return `EXP ${formatValue(node.value)}${progress}`;
  if (node.system) return `${systemLabel(node.system)} ${formatValue(node.value)}${progress}`;
  return `${statLabel(node.stat as ItemStatKey, locale)} ${formatValue(node.value)}${progress}`;
}

function runeSystemText(state: SimState): string {
  const locale = currentLocale();
  const bonus = runeSystemBonus(state.runes);
  const loot = `${phrase("전리품", locale)} ${formatValue(bonus.itemFind)} · ${phrase("희귀도", locale)} ${formatValue(bonus.rarityLuck)} · ${t("boss", locale)} ${formatValue(bonus.bossReward)}`;
  return `${phrase("환생", locale)} ${state.runes.prestige} · ${phrase("골드룬", locale)} ${state.runes.goldSpent}G · ${phrase("파티", locale)} ${bonus.partySize} · ${phrase("스킬", locale)} ${bonus.skillSlots} · ${loot} · ${chestText(state)}`;
}

function chestText(state: SimState): string {
  const locale = currentLocale();
  const rewards = state.rewards;
  const auto = `${phrase("자동", locale)} ${rewards.autoOpened} · N${autoReadyText(state.tick, rewards.autoNormalReadyTick)}/B${autoReadyText(state.tick, rewards.autoBossReadyTick)}`;
  return `${phrase("상자", locale)} ${rewards.chests} N${rewards.normalChests}/B${rewards.bossChests}/A${rewards.actBossChests} · ${auto}`;
}

function autoReadyText(tick: number, readyTick: number): string {
  const wait = Math.max(0, readyTick - tick);
  return wait <= 0 ? "OK" : `${Math.ceil(wait / 30)}s`;
}

function systemLabel(system: NonNullable<(typeof runeNodes)[number]["system"]>): string {
  return goalText(systemLabelKo(system), currentLocale());
}

function systemLabelKo(system: NonNullable<(typeof runeNodes)[number]["system"]>): string {
  if (system === "partySize") return "파티";
  if (system === "skillSlots") return "스킬";
  if (system === "chestChance") return "상자";
  if (system === "itemFind") return "전리품";
  if (system === "rarityLuck") return "희귀도";
  if (system === "bossReward") return "보스";
  if (system === "autoNormalChest") return "일반 자동";
  if (system === "autoBossChest") return "보스 자동";
  return "오프라인";
}

function renderCube(state: SimState): string {
  const items = state.heroes.flatMap((hero, index) => itemSlots.map((slot) => renderCubeItem(hero, index, slot, state))).join("");
  return `<div class="cube-summary">${cubeSummary(state)}</div><div class="cube-actions">${cubeCraftButtons(state)}${cubeOfferButtons(state)}${cubeStashSynthesisButton(state)}</div><div class="item-grid">${items || emptyPanel(phrase("분해할 장비 없음", currentLocale()))}</div>`;
}

function cubeSummary(state: SimState): string {
  const cube = state.cube;
  const locale = currentLocale();
  const labels = ["제작", "분해", "강화", "합성", "각성", "각인", "장식", "명문", "연금", "제거", "봉헌"].map((key) => phrase(key, locale));
  return `<b>Lv ${cube.level} · ${phrase("재료", locale)} ${cube.dust}</b><span>${labels[0]} ${cube.crafts} · ${labels[1]} ${cube.salvages} · ${labels[2]} ${cube.enhancements} · ${labels[3]} ${cube.fusions} · ${labels[4]} ${cube.awakenings} · ${labels[5]} ${cube.engravings} · ${labels[6]} ${cube.decorations} · ${labels[7]} ${cube.inscriptions} · ${labels[8]} ${cube.alchemies} · ${labels[9]} ${cube.extractions} · ${labels[10]} ${cube.offerings}</span>`;
}

function cubeCraftButtons(state: SimState): string {
  const disabled = state.cube.dust < cubeCraftCost ? " disabled" : "";
  const label = goalText("제작", currentLocale());
  return itemSlots.map((slot) => `<button data-action="cube-craft" data-hero="0" data-slot="${slot}"${disabled}>${slotLabel(slot, currentLocale())} ${label} ${cubeCraftCost}</button>`).join("");
}

function cubeOfferButtons(state: SimState): string {
  const locked = state.cube.level < cubeOfferLevel || state.player.gold < cubeOfferCost ? " disabled" : "";
  const label = goalText("봉헌", currentLocale());
  return itemSlots.map((slot) => `<button data-action="cube-offer" data-slot="${slot}"${locked}>${slotLabel(slot, currentLocale())} ${label} ${cubeOfferCost}G</button>`).join("");
}

function cubeStashSynthesisButton(state: SimState): string {
  const locale = currentLocale();
  const target = cubeStashSynthesisTarget(state);
  const disabled = target ? "" : " disabled";
  const rarity = target ? rarityMeta[target.rarity].label : phrase("부족", locale);
  const data = target ? ` data-rarity="${target.rarity}"` : "";
  return `<button data-action="cube-synthesize-stash"${data}${disabled}>${phrase("보관합성", locale)} ${rarity} ${cubeStashSynthesisCount}</button>`;
}

function cubeStashSynthesisTarget(state: SimState): { rarity: OriginalItemRarity } | undefined {
  for (const rarity of rarities.slice(0, -1)) {
    const count = state.stash.items.filter((item) => !item.locked && originalRarity(item) === rarity && isSynthesizableItem(item)).length;
    if (count >= cubeStashSynthesisCount) return { rarity };
  }
  return undefined;
}

function originalRarity(item: Item): OriginalItemRarity | undefined {
  return rarities[rarityRank(item.rarity)];
}

function renderCubeItem(hero: HeroEntity, heroIndex: number, slot: EquipmentSlot, state: SimState): string {
  const item = hero.equipment?.[slot];
  if (!item) return "";
  return `<article class="item-card" style="--rarity:${rarityColor(item)}">${itemHead(hero, item)}${itemStats(item)}${cubeButtons(heroIndex, slot, item, state)}</article>`;
}

function cubeButtons(heroIndex: number, slot: EquipmentSlot, item: Item, state: SimState): string {
  const locale = currentLocale();
  const enhanceDisabled = state.cube.dust < cubeEnhanceCost ? " disabled" : "";
  const fuseDisabled = canFuse(state, heroIndex, slot) ? "" : " disabled";
  const awakenDisabled = canAwaken(state, heroIndex, slot) ? "" : " disabled";
  const engrave = optionDisabled(state, heroIndex, slot, "engraving", cubeEngraveCost);
  const decorate = optionDisabled(state, heroIndex, slot, "decoration", cubeDecorateCost);
  const inscribe = optionDisabled(state, heroIndex, slot, "inscription", cubeInscribeCost);
  return `<div class="cube-buttons"><button data-action="cube-enhance" data-hero="${heroIndex}" data-slot="${slot}"${enhanceDisabled}>${phrase("강화", locale)} ${cubeEnhanceCost}</button><button data-action="cube-fuse" data-hero="${heroIndex}" data-slot="${slot}"${fuseDisabled}>${phrase("합성", locale)} ${cubeFuseCost}</button><button data-action="cube-awaken" data-hero="${heroIndex}" data-slot="${slot}"${awakenDisabled}>${phrase("각성", locale)} ${cubeAwakenCost}</button><button data-action="cube-engrave" data-hero="${heroIndex}" data-slot="${slot}"${engrave}>${phrase("각인", locale)} ${cubeEngraveCost}</button><button data-action="cube-decorate" data-hero="${heroIndex}" data-slot="${slot}"${decorate}>${phrase("장식", locale)} ${cubeDecorateCost}</button><button data-action="cube-inscribe" data-hero="${heroIndex}" data-slot="${slot}"${inscribe}>${phrase("명문", locale)} ${cubeInscribeCost}</button>${extractButtons(heroIndex, slot, item, state)}<button data-action="cube-alchemy" data-hero="${heroIndex}" data-slot="${slot}">${phrase("연금", locale)}</button><button data-action="cube-salvage" data-hero="${heroIndex}" data-slot="${slot}">${phrase("분해", locale)}</button></div>`;
}

function canFuse(state: SimState, heroIndex: number, slot: EquipmentSlot): boolean {
  const target = state.heroes[heroIndex]?.equipment?.[slot];
  const hasDonor = state.heroes.some((hero, index) => index !== heroIndex && isSynthPair(target, hero.equipment?.[slot]));
  return isSynthesizableItem(target) && hasDonor && state.cube.dust >= cubeFuseCost;
}

function isSynthPair(target: Item | undefined, donor: Item | undefined): boolean {
  return Boolean(target && donor && isSynthesizableItem(target) && isSynthesizableItem(donor));
}

function canAwaken(state: SimState, heroIndex: number, slot: EquipmentSlot): boolean {
  const item = state.heroes[heroIndex]?.equipment?.[slot];
  return Boolean(item && !item.awakened && state.cube.dust >= cubeAwakenCost);
}

function optionDisabled(state: SimState, heroIndex: number, slot: EquipmentSlot, key: "engraving" | "decoration" | "inscription", cost: number): string {
  const item = state.heroes[heroIndex]?.equipment?.[slot];
  if (key === "inscription") return item && state.cube.dust >= cost ? "" : " disabled";
  return item && cubeOptionCount(item, key) < cubeOptionSlots && state.cube.dust >= cost ? "" : " disabled";
}

function extractButtons(heroIndex: number, slot: EquipmentSlot, item: Item, state: SimState): string {
  const locale = currentLocale();
  const disabled = state.cube.level < cubeExtractLevel || state.player.gold < cubeExtractCost ? " disabled" : "";
  return optionPairs(item).map(([key, label]) => `<button data-action="cube-extract" data-hero="${heroIndex}" data-slot="${slot}" data-option="${key}"${disabled}>${label} ${phrase("제거", locale)}</button>`).join("");
}

function optionPairs(item: Item): Array<["engraving" | "decoration" | "inscription", string]> {
  const pairs: Array<["engraving" | "decoration" | "inscription", string]> = [
    ["engraving", optionLabel(item, "engraving", optionName("engraving"))],
    ["decoration", optionLabel(item, "decoration", optionName("decoration"))],
    ["inscription", optionLabel(item, "inscription", optionName("inscription"))],
  ];
  return pairs.filter(([key]) => item[key]);
}

function optionLabel(item: Item, key: "engraving" | "decoration" | "inscription", label: string): string {
  return `${label} ${cubeOptionCount(item, key)}/${cubeOptionSlots}`;
}

function optionName(key: "engraving" | "decoration" | "inscription"): string {
  const names = { engraving: "각인", decoration: "장식", inscription: "명문" };
  return goalText(names[key], currentLocale());
}

function renderAchievements(state: SimState): string {
  const unlocked = new Set(state.achievements.unlocked);
  const items = achievementDefs.map((def) => renderAchievement(def, unlocked.has(def.id))).join("");
  return `<div class="achievement-summary">${achievementSummary(state)}</div><div class="achievement-grid">${items}</div>`;
}

function achievementSummary(state: SimState): string {
  const done = state.achievements.unlocked.length;
  return `<b>${done}/${achievementDefs.length}</b><span>${goalText("처치", currentLocale())} ${state.achievements.kills} · ${t("boss", currentLocale())} ${state.achievements.bossKills} · ${goalText("골드", currentLocale())} ${state.achievements.goldEarned}</span>`;
}

function renderAchievement(def: (typeof achievementDefs)[number], unlocked: boolean): string {
  const locale = currentLocale();
  const state = unlocked ? textLabel("complete", locale) : textLabel("locked", locale);
  const cls = unlocked ? " unlocked" : "";
  return `<article class="achievement-item${cls}"><b>${escapeHtml(achievementTitle(def, locale))}</b><span>${escapeHtml(achievementBody(def, locale))}</span><em>${state}</em></article>`;
}

function renderMarket(state: SimState): string {
  const locale = currentLocale();
  const buys = state.market.listings.map((listing) => renderMarketListing(state, listing)).join("");
  const sells = state.heroes.flatMap((hero, index) => itemSlots.map((slot) => renderMarketSell(state, hero, index, slot))).join("");
  return `<div class="market-summary">${marketSummary(state)}</div>${renderMarketDemandHistory(state)}<div class="market-actions"><button data-action="market-refresh">${phrase("갱신", locale)}</button><button data-action="market-ship-collect"${shipCollectDisabled(state)}>${phrase("수금", locale)}</button></div>${renderShipListings(state)}<div class="item-grid">${buys || emptyPanel(phrase("거래소 갱신 필요", locale))}</div><div class="market-sells">${sells}</div>`;
}

function marketSummary(state: SimState): string {
  const locale = currentLocale();
  const market = state.market;
  const open = availableShipSlots(state);
  const wait = nextShipWait(state);
  const demand = marketDemandSummary(state);
  return `<b>${state.player.gold}G · ${phrase("슬롯", locale)} ${open}/${tradeShipSlots}</b><span>${demand} · ${phrase("구매", locale)} ${market.bought} · ${phrase("판매", locale)} ${market.sold} · ${phrase("선적", locale)} ${market.listed} · ${phrase("수금", locale)} ${market.collected} · ${phrase("갱신", locale)} ${market.refreshed} · ${phrase("다음", locale)} ${wait}</span>`;
}

function marketDemandSummary(state: SimState): string {
  const locale = currentLocale();
  const event = marketDemandEvent(state);
  const bonus = percentValue(event.multiplierBonus);
  return `${phrase("인기", locale)} ${slotLabel(event.slot, locale)} +${bonus} · ${phrase("전환", locale)} ${event.nextIn}T`;
}

function renderMarketDemandHistory(state: SimState): string {
  const locale = currentLocale();
  const rows = marketDemandHistory(state).map((entry) => {
    const stateLabel = entry.active ? phrase("현재", locale) : phrase("이전", locale);
    const bonus = percentValue(entry.multiplierBonus);
    return `<span data-active="${entry.active}">${stateLabel} ${slotLabel(entry.slot, locale)} +${bonus}</span>`;
  }).join("");
  return `<div class="market-demand-history"><b>${phrase("최근 수요", locale)}</b>${rows}</div>`;
}

function renderShipListings(state: SimState): string {
  const rows = state.market.shipListings.map((listing) => renderShipListing(state, listing)).join("");
  return `<div class="market-ship">${rows || `<span>${phrase("선적 대기 없음", currentLocale())}</span>`}</div>`;
}

function renderShipListing(state: SimState, listing: SimState["market"]["shipListings"][number]): string {
  const locale = currentLocale();
  const remain = Math.max(0, (listing.readyTick ?? state.tick) - state.tick);
  const status = remain === 0 ? goalText("도착", locale) : `${remain}T`;
  const slot = (listing.shipSlot ?? 0) + 1;
  return `<article class="ship-listing"><b>S${slot} ${escapeHtml(itemLabel(listing.item, locale))}</b><span>${listing.price}G · ${listingQuoteText(listing)} · ${shipChanceForListing(listing)} · ${status}</span>${itemOriginLine(listing.item)}</article>`;
}

function renderMarketListing(state: SimState, listing: SimState["market"]["listings"][number]): string {
  const label = goalText("구매", currentLocale());
  const disabled = state.player.gold < listing.price ? " disabled" : "";
  return `<article class="item-card" style="--rarity:${rarityColor(listing.item)}">${marketItemHead(listing.item)}${itemOriginLine(listing.item)}${marketDemand(state, listing.item)}${itemStats(listing.item)}${itemAffixes(listing.item)}<div class="market-buttons"><button data-action="market-buy" data-listing="${listing.id}"${disabled}>${label} ${listing.price}G</button></div></article>`;
}

function marketItemHead(item: Item): string {
  const locale = currentLocale();
  return `<div class="item-head"><b>${escapeHtml(itemLabel(item, locale))}</b><span>${t("market", locale)} · ${slotLabel(item.slot, locale)}</span></div>`;
}

function marketDemand(state: SimState, item: Item): string {
  const quote = marketQuoteForState(state, item);
  return `<div class="market-demand">${marketQuoteText(state, item)}${demandItemText(state, item)} · ${shipChanceText(state, item)} · ${goalText("선적", currentLocale())} ${quote.shipPrice}G</div>`;
}

function marketQuoteText(state: SimState, item: Item): string {
  const locale = currentLocale();
  return `${phrase("시장", locale)} ${rarityLabel(item.rarity, locale)} x${marketQuoteForState(state, item).multiplier.toFixed(2)}`;
}

function demandItemText(state: SimState, item: Item): string {
  const event = marketDemandEvent(state);
  return item.slot === event.slot ? ` · ${phrase("인기", currentLocale())} +${percentValue(event.multiplierBonus)}` : "";
}

function shipChanceText(state: SimState, item: Item): string {
  return `${phrase("성공률", currentLocale())} ${Math.round(marketQuoteForState(state, item).shipChance * 100)}%`;
}

function listingQuoteText(listing: SimState["market"]["shipListings"][number]): string {
  const locale = currentLocale();
  return `${phrase("시장", locale)} ${rarityLabel(listing.item.rarity, locale)} x${marketQuoteForListing(listing).multiplier.toFixed(2)}`;
}

function shipChanceForListing(listing: SimState["market"]["shipListings"][number]): string {
  return `${phrase("성공률", currentLocale())} ${Math.round(marketQuoteForListing(listing).shipChance * 100)}%`;
}

function renderMarketSell(state: SimState, hero: HeroEntity, heroIndex: number, slot: EquipmentSlot): string {
  const item = hero.equipment?.[slot];
  if (!item) return "";
  const locale = currentLocale();
  const quote = marketQuoteForState(state, item);
  const shipDisabled = availableShipSlots(state) > 0 ? "" : " disabled";
  const head = `${classLabel(hero.cls, locale)} ${slotLabel(slot, locale)}`;
  return `<button data-action="market-sell" data-hero="${heroIndex}" data-slot="${slot}">${head} ${goalText("즉시판매", locale)} ${quote.instantPrice}G</button><button data-action="market-ship-list" data-hero="${heroIndex}" data-slot="${slot}"${shipDisabled}>${head} ${goalText("선적", locale)} ${quote.shipPrice}G · ${shipChanceText(state, item)}</button>`;
}

function shipCollectDisabled(state: SimState): string {
  return state.market.shipListings.some((listing) => (listing.readyTick ?? 0) <= state.tick) ? "" : " disabled";
}

function availableShipSlots(state: SimState): number {
  const occupied = new Set(state.market.shipListings.map((listing) => listing.shipSlot).filter((slot) => slot !== undefined));
  return state.market.shipSlotReadyTicks.filter((tick, index) => tick <= state.tick && !occupied.has(index)).length;
}

function nextShipWait(state: SimState): string {
  if (availableShipSlots(state) > 0) return phrase("가능", currentLocale());
  const next = Math.min(...state.market.shipSlotReadyTicks, state.tick + tradeShipListingIntervalTicks);
  return `${Math.max(0, next - state.tick)}T`;
}

function renderPets(state: SimState): string {
  const unlocked = new Set(state.pets.unlocked);
  const cards = petDefs.map((pet) => renderPet(state, pet, unlocked.has(pet.id))).join("");
  const supporter = supporterPetDefs.filter((pet) => state.pets.active === pet.id).map((pet) => renderSupporterPet(pet, state)).join("");
  return `<div class="pet-summary">${petSummary(state)}</div><div class="pet-grid">${cards}${supporter}</div>`;
}

function petSummary(state: SimState): string {
  const bonus = supporterRewardBonus(state.pets);
  const active = activePetName(state);
  return `<b>${state.pets.unlocked.length}/${petDefs.length}+${activeSupporterCount(state)}</b><span>${phrase("동행", currentLocale())} ${active} · ${supporterBonusText(bonus)}</span>`;
}

function activeSupporterCount(state: SimState): number {
  return supporterPetDefs.some((pet) => pet.id === state.pets.active) ? 1 : 0;
}

function renderPet(state: SimState, pet: (typeof petDefs)[number], unlocked: boolean): string {
  const locale = currentLocale();
  const offer = petOffer(state, pet.id);
  const status = unlocked ? phrase("완료", locale) : `${offer.kills}/${offer.required} · ${offer.cost}G`;
  const cls = [unlocked ? "unlocked" : "", state.pets.active === pet.id ? "active" : ""].filter(Boolean).join(" ");
  const button = petButton(pet.id, unlocked, state.pets.active === pet.id, offer);
  return `<article class="pet-card ${cls}"><b>${phrase(pet.name, locale)}</b><span>${statText(pet.bonus)}</span><em>${status}</em>${button}</article>`;
}

function renderSupporterPet(pet: (typeof supporterPetDefs)[number], state?: SimState): string {
  const locale = currentLocale();
  const active = state?.pets.active === pet.id;
  const cls = `pet-card supporter${active ? " unlocked active" : ""}`;
  return `<article class="${cls}"><b>${phrase(pet.name, locale)}</b><span>${supporterBonusText(pet.bonus)}</span><em>${phrase("지원자 팩", locale)}</em>${petButton(pet.id, active, active)}</article>`;
}

function petButton(id: string, unlocked: boolean, active: boolean, offer?: PetOffer): string {
  const locale = currentLocale();
  if (unlocked) {
    const label = active ? phrase("선택됨", locale) : phrase("선택", locale);
    return `<button data-action="pet-select" data-pet="${id}"${active ? " disabled" : ""}>${label}</button>`;
  }
  const ready = offer?.canBuy ?? false;
  const label = ready ? `${phrase("구매", locale)} ${offer?.cost ?? 0}G` : petBlockedLabel(offer, locale);
  return `<button data-action="pet-buy" data-pet="${id}"${ready ? "" : " disabled"}>${label}</button>`;
}

function petBlockedLabel(offer: PetOffer | undefined, locale: Locale): string {
  if (!offer?.killReady) return `${offer?.kills ?? 0}/${offer?.required ?? 0}`;
  return `${phrase("골드", locale)} ${offer.cost}G`;
}

function activePetName(state: SimState): string {
  const id = state.pets.active;
  const found = [...petDefs, ...supporterPetDefs].find((pet) => pet.id === id);
  return found ? phrase(found.name, currentLocale()) : phrase("없음", currentLocale());
}

function supporterBonusText(bonus: ReturnType<typeof supporterRewardBonus>): string {
  const parts = [
    bonus.exp > 0 ? `EXP +${percentValue(bonus.exp)}` : "",
    bonus.gold > 0 ? `${phrase("골드", currentLocale())} +${percentValue(bonus.gold)}` : "",
    bonus.commonChest > 0 ? `${phrase("일반 상자", currentLocale())} +${percentValue(bonus.commonChest)}` : "",
  ].filter(Boolean);
  return parts.join(" · ");
}

function percentValue(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function renderPortal(state: SimState): string {
  const buttons = state.portal.unlocked.map((key) => renderPortalKey(state, key)).join("");
  return `<div class="portal-summary">${portalSummary(state)}</div><div class="portal-grid">${buttons}</div>`;
}

function portalSummary(state: SimState): string {
  const locale = currentLocale();
  const plan = bossFarmPlan(state);
  return `<b>${portalLabel(stageKey(state.progress))}</b><span>${phrase("이동", locale)} ${state.portal.travels} · ${goalText("드랍", locale)} ${plan.loot.label} · ${farmPlanText(plan, locale)}</span>`;
}

function renderPortalKey(state: SimState, key: string): string {
  const progress = progressFromPortalKey(key);
  const plan = bossFarmPlan(state, progress);
  const active = key === stageKey(state.progress) ? " active" : "";
  return `<article class="portal-card${active}" data-boss-loot="${escapeHtml(plan.loot.label)}" data-farm-target="${escapeHtml(plan.detail)}"><b>${portalLabel(key)}</b><span>${portalRouteText(progress, plan)}</span><button data-action="portal-travel" data-key="${key}">${phrase("이동", currentLocale())}</button></article>`;
}

function portalRouteText(progress: SimState["progress"], plan: BossFarmPlan): string {
  const locale = currentLocale();
  const route = `${regionFor(progress).name} · ${regionRoute(progress)}`;
  return `${route} · ${goalText("드랍", locale)} ${plan.loot.label} · ${farmPlanText(plan, locale)}`;
}

function farmPlanText(plan: BossFarmPlan, locale: Locale): string {
  return goalText(plan.detail, locale);
}

function progressFromPortalKey(key: string): SimState["progress"] {
  const [difficulty, act, stage] = key.split("-").map((part) => Math.max(1, Math.floor(Number(part) || 1)));
  return { difficulty, act, stage, stageKills: 0, bossKills: 0, stageStartedTick: 0 };
}

function renderMailbox(state: SimState): string {
  const rows = state.mailbox.messages.map(renderMail).join("");
  const wait = mailboxRefreshWait(state);
  const disabled = wait > 0 ? " disabled" : "";
  const locale = currentLocale();
  const label = wait > 0 ? `${phrase("대기", locale)} ${wait}T` : phrase("수신", locale);
  const notice = renderIntegrityNotice(state.integrity);
  return `${notice}<div class="mailbox-summary">${mailboxSummary(state)}</div><div class="mailbox-actions"><button data-action="mailbox-refresh"${disabled}>${label}</button></div><div class="mailbox-grid">${rows || emptyPanel(phrase("도착한 우편 없음", locale))}</div>`;
}

function renderSettings(state: SimState): string {
  const audio = state.audio;
  const locale = currentLocale();
  return [
    renderLocaleControl(locale),
    renderSoundtrackControl(audio, locale),
    `<div class="settings-summary">${audioSummary(audio, locale)}</div>`,
    `<div class="audio-grid">${renderAudioControls(audio, locale)}</div>`,
    `<div class="settings-actions">${renderAudioActions(audio, locale)}</div>`,
    renderSaveReset(state, locale),
    renderBackup(window.cloudStatus?.(), locale),
  ].join("");
}

function renderSaveReset(state: SimState, locale: Locale): string {
  const title = locale === "ko" ? "새 게임" : "New game";
  const detail = locale === "ko" ? "로컬 세이브 삭제 후 캐릭터 선택부터 시작" : "Delete local save and return to class select";
  return `<div class="settings-summary save-reset"><b>${title}</b><span>Lv ${state.player.level} · ${state.player.gold}G · ${detail}</span></div><div class="settings-actions save-reset"><button data-action="save-reset">${title}</button></div>`;
}

function renderLocaleControl(locale: Locale): string {
  const options = supportedLocales.map((item) => `<option value="${item.id}"${item.id === locale ? " selected" : ""}>${item.name}</option>`);
  return `<label class="locale-control"><span>${t("language", locale)}</span><select data-locale="ui">${options.join("")}</select></label>`;
}

function renderStash(state: SimState): string {
  const stash = state.stash;
  const items = stashViewItems(stash).map((item) => renderStashItem(state, item)).join("");
  return `<div class="stash-summary">${stashSummary(state)}</div>${renderStashControls(state)}<div class="stash-grid">${items || emptyPanel(goalText("보관 장비 없음", currentLocale()))}</div>`;
}

function stashSummary(state: SimState): string {
  const locale = currentLocale();
  const stash = state.stash;
  return `<b>${stash.items.length}/${stash.capacity}</b><span>${phrase("보관", locale)} ${stash.stored} · ${phrase("판매", locale)} ${stash.sold} · ${phrase("분해", locale)} ${stash.salvaged} · ${phrase("폐기", locale)} ${stash.discarded}</span>`;
}

function renderStashControls(state: SimState): string {
  const locale = currentLocale();
  const stash = state.stash;
  return `<div class="stash-toolbar">${stashStrategyRow(state, locale)}${stashShipStrategyRow(state, locale)}${stashPolicyRow(stash, locale)}${stashFilterRow(stash, locale)}${stashSortRow(stash, locale)}</div>`;
}

function stashStrategyRow(state: SimState, locale: Locale): string {
  const plan = stashAutoEquipPlan(state);
  const disabled = plan.count > 0 ? "" : " disabled";
  const heroes = plan.heroes.slice(0, 3).map((cls) => classLabel(cls as HeroClass, locale)).join(" · ");
  const detail = plan.count > 0 ? `${phrase("업그레이드", locale)} ${plan.count} · +${plan.totalGain}${heroes ? ` · ${heroes}` : ""}` : phrase("보관 유지", locale);
  return `<div class="stash-chip-row stash-strategy"><b>${phrase("장비 전략", locale)}</b><span>${escapeHtml(detail)}</span><button data-action="stash-equip-set"${disabled}>${phrase("추천 일괄장착", locale)}</button></div>`;
}

function stashShipStrategyRow(state: SimState, locale: Locale): string {
  const plan = stashShipPlan(state);
  const disabled = plan.count > 0 ? "" : " disabled";
  const value = plan.totalValue > 0 ? `${plan.totalValue}G` : nextShipWait(state);
  const detail = `${phrase("인기", locale)} ${slotLabel(plan.hotSlot, locale)} · ${phrase("선적", locale)} ${plan.count} · ${value}`;
  return `<div class="stash-chip-row stash-ship-strategy"><b>${phrase("수요 선적", locale)}</b><span>${escapeHtml(detail)}</span><button data-action="stash-ship-recommended"${disabled}>${phrase("수요 일괄선적", locale)}</button></div>`;
}

function stashPolicyRow(stash: SimState["stash"], locale: Locale): string {
  const toggle = stashButton("stash-auto-salvage", {}, phrase("자동분해", locale), stash.autoSalvage);
  const ship = stashButton("stash-auto-ship", {}, phrase("자동선적", locale), stash.autoShip);
  const ranks = stashAutoRanks.map((rank) => stashButton("stash-auto-rank", { rank }, `${rank} 이하`, rank === stash.autoSalvageMaxRank)).join("");
  return `<div class="stash-policy"><b>${phrase("정리", locale)}</b>${toggle}${ship}${ranks}</div>`;
}

function stashFilterRow(stash: SimState["stash"], locale: Locale): string {
  const buttons = stashFilters.map((filter) => stashButton("stash-filter", { filter }, stashFilterLabel(filter, locale), filter === stash.filter)).join("");
  return `<div class="stash-chip-row"><b>${phrase("필터", locale)}</b>${buttons}</div>`;
}

function stashSortRow(stash: SimState["stash"], locale: Locale): string {
  const buttons = stashSorts.map((sort) => stashButton("stash-sort", { sort }, stashSortLabel(sort, locale), sort === stash.sort)).join("");
  return `<div class="stash-chip-row"><b>${phrase("정렬", locale)}</b>${buttons}</div>`;
}

function stashButton(action: string, data: Record<string, string>, label: string, active: boolean): string {
  const attrs = Object.entries(data).map(([key, value]) => ` data-${key}="${escapeHtml(value)}"`).join("");
  return `<button data-action="${action}"${attrs}${active ? ' data-active="true"' : ""}>${escapeHtml(label)}</button>`;
}

function stashFilterLabel(filter: StashFilter, locale: Locale): string {
  return filter === "all" ? phrase("전체", locale) : slotLabel(filter, locale);
}

function stashSortLabel(sort: StashSort, locale: Locale): string {
  if (sort === "rarity") return phrase("희귀도", locale);
  if (sort === "new") return phrase("신규", locale);
  return phrase("점수", locale);
}

function renderStashItem(state: SimState, item: Item): string {
  const advice = stashAdviceText(state, item);
  const locked = item.locked ? " locked" : "";
  const action = stashActionText(state, item);
  return `<article class="item-card stash-card${locked}" style="--rarity:${rarityColor(item)}">${stashItemHead(item)}${itemOriginLine(item)}${action}${advice}${itemStats(item)}${itemAffixes(item)}${stashButtons(state, item)}</article>`;
}

function stashItemHead(item: Item): string {
  const locale = currentLocale();
  const score = `${phrase("점수", locale)} ${itemScore(item)}`;
  const locked = item.locked ? ` · ${phrase("잠금", locale)}` : "";
  return `<div class="item-head"><b>${escapeHtml(itemLabel(item, locale))}</b><span>${slotLabel(item.slot, locale)} · ${score}${locked}</span></div>`;
}

function stashButtons(state: SimState, item: Item): string {
  const locale = currentLocale();
  const disabled = item.locked ? " disabled" : "";
  const active = item.locked ? ' data-active="true"' : "";
  const label = item.locked ? phrase("잠금", locale) : phrase("보호", locale);
  return `<div class="stash-buttons"><button data-action="stash-lock" data-item="${item.id}"${active}>${label}</button><button data-action="stash-equip" data-item="${item.id}"${disabled}>${goalText("추천장착", locale)}</button>${stashShipButton(state, item, disabled)}<button data-action="stash-sell" data-item="${item.id}"${disabled}>${goalText("판매", locale)}</button><button data-action="stash-salvage" data-item="${item.id}"${disabled}>${goalText("분해", locale)}</button></div>`;
}

function stashShipButton(state: SimState, item: Item, locked: string): string {
  const slotLocked = availableShipSlots(state) > 0 ? "" : " disabled";
  const disabled = locked || slotLocked;
  const quote = marketQuoteForState(state, item);
  const label = `${goalText("선적", currentLocale())} ${quote.shipPrice}G · ${shipChanceText(state, item)}`;
  return `<button data-action="stash-ship-list" data-item="${item.id}"${disabled}>${label}</button>`;
}

function stashAdviceText(state: SimState, item: Item): string {
  const locale = currentLocale();
  if (item.locked) return `<div class="stash-advice locked">${phrase("잠금", locale)} · ${phrase("보관 유지", locale)}</div>`;
  const advice = stashItemAdvice(state, item);
  if (!advice.hero || advice.gain <= 0) return `<div class="stash-advice">${phrase("보관 유지", locale)} · ${phrase("현재보다 낮음", locale)}</div>`;
  const cls = classLabel(advice.hero.cls as HeroClass, locale);
  const reasons = advice.reasons.map((reason) => stashAdviceReasonText(reason, locale)).join(" · ");
  const compare = stashCompareText(advice, locale);
  return `<div class="stash-advice">${phrase("추천", locale)} ${cls} +${advice.gain} · ${reasons}</div>${compare}`;
}

function stashCompareText(advice: ReturnType<typeof stashItemAdvice>, locale: Locale): string {
  const current = advice.currentItem ? itemLabel(advice.currentItem, locale) : phrase("비어 있음", locale);
  const score = `${advice.current}→${advice.score}`;
  const gain = formatValue(advice.rawGain);
  return `<div class="stash-compare">${phrase("교체", locale)} ${escapeHtml(current)} · ${phrase("비교", locale)} ${score} (${gain})</div>`;
}

function stashActionText(state: SimState, item: Item): string {
  const locale = currentLocale();
  const action = stashRecommendedAction(state, item);
  return `<div class="stash-action" data-kind="${action.kind}">${phrase("추천 행동", locale)} · ${stashActionLabel(action, locale)}</div>`;
}

function stashActionLabel(action: StashRecommendedAction, locale: Locale): string {
  if (action.kind === "equip") return `${phrase("장착", locale)} ${formatValue(action.value)}`;
  if (action.kind === "ship") return `${goalText("선적", locale)} ${action.value}G`;
  return phrase("보관 유지", locale);
}

function stashAdviceReasonText(reason: StashAdviceReason, locale: Locale): string {
  if (reason.kind === "stat" && reason.stat) return `${statLabel(reason.stat, locale)} ${formatValue(reason.delta ?? 0)}`;
  if (reason.kind === "set") return `${phrase("세트", locale)} ${reason.value ?? ""}`;
  if (reason.kind === "preferred") return phrase("직업 적합", locale);
  return `${phrase("점수", locale)} ${formatValue(reason.delta ?? 0)}`;
}

function renderStats(state: SimState): string {
  const stats = visibleStats(state).map(renderStatCard).join("");
  const locale = currentLocale();
  return `<div class="stats-summary"><b>${phrase("누적 통계", locale)}</b><span>${phrase("성장/전투/경제/시스템 기록", locale)}</span></div><div class="stats-grid">${stats}</div>`;
}

function renderStatCard(card: StatCard): string {
  const locale = currentLocale();
  return `<article class="stats-card" data-stat="${card.id}"><b>${escapeHtml(phrase(card.title, locale))}</b><strong>${escapeHtml(phrase(card.value, locale))}</strong><span>${escapeHtml(goalText(card.detail, locale))}</span></article>`;
}

function renderBackup(backup: CloudBackup | undefined, locale: Locale): string {
  const restoreDisabled = backup ? "" : " disabled";
  const actions = [
    `<button data-action="cloud-backup">${t("backup", locale)}</button>`,
    `<button data-action="cloud-restore"${restoreDisabled}>${t("restore", locale)}</button>`,
    `<button data-action="cloud-delete"${restoreDisabled}>${t("delete", locale)}</button>`,
  ].join("");
  return `<div class="backup-summary">${backupSummary(backup, locale)}</div><div class="backup-actions">${actions}</div>`;
}

function backupSummary(backup: CloudBackup | undefined, locale: Locale): string {
  if (!backup) return `<b>${t("noBackup", locale)}</b><span>${t("backupHelp", locale)}</span>`;
  const s = backup.summary;
  const time = backup.savedAt.slice(0, 16).replace("T", " ");
  return `<b>${t("localBackup", locale)}</b><span>${time} · Lv ${s.level} · T${s.difficulty} A${s.act}-${s.stage} · ${s.gold}G</span>`;
}

function audioSummary(audio: AudioSettings, locale: Locale): string {
  const state = audio.muted ? t("muted", locale) : t("playing", locale);
  return `<b>${state}</b><span>OST ${soundtrackName(audio.soundtrack, locale)} · ${t("master", locale)} ${percent(audio.master)} · ${t("bgm", locale)} ${percent(audio.bgm)} · ${t("sfx", locale)} ${percent(audio.sfx)}</span>`;
}

function renderSoundtrackControl(audio: AudioSettings, locale: Locale): string {
  const options = soundtrackTracks.map((track) => {
    const selected = track.id === audio.soundtrack ? " selected" : "";
    return `<option value="${track.id}"${selected}>${soundtrackName(track.id, locale)}</option>`;
  });
  return `<label class="soundtrack-control"><span>OST</span><select data-audio-track="soundtrack">${options.join("")}</select></label>`;
}

function soundtrackName(id: SoundtrackId, locale: Locale): string {
  const title = soundtrackTrack(id).title;
  return locale === "ko" ? title.ko : title.en;
}

function renderAudioControls(audio: AudioSettings, locale: Locale): string {
  return [
    renderAudioSlider(audio, "master", t("master", locale)),
    renderAudioSlider(audio, "bgm", t("bgm", locale)),
    renderAudioSlider(audio, "sfx", t("sfx", locale)),
  ].join("");
}

function renderAudioActions(audio: AudioSettings, locale: Locale): string {
  const muteLabel = audio.muted ? t("unmute", locale) : t("mute", locale);
  return `<button data-action="audio-muted" data-next-muted="${!audio.muted}">${muteLabel}</button><button data-action="audio-reset">${t("reset", locale)}</button>`;
}

function renderAudioSlider(audio: AudioSettings, key: keyof Pick<AudioSettings, "master" | "bgm" | "sfx">, label: string): string {
  return `<label class="audio-control"><span>${label}</span><input data-audio="${key}" type="range" min="0" max="100" value="${percent(audio[key])}"><em>${percent(audio[key])}</em></label>`;
}

function percent(value: number): number {
  return Math.round(value * 100);
}

function mailboxSummary(state: SimState): string {
  const mailbox = state.mailbox;
  return `<b>${mailbox.messages.length}</b><span>${goalText("수령", currentLocale())} ${mailbox.claimed} · ${goalText("확인", currentLocale())} ${mailbox.refreshes} · ${mailboxRefreshLabel(state)}</span>`;
}

function mailboxRefreshLabel(state: SimState): string {
  const wait = mailboxRefreshWait(state);
  return wait > 0 ? `${goalText("다음", currentLocale())} ${wait}T` : goalText("즉시 가능", currentLocale());
}

function renderMail(message: SimState["mailbox"]["messages"][number]): string {
  const locale = currentLocale();
  const disabled = message.claimed ? " disabled" : "";
  const label = message.claimed ? textLabel("complete", locale) : goalText("받기", locale);
  const title = goalText(message.title, locale);
  return `<article class="mailbox-card"><b>${escapeHtml(title)}</b><span>${mailText(message)}</span>${itemOriginLine(message.item)}<button data-action="mailbox-claim" data-mail="${message.id}"${disabled}>${label}</button></article>`;
}

function renderIntegrityNotice(integrity?: IntegrityState): string {
  if (!integrity || integrity.acknowledged || integrity.cleanedItems <= 0) return "";
  const locale = currentLocale();
  return `<article class="integrity-card"><b>${phrase("정리 안내", locale)}</b><span>${integrityDetail(integrity)}</span><button data-action="integrity-ack">${phrase("확인", locale)}</button></article>`;
}

function integrityDetail(integrity: IntegrityState): string {
  const locale = currentLocale();
  return `${phrase("무효 장비", locale)} ${integrity.cleanedItems} ${phrase("개 정리", locale)} · ${phrase("장비", locale)} ${integrity.equipment} · ${phrase("우편", locale)} ${integrity.mailbox} · ${phrase("거래", locale)} ${integrity.market} · ${phrase("보관", locale)} ${integrity.stash}`;
}

function renderSkillGroup(hero: HeroEntity, tactics: SkillTacticState, skillSlots: number): string {
  const locale = currentLocale();
  const priority = orderedActiveSkills(hero.cls, tactics)[0]?.id ?? "";
  const rows = panelSkills(hero, tactics).map((skill) => renderSkillRow(skill, priority)).join("");
  return `<article class="skill-card"><div class="hero-top"><b>${classLabel(hero.cls, locale)}</b><span>${classRole(hero.cls, locale)}</span></div>${renderSkillLoadout(hero, tactics, skillSlots)}${rows}</article>`;
}

function renderSkillLoadout(hero: HeroEntity, tactics: SkillTacticState, skillSlots: number): string {
  const slots = Math.min(3, Math.max(1, Math.floor(skillSlots) || 1));
  const active = orderedActiveSkills(hero.cls, tactics);
  const chips = active.map((skill, index) => renderSkillSlotChip(skill, index, slots)).join("");
  return `<div class="skill-loadout"><b>활성 ${slots}/3</b><div>${chips}</div></div>`;
}

function renderSkillSlotChip(skill: Skill, index: number, slots: number): string {
  const locale = currentLocale();
  const state = index < slots ? `S${index + 1}` : "잠금";
  const locked = index < slots ? "" : " data-locked=\"true\"";
  return `<span${locked}>${state} ${escapeHtml(skillLabel(skill, locale))}</span>`;
}

function renderSkillRow(skill: Skill, priority: string): string {
  const locale = currentLocale();
  const cooldown = skill.passive ? textLabel("passive", locale) : `${Math.round(skill.cooldownMs / 1000)}${textLabel("second", locale)}`;
  return `<div class="skill-row"><b>${escapeHtml(skillLabel(skill, locale))}</b>${skillAction(skill, cooldown, priority)}</div>`;
}

function skillAction(skill: Skill, cooldown: string, priority: string): string {
  if (skill.passive) return `<span>${cooldown}</span>`;
  const active = skill.id === priority ? " disabled" : "";
  const label = `S1 ${phrase("우선", currentLocale())}`;
  return `<span>${cooldown}<button data-action="skill-priority" data-class="${skill.cls}" data-skill="${skill.id}"${active}>${label}</button></span>`;
}

function knownSkills(hero: HeroEntity, skillSlots: number, tactics: SkillTacticState): Skill[] {
  const active = ensureSkillStates(hero, skillSlots, tactics).map((item) => skillById(item.id)).filter(isSkill);
  const passive = classSkills[hero.cls as HeroClass].filter((skill) => skill.passive);
  return [...active, ...passive];
}

function panelSkills(hero: HeroEntity, tactics: SkillTacticState): Skill[] {
  const active = orderedActiveSkills(hero.cls, tactics);
  const passive = classSkills[hero.cls as HeroClass].filter((skill) => skill.passive);
  return [...active, ...passive];
}

function isSkill(skill: Skill | undefined): skill is Skill {
  return Boolean(skill);
}

function readPanel(value: unknown): PanelName {
  return panels.includes(value as PanelName) ? (value as PanelName) : "party";
}

function panelTitle(panel: PanelName, locale = currentLocale()): string {
  return t(panelTitleKeys[panel], locale);
}

const panelTitleKeys: Record<PanelName, UiKey> = {
  party: "party",
  inventory: "inventory",
  skills: "skills",
  runes: "runes",
  cube: "cube",
  achievements: "achievements",
  market: "market",
  pets: "pets",
  portal: "portal",
  mailbox: "mailbox",
  stash: "stash",
  stats: "stats",
  settings: "settings",
};

function dockLabel(panel: PanelName): string {
  const labels: Record<PanelName, string> = {
    party: "파티",
    inventory: "장비",
    skills: "스킬",
    runes: "룬",
    cube: "큐브",
    achievements: "업적",
    market: "거래",
    pets: "펫",
    portal: "포탈",
    mailbox: "우편",
    stash: "보관",
    stats: "통계",
    settings: "설정",
  };
  return labels[panel];
}

function highlightDock(): void {
  dock?.querySelectorAll("button[data-panel]").forEach((button) => {
    button.classList.toggle("active", button.getAttribute("data-panel") === activePanel);
  });
}

function rarityColor(item: Item): string {
  return rarityMeta[item.rarity]?.color ?? "#d7dbe2";
}

function formatValue(value: number): string {
  const normalized = Math.abs(value) < 1 ? `${Math.round(value * 100)}%` : `${Math.round(value)}`;
  return value > 0 ? `+${normalized}` : normalized;
}

function statText(stats: ItemStats): string {
  const locale = currentLocale();
  return Object.entries(stats).map(([key, value]) => `${statLabel(key as ItemStatKey, locale)} ${formatValue(Number(value))}`).join(" · ");
}

function itemOriginLine(item?: Item): string {
  const origin = itemOriginText(item);
  if (!origin) return "";
  return `<small class="item-origin">${escapeHtml(goalText(origin, currentLocale()))}</small>`;
}

function portalLabel(key: string): string {
  const [tier, act, stage] = key.split("-");
  return `T${tier} A${act}-${stage}`;
}

function mailText(message: SimState["mailbox"]["messages"][number]): string {
  const locale = currentLocale();
  if (message.item) return `${slotLabel(message.item.slot, locale)} · ${escapeHtml(itemLabel(message.item, locale))}`;
  if (message.chests) return `${goalText("상자", locale)} · N${message.chests.normal}/B${message.chests.boss}/A${message.chests.actBoss}`;
  return `${message.gold ?? 0}G`;
}

function emptyPanel(text: string): string {
  return `<div class="panel-empty">${text}</div>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
