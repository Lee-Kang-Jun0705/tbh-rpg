import { step } from "../sim/tick";
import { evaluateAchievements } from "../sim/achievements";
import { updateAudioSettings } from "../sim/audio";
import { loadBuildPreset, saveBuildPreset } from "../sim/buildPresets";
import { deleteCloudBackup, readCloudBackup, restoreCloudBackup, writeCloudBackup } from "../sim/cloud";
import { normalizeParty, selectStarterHero } from "../sim/heroes";
import { openRewardChest, claimOfflineRewards, toggleAutoOpenChest } from "../sim/rewards";
import { recruitClassInState, setFormationClass } from "../sim/roster";
import { buyRune, performPrestige, runeSystemBonus } from "../sim/runes";
import { setSkillPriority } from "../sim/skillTactics";
import {
  alchemyEquipped,
  awakenEquipped,
  craftEquipped,
  decorateEquipped,
  enhanceEquipped,
  engraveEquipped,
  extractEquipped,
  fuseEquipped,
  inscribeEquipped,
  offerCube,
  salvageEquipped,
  synthesizeStashItems,
} from "../sim/cube";
import { buyMarketListing, collectShipSales, listEquippedOnShip, refreshMarket, sellEquippedToMarket } from "../sim/market";
import { claimMailboxMessage, refreshMailbox } from "../sim/mailbox";
import { manualStrike } from "../sim/manual";
import { acknowledgeIntegrityNotice } from "../sim/integrity";
import { buyPetInState, selectActivePet } from "../sim/pets";
import { regionFor } from "../data/regions";
import { travelPortal } from "../sim/portal";
import {
  equipRecommendedStashSet,
  equipStashItem,
  listRecommendedStashItemsOnShip,
  listStashItemOnShip,
  salvageStashItem,
  sellStashItem,
  setStashAutoSalvageRank,
  setStashFilter,
  setStashSort,
  stashEquippedItem,
  toggleStashLock,
  toggleStashAutoSalvage,
  toggleStashAutoShip,
} from "../sim/stash";
import { visibleStats } from "../sim/stats";
import { loadAssets } from "./assets";
import { createAudioEngine } from "./audio";
import { backgroundThemeId } from "./backgroundThemes";
import { renderDomScene } from "./domRenderer";
import { ageEffects, ageFloats, collectEffects, collectFloats } from "./events";
import { frameSummary } from "./frames";
import { updateHud } from "./hud";
import { syncPanels } from "./panels";
import { renderScene } from "./renderer";
import { createInitialState, loadState, localStorageStore, resetSavedState, saveState, startAutoSave } from "./state";
import type { GameRuntime } from "./types";

const STEP_SECONDS = 1 / 30;
const LOOP_MAX_SECONDS = 0.25;
const LOOP_RENDER_MS = 1000 / 30;
const WORLD_SPEED = 54;
const WORLD_WRAP = 2172;

export async function startOverlay(canvas: HTMLCanvasElement, stage: HTMLElement, hud: HTMLElement): Promise<void> {
  const state = loadState();
  const runtime: GameRuntime = {
    state,
    assets: await loadAssets(),
    audio: createAudioEngine(state.audio),
    floats: [],
    effects: [],
    worldX: 0,
    frameTime: 0,
    paused: false,
    floatId: 1,
    effectId: 1,
  };
  startAutoSave(() => runtime.state);
  exposeHooks(runtime, canvas, stage, hud);
  renderAll(runtime, canvas, stage, hud, true);
  startLoop(runtime, canvas, stage, hud);
}

export function advanceRuntime(runtime: GameRuntime, seconds: number): void {
  if (runtime.paused) return;
  const capped = Math.max(0, Math.min(seconds, 1));
  const steps = Math.max(1, Math.round(capped / STEP_SECONDS));
  for (let i = 0; i < steps; i += 1) tickRuntime(runtime);
}

function tickRuntime(runtime: GameRuntime): void {
  const previous = runtime.state;
  const next = step(previous, STEP_SECONDS);
  const floats = collectFloats(previous, next, runtime.floatId);
  const effects = collectEffects(previous, next, runtime.effectId);
  runtime.floatId += floats.length;
  runtime.effectId += effects.length;
  runtime.state = next;
  runtime.floats = ageFloats([...runtime.floats, ...floats], STEP_SECONDS);
  runtime.effects = ageEffects([...runtime.effects, ...effects], STEP_SECONDS);
  runtime.audio.play(floats);
  runtime.worldX = advanceWorld(runtime.worldX);
  runtime.frameTime += STEP_SECONDS;
}

function advanceWorld(worldX: number): number {
  return (worldX + WORLD_SPEED * STEP_SECONDS) % WORLD_WRAP;
}

function startLoop(runtime: GameRuntime, canvas: HTMLCanvasElement, stage: HTMLElement, hud: HTMLElement): void {
  let last = performance.now();
  let lastRender = last;
  let accumulator = 0;
  const renderFrame = (now: number) => {
    accumulator = advanceLoop(runtime, accumulator, (now - last) / 1000);
    last = now;
    if (now - lastRender < LOOP_RENDER_MS) return;
    renderAll(runtime, canvas, stage, hud);
    lastRender = now;
  };
  const frame = (now: number) => {
    renderFrame(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.setInterval(() => {
    const now = performance.now();
    if (now - last <= 240) return;
    renderFrame(now);
  }, 250);
}

function advanceLoop(runtime: GameRuntime, accumulator: number, seconds: number): number {
  if (runtime.paused) return 0;
  let next = accumulator + Math.max(0, Math.min(seconds, LOOP_MAX_SECONDS));
  while (next >= STEP_SECONDS) {
    tickRuntime(runtime);
    next -= STEP_SECONDS;
  }
  return next;
}

function renderAll(runtime: GameRuntime, canvas: HTMLCanvasElement, stage: HTMLElement, hud: HTMLElement, forcePanel = false): void {
  renderScene(canvas);
  renderDomScene(stage, runtime);
  updateHud(hud, runtime.state);
  syncPanels(runtime.state, runtime.paused, forcePanel);
}

function exposeHooks(runtime: GameRuntime, canvas: HTMLCanvasElement, stage: HTMLElement, hud: HTMLElement): void {
  window.advanceTime = (ms: number) => {
    advanceRuntime(runtime, ms / 1000);
    renderAll(runtime, canvas, stage, hud, true);
  };
  window.selectStarterClass = (cls: unknown) => updateState(runtime, canvas, stage, hud, selectStarterHero(runtime.state, cls));
  window.recruitHero = (cls: unknown) => updateState(runtime, canvas, stage, hud, recruitClassInState(runtime.state, cls));
  window.setFormationSlot = (slot: number, cls: unknown) => updateState(runtime, canvas, stage, hud, setFormationState(runtime.state, slot, cls));
  window.prestigeRun = () => updateState(runtime, canvas, stage, hud, performPrestige(runtime.state));
  window.buyRuneNode = (id: unknown) => updateState(runtime, canvas, stage, hud, buyRune(runtime.state, String(id)));
  window.setSkillPriority = (cls, id) => updateState(runtime, canvas, stage, hud, { ...runtime.state, skillTactics: setSkillPriority(runtime.state.skillTactics, cls, id) });
  window.saveBuildPreset = (slot) => updateState(runtime, canvas, stage, hud, saveBuildPreset(runtime.state, slot));
  window.loadBuildPreset = (slot) => updateState(runtime, canvas, stage, hud, loadBuildPreset(runtime.state, slot));
  window.openRewardChest = () => updateState(runtime, canvas, stage, hud, openRewardChest(runtime.state));
  window.toggleAutoOpenChest = (kind) => updateState(runtime, canvas, stage, hud, toggleAutoOpenChest(runtime.state, kind === "boss" ? "boss" : "normal"));
  window.claimOfflineRewards = () => updateState(runtime, canvas, stage, hud, claimOfflineRewards(runtime.state));
  window.cubeSalvage = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, salvageEquipped(runtime.state, heroIndex, slot));
  window.cubeEnhance = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, enhanceEquipped(runtime.state, heroIndex, slot));
  window.cubeFuse = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, fuseEquipped(runtime.state, heroIndex, slot));
  window.cubeAwaken = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, awakenEquipped(runtime.state, heroIndex, slot));
  window.cubeCraft = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, craftEquipped(runtime.state, heroIndex, slot));
  window.cubeEngrave = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, engraveEquipped(runtime.state, heroIndex, slot));
  window.cubeDecorate = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, decorateEquipped(runtime.state, heroIndex, slot));
  window.cubeInscribe = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, inscribeEquipped(runtime.state, heroIndex, slot));
  window.cubeAlchemy = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, alchemyEquipped(runtime.state, heroIndex, slot));
  window.cubeExtract = (heroIndex: number, slot: unknown, kind: unknown) => updateState(runtime, canvas, stage, hud, extractEquipped(runtime.state, heroIndex, slot, kind));
  window.cubeOffer = (slot: unknown) => updateState(runtime, canvas, stage, hud, offerCube(runtime.state, slot));
  window.cubeSynthesizeStash = (rarity: unknown) => updateState(runtime, canvas, stage, hud, synthesizeStashItems(runtime.state, rarity));
  window.marketRefresh = () => updateState(runtime, canvas, stage, hud, refreshMarket(runtime.state));
  window.marketBuy = (id: unknown) => updateState(runtime, canvas, stage, hud, buyMarketListing(runtime.state, id));
  window.marketSell = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, sellEquippedToMarket(runtime.state, heroIndex, slot));
  window.marketShipList = (heroIndex: number, slot: unknown) => updateState(runtime, canvas, stage, hud, listEquippedOnShip(runtime.state, heroIndex, slot));
  window.marketShipCollect = () => updateState(runtime, canvas, stage, hud, collectShipSales(runtime.state));
  window.portalTravel = (key: unknown) => updateState(runtime, canvas, stage, hud, travelPortal(runtime.state, key));
  window.mailboxClaim = (id: unknown) => updateState(runtime, canvas, stage, hud, claimMailboxMessage(runtime.state, id));
  window.mailboxRefresh = () => updateState(runtime, canvas, stage, hud, refreshMailbox(runtime.state));
  window.integrityAcknowledge = () => updateState(runtime, canvas, stage, hud, acknowledgeIntegrityNotice(runtime.state));
  window.buyPet = (id) => updateState(runtime, canvas, stage, hud, buyPetInState(runtime.state, id));
  window.selectPet = (id) => updateState(runtime, canvas, stage, hud, { ...runtime.state, pets: selectActivePet(runtime.state.pets, id) });
  window.manualStrike = () => updateState(runtime, canvas, stage, hud, manualStrike(runtime.state));
  window.stashEquipped = (heroIndex, slot) => updateState(runtime, canvas, stage, hud, stashEquippedItem(runtime.state, heroIndex, slot));
  window.stashEquip = (id) => updateState(runtime, canvas, stage, hud, equipStashItem(runtime.state, id));
  window.stashEquipSet = () => updateState(runtime, canvas, stage, hud, equipRecommendedStashSet(runtime.state));
  window.stashShipRecommended = () => updateState(runtime, canvas, stage, hud, listRecommendedStashItemsOnShip(runtime.state));
  window.stashShipList = (id) => updateState(runtime, canvas, stage, hud, listStashItemOnShip(runtime.state, id));
  window.stashSell = (id) => updateState(runtime, canvas, stage, hud, sellStashItem(runtime.state, id));
  window.stashSalvage = (id) => updateState(runtime, canvas, stage, hud, salvageStashItem(runtime.state, id));
  window.stashLock = (id) => updateState(runtime, canvas, stage, hud, toggleStashLock(runtime.state, id));
  window.toggleStashAutoSalvage = () => updateState(runtime, canvas, stage, hud, toggleStashAutoSalvage(runtime.state));
  window.toggleStashAutoShip = () => updateState(runtime, canvas, stage, hud, toggleStashAutoShip(runtime.state));
  window.setStashAutoRank = (rank) => updateState(runtime, canvas, stage, hud, setStashAutoSalvageRank(runtime.state, rank));
  window.setStashFilter = (filter) => updateState(runtime, canvas, stage, hud, setStashFilter(runtime.state, filter));
  window.setStashSort = (sort) => updateState(runtime, canvas, stage, hud, setStashSort(runtime.state, sort));
  window.setAudioSettings = (patch) => updateState(runtime, canvas, stage, hud, { ...runtime.state, audio: updateAudioSettings(runtime.state.audio, patch) });
  window.togglePause = () => togglePause(runtime, canvas, stage, hud);
  window.cloudBackup = () => refreshCloud(runtime, canvas, stage, hud, "backup");
  window.cloudRestore = () => refreshCloud(runtime, canvas, stage, hud, "restore");
  window.cloudDelete = () => refreshCloud(runtime, canvas, stage, hud, "delete");
  window.cloudStatus = () => readCloudBackup(localStorageStore());
  window.resetGameSave = () => resetGameSave(runtime, canvas, stage, hud);
  window.audioDebugState = () => runtime.audio.debug();
  window.render_game_to_text = () => renderGameToText(runtime);
  window.saveOverlayState = () => saveState(runtime.state);
}

function updateState(runtime: GameRuntime, canvas: HTMLCanvasElement, stage: HTMLElement, hud: HTMLElement, state: GameRuntime["state"]): void {
  const previous = runtime.state;
  const next = evaluateAchievements(normalizeParty(state));
  runtime.audio.apply(next.audio);
  collectActionVisuals(runtime, previous, next);
  runtime.state = next;
  saveState(runtime.state);
  renderAll(runtime, canvas, stage, hud, true);
}

function collectActionVisuals(runtime: GameRuntime, previous: GameRuntime["state"], next: GameRuntime["state"]): void {
  if (previous.events === next.events) return;
  const floats = collectFloats(previous, next, runtime.floatId);
  const effects = collectEffects(previous, next, runtime.effectId);
  runtime.floatId += floats.length;
  runtime.effectId += effects.length;
  runtime.floats = ageFloats([...runtime.floats, ...floats], 0);
  runtime.effects = ageEffects([...runtime.effects, ...effects], 0);
  runtime.audio.play(floats);
}

function renderGameToText(runtime: GameRuntime): string {
  const state = runtime.state;
  return JSON.stringify({
    note: "origin=center band, x right, y down",
    tick: state.tick,
    frameSummary: frameSummary(),
    player: state.player,
    heroes: state.heroes,
    enemies: state.enemies,
    progress: state.progress,
    roster: state.roster,
    runes: state.runes,
    skillTactics: state.skillTactics,
    cube: state.cube,
    rewards: state.rewards,
    achievements: state.achievements,
    market: state.market,
    pets: state.pets,
    portal: state.portal,
    mailbox: state.mailbox,
    audio: state.audio,
    manual: state.manual,
    stash: state.stash,
    buildPresets: state.buildPresets,
    integrity: state.integrity,
    stats: visibleStats(state),
    cloud: window.cloudStatus?.() ?? null,
    audioRuntime: runtime.audio.debug(),
    backgroundTheme: backgroundThemeId(state.progress),
    regionName: regionFor(state.progress).name,
    paused: runtime.paused,
    events: state.events ?? [],
    floats: runtime.floats.length,
    effects: runtime.effects.length,
    worldX: Number(runtime.worldX.toFixed(2)),
  });
}

function togglePause(runtime: GameRuntime, canvas: HTMLCanvasElement, stage: HTMLElement, hud: HTMLElement): void {
  runtime.paused = !runtime.paused;
  renderAll(runtime, canvas, stage, hud, true);
}

function refreshCloud(runtime: GameRuntime, canvas: HTMLCanvasElement, stage: HTMLElement, hud: HTMLElement, action: "backup" | "restore" | "delete") {
  const store = localStorageStore();
  if (action === "backup") writeCloudBackup(store, runtime.state);
  if (action === "delete") deleteCloudBackup(store);
  if (action === "restore") {
    const restored = restoreCloudBackup(store);
    if (restored) updateState(runtime, canvas, stage, hud, restored);
  } else {
    renderAll(runtime, canvas, stage, hud, true);
  }
  return readCloudBackup(store);
}

function resetGameSave(runtime: GameRuntime, canvas: HTMLCanvasElement, stage: HTMLElement, hud: HTMLElement): void {
  if (!window.confirm("현재 저장 데이터를 삭제하고 새 게임으로 시작할까요?")) return;
  resetSavedState();
  runtime.state = createInitialState(undefined, false);
  runtime.floats = [];
  runtime.effects = [];
  runtime.paused = false;
  renderAll(runtime, canvas, stage, hud, true);
}

function setFormationState(state: GameRuntime["state"], slot: number, cls: unknown): GameRuntime["state"] {
  const partySize = runeSystemBonus(state.runes).partySize;
  return { ...state, roster: setFormationClass(state.roster, slot, cls, partySize) };
}
