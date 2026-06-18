// playwright 코어 API로 실제 렌더링 실측 (@playwright/test 불필요)
import { chromium } from "playwright";

const url = process.env.E2E_URL || "http://127.0.0.1:1420";
const browser = await chromium.launch();
// 긴 Image2 통짜 배경 전체 높이를 그대로 보는 검수 뷰포트
const page = await browser.newPage({ viewport: { width: 1728, height: 724 } });
const consoleMessages = [];
const pageErrors = [];

const snap = async () => JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
trackDiagnostics(page);
await page.addInitScript(() => localStorage.clear());
await page.addInitScript(installRenderProbe);

await page.goto(url);
const consentAction = await exerciseConsentGate(page);
await page.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
const starterAction = await ensureStarterSelected(page);
const coverageAction = await loadCoverageSave(page);

const before = await snap();
await page.screenshot({ path: "screenshots/01-initial.png" });

for (let i = 0; i < 8; i += 1) {
  await page.evaluate(() => window.advanceTime?.(1000));
}
const after = await snap();
await page.screenshot({ path: "screenshots/02-after-combat.png" });

for (let i = 0; i < 52; i += 1) {
  await page.evaluate(() => window.advanceTime?.(1000));
}
const longAfter = await snap();
await page.evaluate(() => window.togglePause?.());
const images = await page.evaluate(collectImages);
const visualTheme = await page.evaluate(() => document.querySelector("#stage")?.dataset.backgroundTheme ?? null);
const visualRegion = await page.evaluate(() => document.querySelector("#stage")?.dataset.regionName ?? null);
const backgroundLayer = await page.evaluate(readBackgroundLayer);
const taskbarCompanion = await page.evaluate(readTaskbarCompanion);
const tallViewportAction = await exerciseTallViewportBottomBand(browser, url);

// 캐릭터/적 스프라이트의 실제 위치(viewport 200px 안에 들어오는지 = 잘림 여부)
const sprites = await page.evaluate(collectSprites);
const spriteCounts = sprites.stateCounts ?? { heroes: longAfter.heroes?.length ?? 0, enemies: longAfter.enemies?.length ?? 0 };
const spriteTheme = sprites.stateBackgroundTheme ?? longAfter.backgroundTheme;
const spriteRegion = sprites.stateRegionName ?? longAfter.regionName;
await page.evaluate(() => window.togglePause?.());

await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "p" })));
const panel = await page.evaluate(() => {
  const root = document.querySelector("#party-panels");
  return { exists: Boolean(root), hidden: root?.hidden ?? null, text: (root?.textContent ?? "").slice(0, 200) };
});
const mouseOnlyDock = await exerciseMouseOnlyDock(page);
const audioAction = await exerciseAudioControls(page);
const pauseAction = await exercisePauseAnimation(page);
const languageAction = await exerciseLanguageSelect(page);
const englishMailboxAction = await exerciseEnglishMailboxPurchase(browser, url);
const englishDeepCoverage = await exerciseEnglishDeepCoverage(browser, url, before);
const localeGameplayCoverage = await exerciseLocaleGameplayCoverage(browser, url, before);
const localeDetailCoverage = await exerciseLocaleDetailCoverage(browser, url, before);
await page.screenshot({ path: "screenshots/03b-settings.png" });
const cloudAction = await exerciseCloudBackup(page);
await page.screenshot({ path: "screenshots/03d-cloud.png" });
const boxCleanup = await inspectSpriteBoxes(page);
const manualAction = await exerciseManualStrike(page);
const skillTacticAction = await exerciseSkillTacticControls(page);
await page.screenshot({ path: "screenshots/03c-combat.png" });
const rosterAction = await exerciseRosterControls(page);
const partySynergyAction = await exercisePartySynergyPanel(page);
const partyBuildAction = await exercisePartyBuildGuidance(page);
const buildPresetAction = await exerciseBuildPresetControls(page);
await page.screenshot({ path: "screenshots/03f-build-preset.png" });
const setBonusAction = await exerciseSetBonusPanel(browser, url, before, "screenshots/03e-set-bonus.png");
const classDlcAction = await exerciseClassDlcLabels(page);
await page.screenshot({ path: "screenshots/03-panel.png" });
const runeAction = await exerciseRuneControls(page);
await page.screenshot({ path: "screenshots/04-runes.png" });
const stashAction = await exerciseStashPanel(page);
await page.screenshot({ path: "screenshots/04b-stash.png" });
const stashPolicyDropAction = await exerciseStashPolicyDrop(browser, url, before, "screenshots/04c-stash-policy-drop.png");
const stashOverflowAction = await exerciseStashOverflow(browser, url, before, "screenshots/04d-stash-overflow.png");
const stashAdviceAction = await exerciseStashAdvice(browser, url, before, "screenshots/04e-stash-advice.png");
const stashLockAction = await exerciseStashLock(browser, url, before, "screenshots/04f-stash-lock.png");
const stashSetAction = await exerciseStashSetEquip(browser, url, before, "screenshots/04g-stash-set-equip.png");
const stashShipAction = await exerciseStashDirectShip(browser, url, before, "screenshots/04h-stash-ship.png");
const stashBatchShipAction = await exerciseStashBatchShip(browser, url, before, "screenshots/04i-stash-batch-ship.png");
const stashAutoShipAction = await exerciseStashAutoShip(browser, url, before, "screenshots/04j-stash-auto-ship.png");
const cubeAction = await exerciseCubeControls(page);
await page.screenshot({ path: "screenshots/05-cube.png" });
const legacyCubeAction = await exerciseLegacyCubePanel(browser, url, before);
const lockedCubeAction = await exerciseLockedCubeCraft(browser, url, before, "screenshots/05b-cube-locked.png");
const stashSynthesisAction = await exerciseStashCubeSynthesis(browser, url, before, "screenshots/05c-cube-synthesis.png");
const achievementAction = await exerciseAchievementPanel(page);
await page.screenshot({ path: "screenshots/06-achievements.png" });
const statsAction = await exerciseStatsPanel(page);
await page.screenshot({ path: "screenshots/06b-stats.png" });
const marketAction = await exerciseMarketControls(page);
await page.screenshot({ path: "screenshots/07-market.png" });
const mailboxAction = await exerciseMailboxControls(page);
const chestMailAction = await exerciseChestMailMigration(page, "screenshots/08b-chest-mail.png");
const rewardFeed = await collectRewardFeed(page);
const goalFeed = await collectGoalFeed(page);
await page.screenshot({ path: "screenshots/08-mailbox.png" });
const petAction = await exercisePetPanel(page);
await page.screenshot({ path: "screenshots/09-pets.png" });
const portalAction = await exercisePortalPanel(page);
await page.screenshot({ path: "screenshots/10-portal.png" });
const bossAction = await exerciseBossSpawn(page, "screenshots/11-boss.png");
const actBossGate = await exerciseActBossGate(page, "screenshots/12-act-gate.png");
const actBossAccessory = await exerciseActBossAccessoryChest(page, "screenshots/13-act-accessory.png");
const warriorFirstReward = await exerciseWarriorFirstReward(browser, url, before, "screenshots/14-warrior-first-reward.png");
const invalidItemCleanup = await exerciseInvalidItemCleanup(browser, url, before, "screenshots/15-invalid-item-cleanup.png");
const marketAffixDescription = await exerciseMarketAffixDescription(browser, url, before, "screenshots/16-market-affix.png");
const eliteAction = await exerciseEliteEnemy(browser, url, before, "screenshots/17-elite-enemy.png");
const enemyMotionAction = await exerciseEnemyMotion(browser, url, before, "screenshots/18-enemy-motion.png");
const enemyStateVisualAction = await exerciseEnemyStateVisuals(browser, url, before, "screenshots/19-enemy-state-visuals.png");
const newClassFxAction = await exerciseNewClassFx(browser, url, before, "screenshots/20-new-class-fx.png");
const assetCoverageAction = await exerciseAssetCoverage(browser, url, before, "screenshots/20b-asset-coverage.png");
const heroMotionAction = await exerciseHeroMotion(browser, url, before, "screenshots/21-hero-motion.png");
const idleSoakAction = await exerciseIdleSoak(browser, url, "screenshots/22-idle-soak.png");

const broken = images.sized.filter((s) => s.w >= 0 && s.w <= 2);
const report = {
  tick_before: before.tick,
  tick_after: after.tick,
  tick_long_after: longAfter.tick,
  worldX_before: before.worldX,
  worldX_after: after.worldX,
  worldX_long_after: longAfter.worldX,
  heroes: spriteCounts.heroes,
  enemies: spriteCounts.enemies,
  effects: longAfter.effects,
  floats: longAfter.floats,
  bgElementCount: images.bgElementCount,
  backgroundTheme: spriteTheme,
  visualTheme,
  visualRegion,
  regionName: spriteRegion,
  backgroundLayer,
  taskbarCompanion,
  tallViewportAction,
  images: images.sized,
  brokenImages: broken,
  viewport: { w: sprites.vw, h: sprites.vh },
  domCounts: sprites.domCounts,
  appendProbe: sprites.appendProbe,
  heroRects: sprites.heroes,
  enemyRects: sprites.enemies,
  enemySheets: sprites.enemySheets,
  tinyEnemyRects: sprites.enemies.filter((r) => isTinyEnemyRect(r)),
  consoleErrors: consoleMessages.filter((m) => m.type === "error"),
  pageErrors,
  consentAction,
  starterAction,
  coverageAction,
  panel,
  mouseOnlyDock,
  audioAction,
  pauseAction,
  languageAction,
  englishMailboxAction,
  englishDeepCoverage,
  localeGameplayCoverage,
  localeDetailCoverage,
  cloudAction,
  boxCleanup,
  manualAction,
  skillTacticAction,
  rosterAction,
  partySynergyAction,
  partyBuildAction,
  buildPresetAction,
  setBonusAction,
  classDlcAction,
  runeAction,
  stashAction,
  stashPolicyDropAction,
  stashOverflowAction,
  stashAdviceAction,
  stashLockAction,
  stashSetAction,
  stashShipAction,
  stashBatchShipAction,
  stashAutoShipAction,
  cubeAction,
  legacyCubeAction,
  lockedCubeAction,
  stashSynthesisAction,
  achievementAction,
  statsAction,
  marketAction,
  mailboxAction,
  chestMailAction,
  rewardFeed,
  goalFeed,
  petAction,
  portalAction,
  bossAction,
  actBossGate,
  actBossAccessory,
  warriorFirstReward,
  invalidItemCleanup,
  marketAffixDescription,
  eliteAction,
  enemyMotionAction,
  enemyStateVisualAction,
  newClassFxAction,
  assetCoverageAction,
  heroMotionAction,
  idleSoakAction,
};
console.log("RENDER_REPORT " + JSON.stringify(report, null, 2));

// 잘림 판정: 캐릭터/적이 viewport(0..vw, 0..vh) 밖이면 잘림
const offscreen = [...sprites.heroes, ...sprites.enemies].filter(
  (r) => r.b <= 0 || r.t >= sprites.vh || r.r <= 0 || r.l >= sprites.vw,
);
const tinyEnemies = sprites.enemies.filter((r) => isTinyEnemyRect(r));
console.log("OFFSCREEN_COUNT " + offscreen.length + " / " + (sprites.heroes.length + sprites.enemies.length));

const pass =
  after.tick > before.tick &&
  longAfter.tick > after.tick &&
  after.worldX !== before.worldX &&
  spriteCounts.heroes > 0 &&
  sprites.domCounts.players === spriteCounts.heroes &&
  sprites.domCounts.enemies === spriteCounts.enemies &&
  offscreen.length === 0 &&
  tinyEnemies.length === 0 &&
  images.bgElementCount > 0 &&
  backgroundLayer.pass &&
  taskbarCompanion.pass &&
  tallViewportAction.pass &&
  visualTheme === spriteTheme &&
  visualRegion === spriteRegion &&
  typeof visualRegion === "string" &&
  images.sized.some((item) => item.name.includes(spriteTheme)) &&
  broken.length === 0 &&
  consoleMessages.filter((m) => m.type === "error").length === 0 &&
  pageErrors.length === 0 &&
  consentAction.pass &&
  starterAction.pass &&
  coverageAction.pass &&
  panel.hidden === false &&
  mouseOnlyDock.pass &&
  audioAction.pass &&
  pauseAction.pass &&
  languageAction.pass &&
  englishMailboxAction.pass &&
  englishDeepCoverage.pass &&
  localeGameplayCoverage.pass &&
  localeDetailCoverage.pass &&
  cloudAction.pass &&
  boxCleanup.pass &&
  manualAction.pass &&
  skillTacticAction.pass &&
  rosterAction.pass &&
  partySynergyAction.pass &&
  partyBuildAction.pass &&
  buildPresetAction.pass &&
  setBonusAction.pass &&
  classDlcAction.pass &&
  runeAction.pass &&
  stashAction.pass &&
  stashPolicyDropAction.pass &&
  stashOverflowAction.pass &&
  stashAdviceAction.pass &&
  stashLockAction.pass &&
  stashSetAction.pass &&
  stashShipAction.pass &&
  stashBatchShipAction.pass &&
  stashAutoShipAction.pass &&
  cubeAction.pass &&
  legacyCubeAction.pass &&
  lockedCubeAction.pass &&
  stashSynthesisAction.pass &&
  achievementAction.pass &&
  statsAction.pass &&
  marketAction.pass &&
  mailboxAction.pass &&
  chestMailAction.pass &&
  rewardFeed.pass &&
  goalFeed.pass &&
  petAction.pass &&
  portalAction.pass &&
  bossAction.pass &&
  actBossGate.pass &&
  actBossAccessory.pass &&
  warriorFirstReward.pass &&
  invalidItemCleanup.pass &&
  marketAffixDescription.pass &&
  eliteAction.pass &&
  enemyMotionAction.pass &&
  enemyStateVisualAction.pass &&
  newClassFxAction.pass &&
  assetCoverageAction.pass &&
  heroMotionAction.pass &&
  idleSoakAction.pass;
console.log("VERDICT " + (pass ? "PASS" : "FAIL"));

await browser.close();
process.exit(pass ? 0 : 1);

function isTinyEnemyRect(rect) {
  return rect.r - rect.l < 28 || rect.b - rect.t < 28;
}

async function exerciseConsentGate(page) {
  await page.waitForSelector("#consent-gate", { timeout: 15000 });
  const before = await page.evaluate(readConsentGate);
  await page.screenshot({ path: "screenshots/00-consent.png" });
  await page.evaluate(() => document.querySelector('button[data-action="consent-accept"]')?.click());
  await page.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
  const after = await page.evaluate(readConsentGate);
  return { before, after, pass: before.visible && before.localOnlyText && after.accepted && !after.visible };
}

async function ensureStarterSelected(page) {
  const before = await readGameSnapshot(page);
  if ((before.heroes?.length ?? 0) > 0) return { pass: true, skipped: true };
  await page.evaluate(() => window.selectStarterClass?.("warrior"));
  await page.waitForFunction(() => (JSON.parse(window.render_game_to_text?.() ?? "{}").heroes?.length ?? 0) > 0);
  const after = await readGameSnapshot(page);
  return { pass: after.heroes?.length === 1, cls: after.heroes?.[0]?.cls };
}

async function loadCoverageSave(page) {
  const before = await readGameSnapshot(page);
  const save = buildCoverageSave(before);
  await page.addInitScript(seedConsent);
  await page.addInitScript(writeSave, save);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
  const after = await readGameSnapshot(page);
  return { pass: after.heroes?.length >= 3 && after.player?.level >= 12, heroes: after.heroes?.length, level: after.player?.level };
}

function buildCoverageSave(snap) {
  const player = { ...snap.player, level: 12, exp: 0, gold: 80_000 };
  return {
    version: 36,
    state: {
      ...snap,
      version: 36,
      tick: 0,
      rngSeed: 20260616,
      rngCalls: 0,
      player,
      enemies: [],
      nextEnemyId: 1,
      progress: { ...snap.progress, act: 1, stage: 10, difficulty: 1, stageKills: 0 },
      roster: { unlocked: ["mage", "warrior", "archer"], formation: ["mage", "warrior", "archer"], started: true },
      pets: { kills: { bat: 1, slime: 2, ghost: 2 }, unlocked: ["bat", "slime"], active: "bat" },
    },
  };
}

async function readGameSnapshot(page) {
  return JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
}

function readConsentGate() {
  const raw = localStorage.getItem("tbh.consent.v2");
  const record = raw ? JSON.parse(raw) : null;
  const gate = document.querySelector("#consent-gate");
  const text = gate?.textContent ?? "";
  return {
    visible: Boolean(gate),
    accepted: record?.version === 2 && record?.localOnly === true,
    localOnlyText: text.includes("로컬") && text.includes("서버 전송 없음"),
  };
}

function seedConsent() {
  localStorage.setItem("tbh.consent.v2", JSON.stringify({ version: 2, acceptedAt: "2026-06-16T00:00:00.000Z", localOnly: true }));
}

async function exerciseRosterControls(page) {
  await page.evaluate(ensurePanelOpen, { panel: "party", marker: "파티" });
  const access = await page.evaluate(readRosterClassAccess, "paladin");
  const panelText = await page.evaluate(() => document.querySelector("#party-panels")?.textContent ?? "");
  await page.evaluate(() => document.querySelector('button[data-action="recruit"][data-class="priest"]')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="formation"][data-class="priest"][data-slot="0"]')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="recruit"][data-class="paladin"]')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="formation"][data-class="paladin"][data-slot="0"]')?.click());
  const paladinSnap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => document.querySelector('button[data-action="formation"][data-class="priest"][data-slot="0"]')?.click());
  const snap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const recruit = readRecruitProbe(paladinSnap);
  return {
    unlocked: snap.roster?.unlocked ?? [],
    formation: snap.roster?.formation ?? [],
    leader: snap.heroes?.[0]?.cls ?? null,
    access,
    recruit,
    panelText: panelText.slice(0, 220),
    pass:
      panelText.includes("용병 선택") &&
      panelText.includes("고용") &&
      access.pass &&
      recruit.pass &&
      snap.roster?.unlocked?.includes("priest") &&
      snap.roster?.unlocked?.includes("paladin") &&
      snap.heroes?.[0]?.cls === "priest",
  };
}

function readRecruitProbe(snap) {
  const hero = snap.heroes?.[0];
  const gear = hero?.equipment ?? {};
  return {
    cls: hero?.cls ?? null,
    hp: hero?.hp ?? 0,
    maxHp: hero?.maxHp ?? 0,
    weapon: gear.weapon?.name ?? "",
    armor: gear.armor?.name ?? "",
    pass: hero?.cls === "paladin" && hero.hp === hero.maxHp && hero.hp > 0 && gear.weapon?.name?.includes("훈련"),
  };
}

function readRosterClassAccess(cls) {
  const panel = document.querySelector(".panel-card");
  const button = document.querySelector(`button[data-action="recruit"][data-class="${cls}"]`);
  const classes = document.querySelectorAll(".roster-class").length;
  if (!(panel instanceof HTMLElement) || !(button instanceof HTMLElement)) return { classes, pass: false };
  button.scrollIntoView({ block: "center" });
  const panelBox = panel.getBoundingClientRect();
  const buttonBox = button.getBoundingClientRect();
  const visible = buttonBox.top >= panelBox.top && buttonBox.bottom <= panelBox.bottom;
  return {
    classes,
    scrollable: panel.scrollHeight > panel.clientHeight,
    button: { top: Math.round(buttonBox.top), bottom: Math.round(buttonBox.bottom) },
    panel: { top: Math.round(panelBox.top), bottom: Math.round(panelBox.bottom) },
    pass: classes >= 10 && visible && buttonBox.width > 0 && buttonBox.height > 0,
  };
}

async function exercisePartySynergyPanel(page) {
  await page.evaluate(ensurePanelOpen, { panel: "party", marker: "파티" });
  await page.evaluate(setFormationClasses, ["mage", "warrior", "archer"]);
  const text = await page.evaluate(() => document.querySelector("#party-panels")?.textContent ?? "");
  return {
    hasSummary: text.includes("조합 효과"),
    hasSynergy: text.includes("비전 사냥") || text.includes("표식 처형") || text.includes("수호 맹세"),
    text: text.slice(0, 180),
    pass: text.includes("조합 효과") && !text.includes("조합 효과대기"),
  };
}

async function exercisePartyBuildGuidance(page) {
  await page.evaluate(ensurePanelOpen, { panel: "party", marker: "파티" });
  const text = await page.evaluate(() => document.querySelector("#party-panels")?.textContent ?? "");
  const fit = /장비 추천\d+%/.test(text);
  return {
    hasRecommended: text.includes("추천"),
    hasGearFit: text.includes("장비 추천"),
    hasUnlockGoal: text.includes("해금 목표"),
    hasRosterFit: /적합\s*\d+%/.test(text),
    text: text.slice(0, 260),
    pass: text.includes("추천") && fit && text.includes("해금 목표") && /적합\s*\d+%/.test(text),
  };
}

async function exerciseBuildPresetControls(page) {
  await page.evaluate(ensurePanelOpen, { panel: "party", marker: "파티" });
  await page.evaluate(() => document.querySelector('button[data-action="formation"][data-class="priest"][data-slot="0"]')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="build-preset-save"][data-slot="1"]')?.click());
  const saved = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => document.querySelector('button[data-action="formation"][data-class="paladin"][data-slot="0"]')?.click());
  const changed = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => document.querySelector('button[data-action="build-preset-load"][data-slot="1"]')?.click());
  const loaded = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const text = await page.evaluate(() => document.querySelector("#party-panels")?.textContent ?? "");
  return readBuildPresetProbe(saved, changed, loaded, text);
}

function readBuildPresetProbe(saved, changed, loaded, text) {
  const preset = saved.buildPresets?.presets?.find((item) => item.slot === 1);
  return {
    preset,
    changedLeader: changed.heroes?.[0]?.cls ?? null,
    loadedLeader: loaded.heroes?.[0]?.cls ?? null,
    activeSlot: loaded.buildPresets?.activeSlot ?? null,
    text: text.slice(0, 260),
    pass:
      text.includes("빌드 프리셋") &&
      preset?.formation?.[0] === "priest" &&
      changed.heroes?.[0]?.cls === "paladin" &&
      loaded.heroes?.[0]?.cls === "priest" &&
      loaded.buildPresets?.activeSlot === 1,
  };
}

function setFormationClasses(classes) {
  classes.forEach((cls, slot) => {
    document.querySelector(`button[data-action="formation"][data-class="${cls}"][data-slot="${slot}"]`)?.click();
  });
}

async function exerciseSetBonusPanel(browser, url, snap, shotPath) {
  const setPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  trackDiagnostics(setPage);
  await setPage.addInitScript(seedConsent);
  await setPage.addInitScript(installRenderProbe);
  await setPage.addInitScript(writeSave, buildSetBonusSave(snap));
  try {
    await setPage.goto(url);
    await setPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await setPage.evaluate(ensurePanelOpen, { panel: "party", marker: "파티" });
    const result = await setPage.evaluate(readSetBonusPanel);
    await setPage.screenshot({ path: shotPath });
    return result;
  } finally {
    await setPage.close();
  }
}

function readSetBonusPanel() {
  const text = [...document.querySelectorAll(".set-bonuses")].map((node) => node.textContent ?? "").join(" ");
  return {
    text,
    pass: text.includes("세트 효과") && text.includes("폭풍 3/3") && text.includes("공속 +10%") && text.includes("치확 +8%"),
  };
}

async function exerciseSkillTacticControls(page) {
  await page.evaluate(ensurePanelOpen, { panel: "skills", marker: "스킬" });
  const before = await page.evaluate(readSkillTacticPanel);
  await page.evaluate(() => document.querySelector('button[data-action="skill-priority"][data-skill="mage_freeze"]')?.click());
  const snap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const after = await page.evaluate(readSkillTacticPanel);
  return {
    before,
    after,
    priority: snap.skillTactics?.priority?.mage ?? [],
    pass: before.buttons >= 3 && after.text.includes("빙결") && snap.skillTactics?.priority?.mage?.[0] === "mage_freeze",
  };
}

function readSkillTacticPanel() {
  return {
    buttons: document.querySelectorAll('button[data-action="skill-priority"]').length,
    text: document.querySelector("#party-panels")?.textContent ?? "",
  };
}

async function exerciseClassDlcLabels(page) {
  await page.evaluate(ensurePanelOpen, { panel: "party", marker: "파티" });
  const text = await page.evaluate(() => document.querySelector("#party-panels")?.textContent ?? "");
  return {
    hasHunter: text.includes("헌터") && text.includes("사냥덫"),
    hasSlayer: text.includes("슬레이어") && text.includes("처형"),
    hasPriestFree: text.includes("사제") && text.includes("FREE"),
    dlcBadges: (text.match(/DLC/g) ?? []).length,
    pass: text.includes("헌터") && text.includes("슬레이어") && text.includes("DLC") && text.includes("FREE") && text.includes("처형"),
  };
}

async function exerciseMouseOnlyDock(page) {
  const before = await page.evaluate(readMouseDockState);
  await page.evaluate(ensurePanelOpen, { panel: "market", marker: "거래소" });
  const market = await page.evaluate(readMouseDockState);
  await page.evaluate(ensurePanelOpen, { panel: "mailbox", marker: "우편함" });
  const mailbox = await page.evaluate(readMouseDockState);
  return { before, market, mailbox, pass: before.buttons >= 10 && market.text.includes("거래소") && mailbox.text.includes("우편함") };
}

function readMouseDockState() {
  return {
    buttons: document.querySelectorAll("#panel-dock button[data-panel]").length,
    text: document.querySelector("#party-panels")?.textContent ?? "",
  };
}

async function exerciseAudioControls(page) {
  await page.evaluate(ensurePanelOpen, { panel: "settings", marker: "설정" });
  await page.evaluate(setAudioSlider, { key: "master", value: 35 });
  await page.evaluate(setAudioSlider, { key: "bgm", value: 12 });
  await page.evaluate(setAudioSlider, { key: "sfx", value: 88 });
  await page.evaluate(setSoundtrackTrack, "boss");
  await page.evaluate(() => window.advanceTime?.(1000));
  await waitForChest(page);
  await page.evaluate(() => window.openRewardChest?.());
  const snap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const panel = await page.evaluate(readAudioPanelState);
  const debug = await page.evaluate(() => window.audioDebugState?.() ?? {});
  return {
    audio: snap.audio,
    panel,
    debug,
    pass:
      snap.audio?.master === 0.35 &&
      snap.audio?.bgm === 0.12 &&
      snap.audio?.sfx === 0.88 &&
      snap.audio?.soundtrack === "boss" &&
      panel.sliders === 3 &&
      panel.track === "boss" &&
      panel.text.includes("효과 88") &&
      panel.text.includes("보스 러시 펄스") &&
      debug.bgmTrack === "boss" &&
      debug.sampleBacked === true &&
      debug.trackCount >= 6 &&
      debug.cueCount >= 12 &&
      debug.played > 0,
  };
}

function setAudioSlider({ key, value }) {
  const input = document.querySelector(`input[data-audio="${key}"]`);
  if (!(input instanceof HTMLInputElement)) return;
  input.value = String(value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function setSoundtrackTrack(value) {
  const select = document.querySelector('select[data-audio-track="soundtrack"]');
  if (!(select instanceof HTMLSelectElement)) return;
  select.value = value;
  select.dispatchEvent(new Event("input", { bubbles: true }));
}

function readAudioPanelState() {
  const select = document.querySelector('select[data-audio-track="soundtrack"]');
  return {
    sliders: document.querySelectorAll('input[data-audio][type="range"]').length,
    track: select instanceof HTMLSelectElement ? select.value : "",
    text: document.querySelector("#party-panels")?.textContent ?? "",
  };
}

async function exercisePauseAnimation(page) {
  const before = await page.evaluate(readPauseState);
  await page.evaluate(() => document.querySelector('button[data-action="toggle-pause"]')?.click());
  const paused = await page.evaluate(readPauseState);
  await page.evaluate(() => window.advanceTime?.(1000));
  const held = await page.evaluate(readPauseState);
  await page.evaluate(() => document.querySelector('button[data-action="toggle-pause"]')?.click());
  await page.evaluate(() => window.advanceTime?.(1000));
  const resumed = await page.evaluate(readPauseState);
  return { before, paused, held, resumed, pass: pausePass(paused, held, resumed) };
}

function readPauseState() {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const button = document.querySelector('button[data-action="toggle-pause"]');
  return { tick: snap.tick, worldX: snap.worldX, paused: snap.paused, label: button?.textContent ?? "" };
}

function pausePass(paused, held, resumed) {
  return (
    paused.paused === true &&
    held.tick === paused.tick &&
    held.worldX === paused.worldX &&
    paused.label.includes("▶") &&
    resumed.paused === false &&
    resumed.tick > held.tick &&
    resumed.worldX !== held.worldX
  );
}

async function exerciseLanguageSelect(page) {
  await page.evaluate(ensurePanelOpen, { panel: "settings", marker: "설정" });
  const before = await page.evaluate(readLanguagePanelState);
  await page.evaluate(setLocaleSelect, "en");
  const english = await page.evaluate(readLanguagePanelState);
  const deep = await page.evaluate(readEnglishDeepPanels);
  await page.evaluate(ensurePanelOpen, { panel: "settings", marker: "Settings" });
  await page.evaluate(setLocaleSelect, "ko");
  const korean = await page.evaluate(readLanguagePanelState);
  return {
    before,
    english,
    deep,
    korean,
    pass:
      before.options === 16 &&
      english.lang === "en" &&
      english.text.includes("Settings") &&
      english.text.includes("Language") &&
      deep.pass &&
      korean.lang === "ko" &&
      korean.text.includes("설정") &&
      korean.text.includes("언어"),
  };
}

async function exerciseEnglishMailboxPurchase(browser, url) {
  const mailPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  trackDiagnostics(mailPage);
  await mailPage.addInitScript(seedConsent);
  await mailPage.addInitScript(() => localStorage.setItem("tbh.locale.v1", "en"));
  try {
    await mailPage.goto(url);
    await mailPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await ensureStarterSelected(mailPage);
    await fundPlayerGold(mailPage, 100000);
    for (let i = 0; i < 120; i += 1) await mailPage.evaluate(() => window.advanceTime?.(1000));
    await buyFirstMarketListing(mailPage);
    return await mailPage.evaluate(readEnglishMailboxPurchase);
  } finally {
    await mailPage.close();
  }
}

async function buyFirstMarketListing(page) {
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "m" })));
  await page.evaluate(() => document.querySelector('button[data-action="market-refresh"]')?.click());
  await page.waitForSelector('button[data-action="market-buy"]:not(:disabled)', { timeout: 5000 });
  await page.click('button[data-action="market-buy"]:not(:disabled)');
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" })));
  await page.waitForFunction(() => (document.querySelector("#party-panels")?.textContent ?? "").includes("Market Purchase Item"));
}

async function fundPlayerGold(page, amount) {
  await page.evaluate(() => window.saveOverlayState?.());
  await page.addInitScript((gold) => {
    const save = JSON.parse(localStorage.getItem("save") ?? "{}");
    save.state.player.gold = Math.max(save.state.player.gold ?? 0, gold);
    localStorage.setItem("save", JSON.stringify(save));
  }, amount);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
}

function readEnglishMailboxPurchase() {
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  const ko = text.match(/[가-힣]/g) ?? [];
  return { text, koCount: ko.length, pass: text.includes("Market Purchase Item") && ko.length === 0 };
}

function localeGameplayExpectations() {
  return {
  fr: { boss: "Prochain boss", heldMail: "Coffres détenus migrés", chestMail: "Courrier de coffres reçu", cleanup: "Avis de nettoyage" },
  de: { boss: "Nächster Boss", heldMail: "Gehaltene Truhen migriert", chestMail: "Truhenpost abgeholt", cleanup: "Bereinigungshinweis" },
  es: { boss: "Próximo jefe", heldMail: "Cofres guardados migrados", chestMail: "Correo de cofres reclamado", cleanup: "Aviso de limpieza" },
  ru: { boss: "Следующий босс", heldMail: "Сундуки перенесены", chestMail: "Почта с сундуками получена", cleanup: "Уведомление об очистке" },
  uk: { boss: "Наступний бос", heldMail: "Наявні скрині перенесено", chestMail: "Пошту зі скринями отримано", cleanup: "Сповіщення про очищення" },
  ja: { boss: "次のボス", heldMail: "所持チェストを移行", chestMail: "チェストメール受取", cleanup: "クリーンアップ通知" },
  "zh-CN": { boss: "下个首领", heldMail: "已持有宝箱已迁移", chestMail: "宝箱邮件已领取", cleanup: "清理通知" },
  "zh-TW": { boss: "下個首領", heldMail: "已持有寶箱已遷移", chestMail: "寶箱郵件已領取", cleanup: "清理通知" },
  tr: { boss: "Sonraki Boss", heldMail: "Tutulan sandıklar taşındı", chestMail: "Sandık postası alındı", cleanup: "Temizlik bildirimi" },
  "pt-BR": { boss: "Próximo chefe", heldMail: "Baús guardados migrados", chestMail: "Correio de baús resgatado", cleanup: "Aviso de limpeza" },
  pl: { boss: "Następny boss", heldMail: "Przeniesiono posiadane skrzynie", chestMail: "Odebrano pocztę skrzyń", cleanup: "Powiadomienie o czyszczeniu" },
  id: { boss: "Bos berikutnya", heldMail: "Peti tersimpan dimigrasikan", chestMail: "Surat peti diklaim", cleanup: "Pemberitahuan pembersihan" },
  th: { boss: "บอสถัดไป", heldMail: "ย้ายหีบที่ถืออยู่แล้ว", chestMail: "รับจดหมายหีบแล้ว", cleanup: "แจ้งเตือนการล้าง" },
  vi: { boss: "Trùm tiếp theo", heldMail: "Rương đang giữ đã chuyển", chestMail: "Đã nhận thư rương", cleanup: "Thông báo dọn dẹp" },
  };
}

async function exerciseLocaleGameplayCoverage(browser, url, seed) {
  const entries = [];
  for (const [locale, expected] of Object.entries(localeGameplayExpectations())) {
    entries.push(await readLocaleGameplay(browser, url, seed, locale, expected));
  }
  return { count: entries.length, entries, pass: entries.length === 14 && entries.every((entry) => entry.pass) };
}

async function readLocaleGameplay(browser, url, seed, locale, expected) {
  const chest = await readLocaleChestGameplay(browser, url, seed, locale, expected);
  const integrity = await readLocaleIntegrityGameplay(browser, url, seed, locale, expected);
  return { locale, chest, integrity, pass: chest.pass && integrity.pass };
}

async function readLocaleChestGameplay(browser, url, seed, locale, expected) {
  const save = { version: 26, state: chestMailState(seed, 26) };
  const localePage = await newLocalePage(browser, url, locale, save);
  try {
    const goal = await localePage.evaluate(readLocaleGoalText, expected);
    await localePage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" })));
    const before = await localePage.evaluate(readLocaleChestMailText, expected);
    await localePage.evaluate(() => document.querySelector('button[data-action="mailbox-claim"]:not(:disabled)')?.click());
    const after = await localePage.evaluate(readLocaleChestRewardText, expected);
    return { goal, before, after, pass: goal.pass && before.pass && after.pass };
  } finally {
    await localePage.close();
  }
}

async function readLocaleIntegrityGameplay(browser, url, seed, locale, expected) {
  const localePage = await newLocalePage(browser, url, locale, buildInvalidItemSave(seed));
  try {
    await localePage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" })));
    return await localePage.evaluate(readLocaleIntegrityText, expected);
  } finally {
    await localePage.close();
  }
}

function localeDetailExpectations() {
  return {
  fr: { hunter: "Chasseur", weapon: "Arme", powerRune: "Rune de puissance", chestSense: "Détection de coffres", noShip: "Aucune expédition en attente", buy: "Acheter", instantSell: "Vente immédiate", knight: "Chevalier", ranger: "Rôdeur", sorcererRole: "Artillerie élémentaire", paladinHeal: "Soin de lumière", druidGrove: "Pacte du bosquet", chainLightning: "Éclair en chaîne" },
  de: { hunter: "Jäger", weapon: "Waffe", powerRune: "Kraftrune", chestSense: "Truhensinn", noShip: "Keine ausstehenden Lieferungen", buy: "Kaufen", instantSell: "Sofortverkauf", knight: "Ritter", ranger: "Waldläufer", sorcererRole: "Elementarartillerie", paladinHeal: "Lichtheilung", druidGrove: "Hainpakt", chainLightning: "Kettenblitz" },
  es: { hunter: "Cazador", weapon: "Arma", powerRune: "Runa de poder", chestSense: "Detección de cofres", noShip: "Sin envíos pendientes", buy: "Comprar", instantSell: "Venta instantánea", knight: "Caballero", ranger: "Explorador", sorcererRole: "Artillería elemental", paladinHeal: "Remiendo de luz", druidGrove: "Pacto del bosque", chainLightning: "Relámpago en cadena" },
  ru: { hunter: "Охотник", weapon: "Оружие", powerRune: "Руна силы", chestSense: "Чутье сундуков", noShip: "Нет ожидающих отправок", buy: "Купить", instantSell: "Мгновенная продажа", knight: "Рыцарь", ranger: "Следопыт", sorcererRole: "Стихийная артиллерия", paladinHeal: "Лечение светом", druidGrove: "Пакт рощи", chainLightning: "Цепная молния" },
  uk: { hunter: "Мисливець", weapon: "Зброя", powerRune: "Руна сили", chestSense: "Чуття скринь", noShip: "Немає очікуваних відправлень", buy: "Купити", instantSell: "Миттєвий продаж", knight: "Лицар", ranger: "Рейнджер", sorcererRole: "Стихійна артилерія", paladinHeal: "Зцілення світлом", druidGrove: "Обітниця гаю", chainLightning: "Ланцюгова блискавка" },
  ja: { hunter: "ハンター", weapon: "武器", powerRune: "攻撃ルーン", chestSense: "チェスト感知", noShip: "保留中の出荷なし", buy: "購入", instantSell: "即時売却", knight: "ナイト", ranger: "レンジャー", sorcererRole: "属性砲撃", paladinHeal: "光の癒し", druidGrove: "森の盟約", chainLightning: "チェインライトニング" },
  "zh-CN": { hunter: "猎人", weapon: "武器", powerRune: "攻击符文", chestSense: "宝箱感知", noShip: "没有待处理出货", buy: "购买", instantSell: "立即出售", knight: "骑士", ranger: "游侠", sorcererRole: "元素炮击", paladinHeal: "光明治疗", druidGrove: "林地誓约", chainLightning: "连锁闪电" },
  "zh-TW": { hunter: "獵人", weapon: "武器", powerRune: "攻擊符文", chestSense: "寶箱感知", noShip: "沒有待處理出貨", buy: "購買", instantSell: "立即出售", knight: "騎士", ranger: "遊俠", sorcererRole: "元素砲擊", paladinHeal: "光明治療", druidGrove: "林地誓約", chainLightning: "連鎖閃電" },
  tr: { hunter: "Avcı", weapon: "Silah", powerRune: "Güç Rünü", chestSense: "Sandık Algısı", noShip: "Bekleyen sevkiyat yok", buy: "Satın al", instantSell: "Anında sat", knight: "Şövalye", ranger: "Korucu", sorcererRole: "Element topçusu", paladinHeal: "Işık İyileştirmesi", druidGrove: "Koru Paktı", chainLightning: "Zincir Şimşek" },
  "pt-BR": { hunter: "Caçador", weapon: "Arma", powerRune: "Runa de poder", chestSense: "Sentido de baús", noShip: "Sem remessas pendentes", buy: "Comprar", instantSell: "Venda instantânea", knight: "Cavaleiro", ranger: "Patrulheiro", sorcererRole: "Artilharia elemental", paladinHeal: "Cura de luz", druidGrove: "Pacto do bosque", chainLightning: "Relâmpago em cadeia" },
  pl: { hunter: "Łowca", weapon: "Broń", powerRune: "Runa mocy", chestSense: "Wyczucie skrzyń", noShip: "Brak oczekujących wysyłek", buy: "Kup", instantSell: "Sprzedaj natychmiast", knight: "Rycerz", ranger: "Strażnik", sorcererRole: "Artyleria żywiołów", paladinHeal: "Leczenie światłem", druidGrove: "Pakt gaju", chainLightning: "Błyskawica łańcuchowa" },
  id: { hunter: "Pemburu", weapon: "Senjata", powerRune: "Rune kekuatan", chestSense: "Deteksi peti", noShip: "Tidak ada pengiriman tertunda", buy: "Beli", instantSell: "Jual instan", knight: "Ksatria", ranger: "Penjelajah", sorcererRole: "Artileri elemen", paladinHeal: "Pulih Cahaya", druidGrove: "Pakta Rimba", chainLightning: "Petir Berantai" },
  th: { hunter: "นักล่า", weapon: "อาวุธ", powerRune: "รูนพลัง", chestSense: "สัมผัสหีบ", noShip: "ไม่มีการส่งของที่รออยู่", buy: "ซื้อ", instantSell: "ขายทันที", knight: "อัศวิน", ranger: "เรนเจอร์", sorcererRole: "ปืนใหญ่องค์ประกอบ", paladinHeal: "แสงเยียวยา", druidGrove: "พันธสัญญาป่า", chainLightning: "สายฟ้าลูกโซ่" },
  vi: { hunter: "Thợ săn", weapon: "Vũ khí", powerRune: "Rune sức mạnh", chestSense: "Cảm nhận rương", noShip: "Không có chuyến hàng chờ", buy: "Mua", instantSell: "Bán ngay", knight: "Hiệp sĩ", ranger: "Tuần thủ", sorcererRole: "Pháo kích nguyên tố", paladinHeal: "Ánh sáng hồi phục", druidGrove: "Khế ước rừng", chainLightning: "Sét dây chuyền" },
  };
}

async function exerciseLocaleDetailCoverage(browser, url, seed) {
  const entries = [];
  for (const [locale, expected] of Object.entries(localeDetailExpectations())) {
    entries.push(await readLocaleDetail(browser, url, seed, locale, expected));
  }
  return { count: entries.length, entries, pass: entries.length === 14 && entries.every((entry) => entry.pass) };
}

async function readLocaleDetail(browser, url, seed, locale, expected) {
  const detailPage = await newLocalePage(browser, url, locale, buildLocaleDetailSave(seed));
  try {
    const party = await readLocaleDetailPanel(detailPage, "p", readLocaleClassDetailText, expected);
    const skills = await readLocaleDetailPanel(detailPage, "s", readLocaleSkillDetailText, expected);
    const runes = await readLocaleDetailPanel(detailPage, "r", readLocaleRuneDetailText, expected);
    const market = await readLocaleDetailPanel(detailPage, "m", readLocaleMarketDetailText, expected);
    return { locale, party, skills, runes, market, pass: party.pass && skills.pass && runes.pass && market.pass };
  } finally {
    await detailPage.close();
  }
}

async function readLocaleDetailPanel(page, key, reader, expected) {
  await page.evaluate((value) => window.dispatchEvent(new KeyboardEvent("keydown", { key: value })), key);
  return await page.evaluate(reader, expected);
}

function readLocaleClassDetailText(expected) {
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  const fallback = ["Area Burst", "Melee Tank", "Trap / Ranged Hunt", "Shield Frontline", "Mobile Ranged", "Elemental Artillery", "Guard / Sanctuary", "Nature Heal / Bind"].filter((term) => text.includes(term));
  const required = [expected.hunter, expected.knight, expected.ranger, expected.sorcererRole];
  return { text, fallback, pass: required.every((term) => text.includes(term)) && fallback.length === 0 };
}

function readLocaleSkillDetailText(expected) {
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  const fallback = ["Shield Bash", "Guard Formation", "Line Break", "Shield Mastery", "Quickshot", "Volley", "Snare Arrow", "Eagle Eye", "Chain Lightning", "Arcane Orb", "Frost Field", "Arcane Amplifier", "Sanctuary Strike", "Light Mend", "Sacred Aegis", "Knight Oath", "Thorn Vines", "Root Bind", "Wild Bloom", "Grove Pact", "Passive"].filter((term) => text.includes(term));
  const required = [expected.chainLightning, expected.paladinHeal, expected.druidGrove];
  return { text, fallback, pass: required.every((term) => text.includes(term)) && fallback.length === 0 };
}

function readLocaleRuneDetailText(expected) {
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  const fallback = ["Rune Points", "Power Rune", "HP Rune", "Defense Rune", "Attack Speed Rune", "Chest Sense", "Gold Vein", "Sage Path", "Sword Manual", "Iron Oath", "Party Charter", "Skill Manual", "Loot Map", "Starlight Codex", "Offline Ledger", "Power +", "Defense +", "Atk Speed +", "Gold +", "Party +", "Skills +", "Loot +", "Rarity +"].filter((term) => text.includes(term));
  return { text, fallback, pass: text.includes(expected.powerRune) && text.includes(expected.chestSense) && fallback.length === 0 };
}

function readLocaleMarketDetailText(expected) {
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  const fallback = ["Slots", "No pending shipments", "Refresh the market", "Sell", "Ship", "Collect", "Refresh", "Next Ready", "Weapon", "Armor", "Accessory", "Instant sell", "No affixes", "Power +", "Defense +", "Crit +", "Find +", "Atk Speed +", "Cooldown +", "Move +", "Fortune", "Swift"].filter((term) => text.includes(term));
  const required = [expected.weapon, expected.noShip, expected.buy, expected.instantSell];
  return { text, fallback, pass: required.every((term) => text.includes(term)) && fallback.length === 0 };
}

function readLocaleGoalText(expected) {
  const text = document.querySelector("#goal-feed")?.textContent ?? "";
  const fallback = ["Boss Progress", "Next Gear", "Common obtained"].filter((term) => text.includes(term));
  return { text, fallback, pass: text.includes(expected.boss) && fallback.length === 0 };
}

function readLocaleChestMailText(expected) {
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  const fallback = ["Claimed", "Checked", "Ready now", "Receive", "Held Chests Migrated", "Chest ·", "Claim"].filter((term) => text.includes(term));
  return { text, fallback, pass: text.includes(expected.heldMail) && fallback.length === 0 };
}

function readLocaleChestRewardText(expected) {
  const text = document.querySelector("#reward-feed")?.textContent ?? "";
  const fallback = ["Chest Mail Claimed", "Chests 4"].filter((term) => text.includes(term));
  return { text, fallback, pass: text.includes(expected.chestMail) && fallback.length === 0 };
}

function readLocaleIntegrityText(expected) {
  const text = document.querySelector(".integrity-card")?.textContent ?? "";
  const fallback = ["Cleanup Notice", "Invalid gear", "cleaned", "Gear 2", "Mail 1", "Trade 1", "Stash 0", "Checked"].filter((term) => text.includes(term));
  return { text, fallback, pass: text.includes(expected.cleanup) && fallback.length === 0 };
}

async function exerciseEnglishDeepCoverage(browser, url, seed) {
  const goal = await readEnglishGoalSurface(browser, url);
  const chestMail = await readEnglishChestMailSurface(browser, url, seed);
  const integrity = await readEnglishIntegritySurface(browser, url, seed);
  return { goal, chestMail, integrity, pass: goal.pass && chestMail.pass && integrity.pass };
}

async function readEnglishGoalSurface(browser, url) {
  const deepPage = await newEnglishPage(browser, url);
  try {
    return await deepPage.evaluate(readEnglishGoalUi);
  } finally {
    await deepPage.close();
  }
}

async function readEnglishChestMailSurface(browser, url, seed) {
  const save = { version: 26, state: chestMailState(seed, 26) };
  const deepPage = await newEnglishPage(browser, url, save);
  try {
    await deepPage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" })));
    const before = await deepPage.evaluate(readEnglishChestMailUi);
    await deepPage.evaluate(() => document.querySelector('button[data-action="mailbox-claim"]:not(:disabled)')?.click());
    const after = await deepPage.evaluate(readEnglishChestMailUi);
    return { before, after, pass: before.hasMail && before.koCount === 0 && after.hasReward && after.koCount === 0 };
  } finally {
    await deepPage.close();
  }
}

async function readEnglishIntegritySurface(browser, url, seed) {
  const deepPage = await newEnglishPage(browser, url, buildInvalidItemSave(seed));
  try {
    await deepPage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" })));
    return await deepPage.evaluate(readEnglishIntegrityUi);
  } finally {
    await deepPage.close();
  }
}

async function newEnglishPage(browser, url, save) {
  return newLocalePage(browser, url, "en", save);
}

async function newLocalePage(browser, url, locale, save) {
  const localePage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  trackDiagnostics(localePage);
  await localePage.addInitScript(seedConsent);
  await localePage.addInitScript((value) => localStorage.setItem("tbh.locale.v1", value), locale);
  if (save) await localePage.addInitScript(writeSave, save);
  await localePage.goto(url);
  await localePage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
  await ensureStarterSelected(localePage);
  return localePage;
}

function readEnglishGoalUi() {
  const text = document.querySelector("#goal-feed")?.textContent ?? "";
  const koCount = (text.match(/[가-힣]/g) ?? []).length;
  const required = ["Next Boss", "Boss Progress", "Next Gear"];
  return { text, koCount, pass: koCount === 0 && required.every((word) => text.includes(word)) };
}

function readEnglishChestMailUi() {
  const panel = document.querySelector("#party-panels")?.textContent ?? "";
  const feed = document.querySelector("#reward-feed")?.textContent ?? "";
  const text = `${panel} ${feed}`;
  const koCount = (text.match(/[가-힣]/g) ?? []).length;
  return { panel, feed, koCount, hasMail: panel.includes("Held Chests Migrated"), hasReward: feed.includes("Chest Mail Claimed") && feed.includes("Chests 4") };
}

function readEnglishIntegrityUi() {
  const text = document.querySelector(".integrity-card")?.textContent ?? "";
  const koCount = (text.match(/[가-힣]/g) ?? []).length;
  return { text, koCount, pass: koCount === 0 && text.includes("Cleanup Notice") && text.includes("Invalid gear") };
}

function setLocaleSelect(value) {
  const select = document.querySelector('select[data-locale="ui"]');
  if (!(select instanceof HTMLSelectElement)) return;
  select.value = value;
  select.dispatchEvent(new Event("input", { bubbles: true }));
}

function readLanguagePanelState() {
  return {
    lang: document.documentElement.lang,
    options: document.querySelectorAll('select[data-locale="ui"] option').length,
    text: document.querySelector("#party-panels")?.textContent ?? "",
  };
}

function readEnglishDeepPanels() {
  const hotkeys = { runes: "r", cube: "c", market: "m", mailbox: "l", pets: "t", stats: "k" };
  const panels = ["runes", "cube", "market", "mailbox", "pets", "stats"];
  const texts = panels.map((panel) => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: hotkeys[panel] }));
    return document.querySelector("#party-panels")?.textContent ?? "";
  });
  window.advanceTime?.(1);
  const visual = [
    ...document.querySelectorAll(".dom-boss-label, .dom-float"),
  ].map((node) => node.textContent ?? "");
  const joined = [...texts, ...visual].join(" ");
  const required = ["Rune Points", "Materials", "No pending shipments", "Receive", "Bat Pet", "Lifetime Stats"];
  const forbidden = ["룬 포인트", "공격 룬", "재료", "각성", "선적 대기 없음", "수신", "박쥐 펫", "누적 통계", "성장", "전투", "재화", "보상", "시스템"];
  return {
    texts,
    visual,
    required,
    forbidden,
    pass: required.every((word) => joined.includes(word)) && forbidden.every((word) => !joined.includes(word)),
  };
}

async function exerciseCloudBackup(page) {
  await page.evaluate(ensurePanelOpen, { panel: "settings", marker: "로컬" });
  const before = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => document.querySelector('button[data-action="cloud-backup"]')?.click());
  const backed = await page.evaluate(() => window.cloudStatus?.() ?? null);
  await page.evaluate(() => window.advanceTime?.(1000));
  const changed = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => document.querySelector('button[data-action="cloud-restore"]:not(:disabled)')?.click());
  const restored = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const panel = await page.evaluate(readCloudPanelState);
  return {
    before: cloudProbe(before),
    changed: cloudProbe(changed),
    restored: cloudProbe(restored),
    backed,
    panel,
    pass:
      Math.abs((backed?.summary?.tick ?? -999) - before.tick) <= 2 &&
      changed.tick > (backed?.summary?.tick ?? before.tick) &&
      Math.abs(restored.tick - (backed?.summary?.tick ?? before.tick)) <= 2 &&
      restored.player?.gold <= changed.player?.gold &&
      panel.pass,
  };
}

function ensurePanelOpen({ panel, marker }) {
  const root = document.querySelector("#party-panels");
  const text = root?.textContent ?? "";
  if (!root || root.hidden || !text.includes(marker)) document.querySelector(`#panel-dock button[data-panel="${panel}"]`)?.click();
}

function cloudProbe(snap) {
  return { tick: snap.tick, level: snap.player?.level ?? null, gold: snap.player?.gold ?? null };
}

function readCloudPanelState() {
  const restore = document.querySelector('button[data-action="cloud-restore"]');
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  return {
    text,
    backupButtons: document.querySelectorAll('button[data-action^="cloud-"]').length,
    restoreDisabled: restore instanceof HTMLButtonElement ? restore.disabled : null,
    pass: text.includes("로컬 백업") && text.includes("복원") && restore instanceof HTMLButtonElement && !restore.disabled,
  };
}

async function inspectSpriteBoxes(page) {
  const styles = await page.evaluate(() => [...document.querySelectorAll(".dom-player, .dom-enemy, .dom-sprite-layer")].map((node) => getComputedStyle(node).backgroundColor));
  return { styles: [...new Set(styles)], pass: styles.every((value) => value === "rgba(0, 0, 0, 0)") };
}

async function exerciseManualStrike(page) {
  await waitForEnemy(page);
  await waitForManualReady(page);
  const before = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => window.manualStrike?.());
  const after = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const button = await page.evaluate(() => document.querySelector("#combat-dock")?.textContent ?? "");
  const beforeProbe = manualProbe(before);
  const afterProbe = manualProbe(after);
  return {
    before: beforeProbe,
    after: afterProbe,
    button,
    pass: (after.manual?.strikes ?? 0) === (before.manual?.strikes ?? 0) + 1 && afterProbe.combo === beforeProbe.combo + 1 && button.includes("T"),
  };
}

async function waitForManualReady(page) {
  for (let i = 0; i < 20; i += 1) {
    const ready = await page.evaluate(() => Boolean(document.querySelector("#combat-dock button:not(:disabled)")));
    if (ready) return true;
    await page.evaluate(() => window.advanceTime?.(250));
  }
  return false;
}

async function waitForEnemy(page) {
  for (let i = 0; i < 20; i += 1) {
    const count = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").enemies?.length ?? 0);
    if (count > 0) return count;
    await page.evaluate(() => window.advanceTime?.(500));
  }
  return 0;
}

function manualProbe(snap) {
  return { strikes: snap.manual?.strikes ?? 0, combo: snap.manual?.combo ?? 0, hp: enemyHp(snap), effects: snap.effects ?? 0 };
}

function enemyHp(snap) {
  return Math.min(...(snap.enemies ?? []).map((enemy) => enemy.hp));
}

async function exerciseRuneControls(page) {
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" })));
  await page.evaluate(() => document.querySelector('button[data-action="prestige"]')?.click());
  const resetSnap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => document.querySelector('button[data-action="buy-rune"][data-rune="power-root"]')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="buy-rune"][data-rune="gold-vein"]:not(:disabled)')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="buy-rune"][data-rune="sage-path"]:not(:disabled)')?.click());
  await buyRuneRanks(page, "party-charter", 2);
  await ensureGold(page, 55_000);
  await buyRuneRanks(page, "rune-awakening", 1);
  await buyRuneRanks(page, "skill-manual", 2);
  await buyRuneRanks(page, "chest-sense", 1);
  await buyRuneRanks(page, "treasure-map", 1);
  await buyRuneRanks(page, "star-chart", 1);
  await buyRuneRanks(page, "boss-contract", 1);
  await ensureGold(page, 4500);
  await buyRuneRanks(page, "auto-normal-chest", 1);
  await buyRuneRanks(page, "auto-boss-chest", 1);
  await buyRuneRanks(page, "offline-ledger", 1);
  const autoBefore = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => {
    document.querySelector('button[data-action="toggle-auto-chest"][data-kind="normal"]:not(:disabled)')?.click();
    document.querySelector('button[data-action="toggle-auto-chest"][data-kind="boss"]:not(:disabled)')?.click();
    window.advanceTime?.(1000);
  });
  const autoAfter = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => {
    window.recruitHero?.("priest");
    window.setFormationSlot?.(3, "priest");
    window.setFormationSlot?.(4, "rogue");
  });
  await waitForChest(page);
  await page.evaluate(() => window.openRewardChest?.());
  await page.evaluate(() => window.claimOfflineRewards?.());
  const snap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const system = systemBonus(snap.runes);
  const fit = await page.evaluate(panelFit);
  return {
    runes: snap.runes,
    rewards: snap.rewards,
    auto: autoAction(autoBefore, autoAfter),
    formation: snap.roster?.formation ?? [],
    system,
    fit,
    resetLevel: resetSnap.player?.level ?? null,
    playerLevel: snap.player?.level ?? null,
    leaderPower: snap.heroes?.[0]?.power ?? null,
    pass:
      snap.runes?.prestige >= 1 &&
      snap.runes?.spent?.includes("power-root") &&
      snap.runes?.ranks?.["gold-vein"] >= 1 &&
      snap.runes?.ranks?.["sage-path"] >= 1 &&
      snap.runes?.ranks?.["party-charter"] >= 2 &&
      snap.runes?.ranks?.["rune-awakening"] >= 1 &&
      snap.runes?.ranks?.["skill-manual"] >= 2 &&
      snap.runes?.ranks?.["chest-sense"] >= 1 &&
      snap.runes?.ranks?.["treasure-map"] >= 1 &&
      snap.runes?.ranks?.["star-chart"] >= 1 &&
      snap.runes?.ranks?.["boss-contract"] >= 1 &&
      snap.runes?.ranks?.["auto-normal-chest"] >= 1 &&
      snap.runes?.ranks?.["auto-boss-chest"] >= 1 &&
      snap.runes?.ranks?.["offline-ledger"] >= 1 &&
      snap.runes?.goldSpent > 0 &&
      snap.heroes?.length === 5 &&
      snap.roster?.formation?.includes("priest") &&
      system.skillSlots === 3 &&
      system.itemFind > 0 &&
      system.rarityLuck > 0 &&
      system.bossReward > 0 &&
      system.autoNormalChest === 1 &&
      system.autoBossChest === 1 &&
      autoAction(autoBefore, autoAfter).pass &&
      fit.pass &&
      snap.rewards?.opened > 0 &&
      snap.rewards?.offlineClaims > 0 &&
      resetSnap.player?.level === 1,
  };
}

function autoAction(before, after) {
  const prev = before.rewards ?? {};
  const next = after.rewards ?? {};
  return {
    before: prev.autoOpened ?? 0,
    after: next.autoOpened ?? 0,
    normalOn: next.autoOpenNormal === true,
    bossOn: next.autoOpenBoss === true,
    pass: next.autoOpened > (prev.autoOpened ?? 0) && next.autoOpenNormal === true && next.autoOpenBoss === true,
  };
}

async function buyRuneRanks(page, id, count) {
  const target = (await runeRank(page, id)) + count;
  for (let i = 0; i < count; i += 1) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      if ((await runeRank(page, id)) >= target) return;
      await unblockActBossChest(page);
      await page.evaluate(clickRuneButton, id);
      await page.evaluate(() => window.advanceTime?.(500));
    }
  }
}

function runeRank(page, id) {
  return page.evaluate((runeId) => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    return snap.runes?.ranks?.[runeId] ?? 0;
  }, id);
}

async function unblockActBossChest(page) {
  await page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    const due = snap.progress?.stage === 10 && snap.progress?.stageKills >= 10;
    if (due && (snap.rewards?.actBossChests ?? 0) > 0) window.openRewardChest?.();
  });
}

function clickRuneButton(id) {
  const selector = `button[data-action="buy-rune"][data-rune="${id}"]:not(:disabled)`;
  const button = document.querySelector(selector);
  if (!(button instanceof HTMLButtonElement)) return false;
  button.click();
  return true;
}

async function waitForChest(page) {
  for (let i = 0; i < 80; i += 1) {
    const chests = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").rewards?.chests ?? 0);
    if (chests > 0) return chests;
    await page.evaluate(() => window.advanceTime?.(500));
  }
  return 0;
}

function systemBonus(runes) {
  const ranks = runes?.ranks ?? {};
  return {
    partySize: Math.min(5, 3 + (ranks["party-charter"] ?? 0)),
    skillSlots: Math.min(3, 1 + (ranks["skill-manual"] ?? 0)),
    itemFind: (ranks["treasure-map"] ?? 0) * 0.05,
    rarityLuck: (ranks["star-chart"] ?? 0) * 0.04,
    bossReward: (ranks["boss-contract"] ?? 0) * 0.2,
    autoNormalChest: ranks["auto-normal-chest"] ?? 0,
    autoBossChest: ranks["auto-boss-chest"] ?? 0,
  };
}

function panelFit() {
  const card = document.querySelector(".panel-card");
  const last = [...document.querySelectorAll(".rune-node")].at(-1);
  if (!(card instanceof HTMLElement) || !(last instanceof HTMLElement)) return { pass: false };
  const cardRect = card.getBoundingClientRect();
  const lastRect = last.getBoundingClientRect();
  return {
    scrollHeight: card.scrollHeight,
    clientHeight: card.clientHeight,
    lastBottom: Math.round(lastRect.bottom),
    cardBottom: Math.round(cardRect.bottom),
    pass: card.scrollHeight <= card.clientHeight + 1 && lastRect.bottom <= cardRect.bottom + 1,
  };
}

async function exerciseStashPanel(page) {
  await fillStash(page);
  await page.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
  await page.evaluate(clickStashPolicy);
  const before = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const uiBefore = await page.evaluate(readStashPanelState);
  const id = await page.evaluate(() => document.querySelector('button[data-action="stash-sell"]')?.getAttribute("data-item"));
  if (id) await page.evaluate((itemId) => document.querySelector(`button[data-action="stash-sell"][data-item="${itemId}"]`)?.click(), id);
  const after = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const uiAfter = await page.evaluate(readStashPanelState);
  const afterIds = after.stash?.items?.map((item) => item.id) ?? [];
  return {
    before: stashProbe(before),
    after: stashProbe(after),
    uiBefore,
    uiAfter,
    pass:
      uiBefore.buttons >= 3 &&
      uiBefore.policyButtons >= 10 &&
      uiBefore.activeButtons >= 4 &&
      before.stash?.autoSalvage === true &&
      before.stash?.autoSalvageMaxRank === "Uncommon" &&
      before.stash?.filter === "all" &&
      before.stash?.sort === "rarity" &&
      after.stash?.sold === (before.stash?.sold ?? 0) + 1 &&
      after.player?.gold > before.player?.gold &&
      afterIds.length < (before.stash?.items?.length ?? 0),
  };
}

async function exerciseStashPolicyDrop(browser, url, snap, screenshotPath) {
  const policyPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  try {
    trackDiagnostics(policyPage);
    await policyPage.addInitScript(seedConsent);
    await policyPage.addInitScript(installRenderProbe);
    await policyPage.addInitScript(writeSave, buildStashPolicySave(snap));
    await policyPage.goto(url);
    await policyPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await policyPage.evaluate(() => window.togglePause?.());
    const before = JSON.parse(await policyPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    await policyPage.evaluate(() => window.openRewardChest?.());
    await policyPage.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
    const after = JSON.parse(await policyPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panel = await policyPage.evaluate(readStashPanelState);
    await policyPage.screenshot({ path: screenshotPath });
    return stashPolicyDropResult(before, after, panel);
  } finally {
    await policyPage.close();
  }
}

async function exerciseStashOverflow(browser, url, snap, screenshotPath) {
  const overflowPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  try {
    trackDiagnostics(overflowPage);
    await overflowPage.addInitScript(seedConsent);
    await overflowPage.addInitScript(installRenderProbe);
    await overflowPage.addInitScript(writeSave, buildStashOverflowSave(snap));
    await overflowPage.goto(url);
    await overflowPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await overflowPage.evaluate(() => window.togglePause?.());
    const before = JSON.parse(await overflowPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    await overflowPage.evaluate(() => window.openRewardChest?.());
    await overflowPage.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
    const after = JSON.parse(await overflowPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panel = await overflowPage.evaluate(readStashPanelState);
    await overflowPage.screenshot({ path: screenshotPath });
    return stashOverflowResult(before, after, panel);
  } finally {
    await overflowPage.close();
  }
}

async function exerciseStashAdvice(browser, url, snap, screenshotPath) {
  const advicePage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  try {
    trackDiagnostics(advicePage);
    await advicePage.addInitScript(seedConsent);
    await advicePage.addInitScript(installRenderProbe);
    await advicePage.addInitScript(writeSave, buildStashAdviceSave(snap));
    await advicePage.goto(url);
    await advicePage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await advicePage.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
    const snapAfter = JSON.parse(await advicePage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panel = await advicePage.evaluate(readStashPanelState);
    await advicePage.screenshot({ path: screenshotPath });
    const reasonPass = /직업 적합|재감|Cooldown/.test(panel.adviceText);
    return { stash: stashProbe(snapAfter), panel, pass: panel.adviceText.includes("추천") && panel.adviceText.includes("+") && reasonPass };
  } finally {
    await advicePage.close();
  }
}

async function exerciseStashLock(browser, url, snap, screenshotPath) {
  const lockPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  try {
    trackDiagnostics(lockPage);
    await lockPage.addInitScript(seedConsent);
    await lockPage.addInitScript(installRenderProbe);
    await lockPage.addInitScript(writeSave, buildStashLockSave(snap));
    await lockPage.goto(url);
    await lockPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await lockPage.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
    await lockPage.evaluate(() => document.querySelector('button[data-action="stash-lock"][data-item="lock-target"]')?.click());
    const locked = JSON.parse(await lockPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panel = await lockPage.evaluate(readStashPanelState);
    await lockPage.evaluate(() => {
      window.stashSell?.("lock-target");
      window.stashSalvage?.("lock-target");
      window.stashEquip?.("lock-target");
    });
    const after = JSON.parse(await lockPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    await lockPage.screenshot({ path: screenshotPath });
    return stashLockResult(locked, after, panel);
  } finally {
    await lockPage.close();
  }
}

async function exerciseStashSetEquip(browser, url, snap, screenshotPath) {
  const setPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  try {
    trackDiagnostics(setPage);
    await setPage.addInitScript(seedConsent);
    await setPage.addInitScript(installRenderProbe);
    await setPage.addInitScript(writeSave, buildStashSetSave(snap));
    await setPage.goto(url);
    await setPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await setPage.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
    const before = JSON.parse(await setPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelBefore = await setPage.evaluate(readStashPanelState);
    await setPage.evaluate(() => document.querySelector('button[data-action="stash-equip-set"]:not(:disabled)')?.click());
    const after = JSON.parse(await setPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelAfter = await setPage.evaluate(readStashPanelState);
    await setPage.screenshot({ path: screenshotPath });
    return stashSetResult(before, after, panelBefore, panelAfter);
  } finally {
    await setPage.close();
  }
}

async function exerciseStashDirectShip(browser, url, snap, screenshotPath) {
  const shipPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  try {
    trackDiagnostics(shipPage);
    await shipPage.addInitScript(seedConsent);
    await shipPage.addInitScript(installRenderProbe);
    await shipPage.addInitScript(writeSave, buildStashShipSave(snap));
    await shipPage.goto(url);
    await shipPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await shipPage.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
    const before = JSON.parse(await shipPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelBefore = await shipPage.evaluate(readStashPanelState);
    await shipPage.evaluate(() => document.querySelector('button[data-action="stash-ship-list"][data-item="stash-direct-ship"]:not(:disabled)')?.click());
    const after = JSON.parse(await shipPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelAfter = await shipPage.evaluate(readStashPanelState);
    await shipPage.screenshot({ path: screenshotPath });
    return stashShipResult(before, after, panelBefore, panelAfter);
  } finally {
    await shipPage.close();
  }
}

async function exerciseStashBatchShip(browser, url, snap, screenshotPath) {
  const shipPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  try {
    trackDiagnostics(shipPage);
    await shipPage.addInitScript(seedConsent);
    await shipPage.addInitScript(installRenderProbe);
    await shipPage.addInitScript(writeSave, buildStashBatchShipSave(snap));
    await shipPage.goto(url);
    await shipPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await shipPage.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
    const before = JSON.parse(await shipPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelBefore = await shipPage.evaluate(readStashPanelState);
    await shipPage.evaluate(() => document.querySelector('button[data-action="stash-ship-recommended"]:not(:disabled)')?.click());
    const after = JSON.parse(await shipPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelAfter = await shipPage.evaluate(readStashPanelState);
    await shipPage.screenshot({ path: screenshotPath });
    return stashBatchShipResult(before, after, panelBefore, panelAfter);
  } finally {
    await shipPage.close();
  }
}

async function exerciseStashAutoShip(browser, url, snap, screenshotPath) {
  const shipPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  try {
    trackDiagnostics(shipPage);
    await shipPage.addInitScript(seedConsent);
    await shipPage.addInitScript(installRenderProbe);
    await shipPage.addInitScript(writeSave, buildStashAutoShipSave(snap));
    await shipPage.goto(url);
    await shipPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await shipPage.evaluate(ensurePanelOpen, { panel: "stash", marker: "보관함" });
    const before = JSON.parse(await shipPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelBefore = await shipPage.evaluate(readStashPanelState);
    await shipPage.evaluate(() => document.querySelector('button[data-action="stash-auto-ship"]')?.click());
    await shipPage.evaluate(() => window.advanceTime?.(1000));
    const after = JSON.parse(await shipPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelAfter = await shipPage.evaluate(readStashPanelState);
    await shipPage.screenshot({ path: screenshotPath });
    return stashAutoShipResult(before, after, panelBefore, panelAfter);
  } finally {
    await shipPage.close();
  }
}

function buildStashPolicySave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 33;
  state.rngSeed = 6;
  state.rngCalls = 0;
  state.enemies = [];
  state.progress = { ...state.progress, difficulty: 1, act: 1, stage: 1, stageKills: 0 };
  state.rewards = { ...state.rewards, chests: 1, normalChests: 1, bossChests: 0, actBossChests: 0 };
  state.stash = { ...state.stash, capacity: 12, items: Array.from({ length: 9 }, commonSynthItem), stored: 9, autoSalvage: true, autoSalvageMaxRank: "Rare", filter: "all", sort: "rarity" };
  state.heroes = state.heroes.map((hero) => ({ ...hero, level: 1, equipment: strongEquipment() }));
  state.player = { ...state.heroes[0], exp: 0, gold: state.player.gold };
  return { version: 33, state };
}

function buildStashOverflowSave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 33;
  state.rngSeed = 3;
  state.rngCalls = 0;
  state.enemies = [];
  state.rewards = { ...state.rewards, chests: 1, normalChests: 1, bossChests: 0, actBossChests: 0 };
  state.stash = { ...state.stash, capacity: 12, items: Array.from({ length: 12 }, weakOverflowItem), stored: 12, filter: "all", sort: "score" };
  state.heroes = state.heroes.map((hero) => ({ ...hero, equipment: strongEquipment() }));
  state.player = { ...state.heroes[0], exp: state.player.exp, gold: state.player.gold };
  return { version: 33, state };
}

function buildStashAdviceSave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 33;
  state.enemies = [];
  state.stash = { ...state.stash, capacity: 12, items: [adviceItem()], stored: 1, filter: "all", sort: "score" };
  state.heroes = state.heroes.map((hero) => ({ ...hero, equipment: {} }));
  state.player = { ...state.heroes[0], exp: state.player.exp, gold: state.player.gold };
  return { version: 33, state };
}

function buildStashLockSave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 34;
  state.enemies = [];
  state.stash = { ...state.stash, capacity: 12, items: [lockTargetItem()], stored: 1, sold: 0, salvaged: 0, filter: "all", sort: "score" };
  state.heroes = state.heroes.map((hero) => ({ ...hero, equipment: strongEquipment() }));
  state.player = { ...state.heroes[0], exp: state.player.exp, gold: state.player.gold };
  return { version: 34, state };
}

function buildStashSetSave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 35;
  state.enemies = [];
  state.heroes = state.heroes.map((hero) => ({ ...hero, equipment: {} }));
  state.player = { ...state.heroes[0], exp: state.player.exp, gold: state.player.gold };
  state.stash = { ...state.stash, capacity: 12, items: [stashSetItem("set-mage-staff", "weapon", "staff", { elementalDamage: 0.2 }), stashSetItem("set-warrior-body", "armor", "body", { defense: 20 }), stashSetItem("set-hunter-ring", "accessory", "ring", { penetration: 3 })], stored: 3, filter: "all", sort: "score" };
  return { version: 35, state };
}

function buildStashShipSave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 36;
  state.enemies = [];
  state.tick = 100;
  state.market = { ...state.market, shipListings: [], shipSlotReadyTicks: [0, 0, 0, 0], listed: 0 };
  state.stash = { ...state.stash, capacity: 12, items: [stashShipItem()], stored: 1, filter: "all", sort: "score" };
  return { version: 36, state };
}

function buildStashBatchShipSave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 36;
  state.enemies = [];
  state.tick = 0;
  state.market = { ...state.market, shipListings: [], shipSlotReadyTicks: [0, 0, 0, 0], listed: 0 };
  const items = [
    batchShipItem("locked-batch-demand", "weapon", "sword", 999, true),
    batchShipItem("batch-armor", "armor", "body", 520),
    batchShipItem("batch-ring", "accessory", "ring", 90, false, "Rare"),
    batchShipItem("batch-demand", "weapon", "sword", 180),
  ];
  state.stash = { ...state.stash, capacity: 12, items, stored: 4, filter: "all", sort: "score" };
  return { version: 36, state };
}

function buildStashAutoShipSave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 36;
  state.enemies = [];
  state.tick = 0;
  state.market = { ...state.market, shipListings: [], shipSlotReadyTicks: [0, 0, 0, 0], listed: 0 };
  state.heroes = state.heroes.map((hero) => ({ ...hero, equipment: strongEquipment() }));
  state.player = { ...state.heroes[0], exp: state.player.exp, gold: state.player.gold };
  state.stash = { ...state.stash, capacity: 12, items: [autoShipItem("auto-locked", true), autoShipUpgrade(), autoShipItem("auto-safe")], stored: 3, autoShip: false, filter: "all", sort: "score" };
  return { version: 36, state };
}

function stashSetItem(id, slot, type, stats) {
  return { id, name: id, slot, type, rarity: "Rare", level: 20, power: 40, stats: { power: 40, ...stats }, affixes: [] };
}

function stashShipItem() {
  return { id: "stash-direct-ship", name: "stash-direct-ship", slot: "weapon", type: "sword", rarity: "Legendary", level: 30, power: 180, stats: { power: 180 }, affixes: [] };
}

function batchShipItem(id, slot, type, power, locked = false, rarity = "Legendary") {
  return { id, name: id, slot, type, rarity, level: 30, power, stats: { power }, affixes: [], locked: locked || undefined };
}

function autoShipItem(id, locked = false) {
  return { id, name: id, slot: "weapon", type: "sword", rarity: "Rare", level: 30, power: 70, stats: { power: 70 }, affixes: [], locked: locked || undefined, synthesizable: false };
}

function autoShipUpgrade() {
  return { id: "auto-upgrade", name: "auto-upgrade", slot: "weapon", type: "staff", rarity: "Legendary", level: 30, power: 999999, stats: { power: 999999, elementalDamage: 0.5 }, affixes: [] };
}

function strongEquipment() {
  return { weapon: strongItem("weapon", "sword"), armor: strongItem("armor", "body"), accessory: strongItem("accessory", "ring") };
}

function strongItem(slot, type) {
  return { id: `strong-${slot}`, name: `strong-${slot}`, slot, type, rarity: "Cosmic", level: 999, power: 99999, stats: { power: 99999 }, affixes: [], synthesizable: false };
}

function weakOverflowItem(_, index) {
  return { id: `overflow-weak-${index}`, name: `overflow-weak-${index}`, slot: "weapon", type: "sword", rarity: "Common", level: 1, power: index + 1, stats: { power: index + 1 }, affixes: [], synthesizable: false };
}

function adviceItem() {
  return { id: "advice-upgrade", name: "advice-upgrade", slot: "weapon", type: "staff", rarity: "Rare", level: 20, power: 999, stats: { power: 999, cooldownReduction: 0.05 }, affixes: [] };
}

function lockTargetItem() {
  return { id: "lock-target", name: "lock-target", slot: "weapon", type: "staff", rarity: "Rare", level: 10, power: 120, stats: { power: 120 }, affixes: [] };
}

function stashPolicyDropResult(before, after, panel) {
  return {
    before: stashProbe(before),
    after: stashProbe(after),
    panel,
    pass:
      before.stash?.items?.length === 9 &&
      after.stash?.items?.length === 9 &&
      after.stash?.salvaged === (before.stash?.salvaged ?? 0) + 1 &&
      after.cube?.dust > before.cube?.dust &&
      panel.activeButtons >= 3,
  };
}

function stashOverflowResult(before, after, panel) {
  const ids = after.stash?.items?.map((item) => item.id) ?? [];
  return {
    before: stashProbe(before),
    after: stashProbe(after),
    panel,
    keptNew: ids.some((id) => !id.startsWith("overflow-weak-")),
    pass:
      before.stash?.items?.length === 12 &&
      after.stash?.items?.length === 12 &&
      after.stash?.discarded === (before.stash?.discarded ?? 0) + 1 &&
      !ids.includes("overflow-weak-0") &&
      ids.some((id) => !id.startsWith("overflow-weak-")),
  };
}

function stashLockResult(locked, after, panel) {
  const ids = after.stash?.items?.map((item) => item.id) ?? [];
  const equipped = after.heroes?.some((hero) => hero.equipment?.weapon?.id === "lock-target") ?? false;
  return {
    locked: stashProbe(locked),
    after: stashProbe(after),
    panel,
    pass:
      ids.includes("lock-target") &&
      locked.stash?.items?.[0]?.locked === true &&
      after.stash?.sold === locked.stash?.sold &&
      after.stash?.salvaged === locked.stash?.salvaged &&
      equipped === false &&
      panel.lockedCards === 1 &&
      panel.disabledStashButtons >= 3 &&
      panel.lockedText.includes("잠금"),
  };
}

function stashSetResult(before, after, panelBefore, panelAfter) {
  const beforeIds = before.stash?.items?.map((item) => item.id) ?? [];
  const afterIds = after.stash?.items?.map((item) => item.id) ?? [];
  const equipped = after.heroes?.flatMap((hero) => Object.values(hero.equipment ?? {}).map((item) => item.id)) ?? [];
  return {
    before: stashProbe(before),
    after: stashProbe(after),
    panelBefore,
    panelAfter,
    equipped,
    pass:
      beforeIds.length === 3 &&
      panelBefore.strategyText.includes("장비 전략") &&
      panelBefore.strategyButtonEnabled &&
      ["set-mage-staff", "set-warrior-body", "set-hunter-ring"].every((id) => equipped.includes(id)) &&
      ["set-mage-staff", "set-warrior-body", "set-hunter-ring"].every((id) => !afterIds.includes(id)) &&
      panelAfter.strategyButtonEnabled === false,
  };
}

function stashShipResult(before, after, panelBefore, panelAfter) {
  const beforeIds = before.stash?.items?.map((item) => item.id) ?? [];
  const afterIds = after.stash?.items?.map((item) => item.id) ?? [];
  const listing = after.market?.shipListings?.find((item) => item.item?.id === "stash-direct-ship");
  return {
    before: stashProbe(before),
    after: stashProbe(after),
    panelBefore,
    panelAfter,
    listing,
    pass:
      beforeIds.includes("stash-direct-ship") &&
      !afterIds.includes("stash-direct-ship") &&
      panelBefore.shipButtons === 1 &&
      panelBefore.shipChanceVisible &&
      listing?.seller === "player" &&
      listing?.shipSlot === 0 &&
      after.market?.listed === (before.market?.listed ?? 0) + 1 &&
      after.player?.gold === before.player?.gold,
  };
}

function stashBatchShipResult(before, after, panelBefore, panelAfter) {
  const beforeIds = before.stash?.items?.map((item) => item.id) ?? [];
  const afterIds = after.stash?.items?.map((item) => item.id) ?? [];
  const listedIds = after.market?.shipListings?.map((item) => item.item?.id) ?? [];
  const first = after.market?.shipListings?.[0];
  return {
    before: stashProbe(before),
    after: stashProbe(after),
    panelBefore,
    panelAfter,
    listedIds,
    pass:
      beforeIds.includes("locked-batch-demand") &&
      afterIds.join("|") === "locked-batch-demand" &&
      panelBefore.batchShipButtonEnabled &&
      panelBefore.batchShipText.includes("수요 선적") &&
      listedIds.length === 3 &&
      listedIds[0] === "batch-demand" &&
      first?.trendSlot === "weapon" &&
      after.market?.listed === (before.market?.listed ?? 0) + 3 &&
      panelAfter.batchShipButtonEnabled === false,
  };
}

function stashAutoShipResult(before, after, panelBefore, panelAfter) {
  const beforeIds = before.stash?.items?.map((item) => item.id) ?? [];
  const afterIds = after.stash?.items?.map((item) => item.id) ?? [];
  const listedIds = after.market?.shipListings?.map((item) => item.item?.id) ?? [];
  return {
    before: stashProbe(before),
    after: stashProbe(after),
    panelBefore,
    panelAfter,
    listedIds,
    keptIds: afterIds,
    pass:
      beforeIds.join("|") === "auto-locked|auto-upgrade|auto-safe" &&
      after.stash?.autoShip === true &&
      panelBefore.autoShipVisible &&
      panelBefore.autoShipActive === false &&
      panelAfter.autoShipActive === true &&
      listedIds.join("|") === "auto-safe" &&
      afterIds.includes("auto-locked") &&
      afterIds.includes("auto-upgrade") &&
      !afterIds.includes("auto-safe") &&
      after.market?.listed === (before.market?.listed ?? 0) + 1,
  };
}

function clickStashPolicy() {
  document.querySelector('button[data-action="stash-auto-salvage"]')?.click();
  document.querySelector('button[data-action="stash-auto-rank"][data-rank="Uncommon"]')?.click();
  document.querySelector('button[data-action="stash-sort"][data-sort="rarity"]')?.click();
  document.querySelector('button[data-action="stash-filter"][data-filter="weapon"]')?.click();
  document.querySelector('button[data-action="stash-filter"][data-filter="all"]')?.click();
}

async function fillStash(page) {
  for (let i = 0; i < 30; i += 1) {
    const count = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").stash?.items?.length ?? 0);
    if (count > 0) return count;
    await waitForChest(page);
    await page.evaluate(() => window.openRewardChest?.());
  }
  return 0;
}

function readStashPanelState() {
  const strategy = document.querySelector('button[data-action="stash-equip-set"]');
  const batchShip = document.querySelector('button[data-action="stash-ship-recommended"]');
  const autoShip = document.querySelector('button[data-action="stash-auto-ship"]');
  const shipButtons = [...document.querySelectorAll('button[data-action="stash-ship-list"]')];
  const shipText = shipButtons.map((button) => button.textContent ?? "").join(" | ");
  return {
    count: document.querySelectorAll(".stash-card").length,
    buttons: document.querySelectorAll(".stash-buttons button").length,
    shipButtons: shipButtons.length,
    shipText,
    shipChanceVisible: shipText.includes("성공률") && shipText.includes("%"),
    lockedCards: document.querySelectorAll(".stash-card.locked").length,
    disabledStashButtons: document.querySelectorAll(".stash-buttons button:disabled").length,
    policyButtons: document.querySelectorAll(".stash-toolbar button").length,
    activeButtons: document.querySelectorAll(".stash-toolbar button[data-active='true']").length,
    autoShipActive: autoShip instanceof HTMLButtonElement && autoShip.dataset.active === "true",
    autoShipVisible: autoShip instanceof HTMLButtonElement && (autoShip.textContent ?? "").includes("자동선적"),
    lockedText: [...document.querySelectorAll(".stash-card.locked")].map((node) => node.textContent ?? "").join(" | "),
    adviceText: [...document.querySelectorAll(".stash-advice")].map((node) => node.textContent ?? "").join(" | "),
    strategyButtonEnabled: strategy instanceof HTMLButtonElement && !strategy.disabled,
    strategyText: document.querySelector(".stash-strategy")?.textContent ?? "",
    batchShipButtonEnabled: batchShip instanceof HTMLButtonElement && !batchShip.disabled,
    batchShipText: document.querySelector(".stash-ship-strategy")?.textContent ?? "",
    text: document.querySelector("#party-panels")?.textContent ?? "",
  };
}

function stashProbe(snap) {
  return {
    count: snap.stash?.items?.length ?? 0,
    sold: snap.stash?.sold ?? 0,
    salvaged: snap.stash?.salvaged ?? 0,
    discarded: snap.stash?.discarded ?? 0,
    dust: snap.cube?.dust ?? 0,
    gold: snap.player?.gold ?? 0,
    autoSalvage: snap.stash?.autoSalvage ?? false,
    autoShip: snap.stash?.autoShip ?? false,
    autoRank: snap.stash?.autoSalvageMaxRank ?? "",
    filter: snap.stash?.filter ?? "",
    sort: snap.stash?.sort ?? "",
  };
}

async function exerciseBossSpawn(page, screenshotPath) {
  const seed = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}"));
  const payload = { version: 27, state: bossScenarioState(seed, 27) };
  const bossPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  try {
    trackDiagnostics(bossPage);
    await bossPage.addInitScript(seedConsent);
    await bossPage.addInitScript(installRenderProbe);
    await bossPage.addInitScript(writeSave, payload);
    await bossPage.goto(url);
    await bossPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    const found = await waitForBossReady(bossPage);
    const result = await waitForBossEvent(bossPage, found);
    await bossPage.screenshot({ path: screenshotPath });
    return result;
  } finally {
    await bossPage.close();
  }
}

async function exerciseActBossGate(page, screenshotPath) {
  const seed = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}"));
  const payload = { version: 27, state: actBossGateState(seed, 27) };
  const gatePage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  try {
    trackDiagnostics(gatePage);
    await gatePage.addInitScript(seedConsent);
    await gatePage.addInitScript(writeSave, payload);
    await gatePage.goto(url);
    await gatePage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await gatePage.evaluate(() => window.advanceTime?.(1000));
    const before = await readActBossGate(gatePage);
    await gatePage.evaluate(() => window.openRewardChest?.());
    await gatePage.evaluate(() => window.advanceTime?.(1000));
    const after = await readActBossGate(gatePage);
    await gatePage.screenshot({ path: screenshotPath });
    return { before, after, pass: actBossGatePass(before, after) };
  } finally {
    await gatePage.close();
  }
}

async function exerciseActBossAccessoryChest(page, screenshotPath) {
  const seed = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}"));
  const payload = { version: 27, state: actBossAccessoryState(seed, 27) };
  const chestPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  try {
    trackDiagnostics(chestPage);
    await chestPage.addInitScript(seedConsent);
    await chestPage.addInitScript(writeSave, payload);
    await chestPage.goto(url);
    await chestPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await chestPage.evaluate(() => window.openRewardChest?.());
    const result = await readActBossAccessory(chestPage);
    await chestPage.screenshot({ path: screenshotPath });
    return result;
  } finally {
    await chestPage.close();
  }
}

async function exerciseWarriorFirstReward(browser, url, seedSnap, screenshotPath) {
  const rewardPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  try {
    trackDiagnostics(rewardPage);
    await rewardPage.addInitScript(seedConsent);
    await rewardPage.addInitScript(writeSave, buildWarriorFirstRewardSave(seedSnap));
    await rewardPage.goto(url);
    await rewardPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await rewardPage.evaluate(() => window.openRewardChest?.());
    const result = await rewardPage.evaluate(readWarriorFirstReward);
    await rewardPage.screenshot({ path: screenshotPath });
    return result;
  } finally {
    await rewardPage.close();
  }
}

function actBossGatePass(before, after) {
  const visibleWave = before.enemies > 0 && before.domEnemies > 0;
  const blockedBossOnly = before.hud.includes("ACT 상자 대기") && before.bosses === 0;
  const openedGate = !after.hud.includes("ACT 상자 대기") && after.actBossChests === 0;
  return blockedBossOnly && visibleWave && before.actBossChests === 1 && openedGate;
}

function writeSave(save) {
  localStorage.setItem("save", JSON.stringify(save));
}

async function waitForBossReady(page) {
  await page.waitForFunction(hasBossLabel, null, { timeout: 15000 }).catch(() => false);
  return readBossState(page);
}

function hasBossLabel() {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const hasBoss = snap.enemies?.some((enemy) => enemy.boss) ?? false;
  return hasBoss && document.querySelectorAll(".dom-enemy[data-boss]").length > 0;
}

async function waitForBossEvent(page, found) {
  for (let i = 0; i < 180; i += 1) {
    const bossEvents = await page.evaluate(() => {
      window.advanceTime?.(34);
      const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
      return (snap.events ?? []).filter((event) => String(event.skillId ?? "").startsWith("boss_")).map((event) => event.skillId);
    });
    if (bossEvents.length) {
      const hasLoot = found.lootText?.some(Boolean) ?? false;
      const visibleLoot = found.labelText?.some((text) => found.lootText?.some((loot) => loot && text.includes(loot)));
      const pass = found.labelCount > 0 && Boolean(found.bosses[0].title) && hasLoot && visibleLoot;
      return { ...found, bossEvents, pass };
    }
  }
  return { ...found, pass: false };
}

async function readBossState(page) {
  return page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    const bosses = snap.enemies?.filter((enemy) => enemy.boss) ?? [];
    const labels = [...document.querySelectorAll(".dom-enemy")].filter((node) => node.dataset.boss);
    return {
      tick: snap.tick,
      heroes: snap.heroes?.map((hero) => ({ id: hero.id, hp: hero.hp, cooldown: hero.cooldown })),
      bosses: bosses.map((boss) => ({ id: boss.bossId, title: boss.bossTitle, pattern: boss.bossPattern })),
      labelCount: labels.length,
      labelText: labels.map((node) => node.querySelector(".dom-boss-label")?.textContent ?? ""),
      lootText: labels.map((node) => node.dataset.bossLoot ?? ""),
      bossEvents: (snap.events ?? []).filter((event) => String(event.skillId ?? "").startsWith("boss_")).map((event) => event.skillId),
    };
  });
}

async function readActBossGate(page) {
  return page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    return {
      hud: document.querySelector("#hud")?.textContent ?? "",
      enemies: snap.enemies?.length ?? 0,
      bosses: snap.enemies?.filter((enemy) => enemy.boss).length ?? 0,
      domEnemies: document.querySelectorAll(".dom-enemy").length,
      chests: snap.rewards?.chests ?? 0,
      actBossChests: snap.rewards?.actBossChests ?? 0,
    };
  });
}

async function readActBossAccessory(page) {
  return page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    const items = snap.heroes?.flatMap((hero) => Object.values(hero.equipment ?? {})) ?? [];
    const item = items.find(Boolean);
    const reward = snap.rewards?.history?.[0] ?? null;
    return { item, reward, actBossOpened: snap.rewards?.actBossOpened ?? 0, pass: item?.slot === "accessory" && reward?.title === "Act 보스 상자" };
  });
}

function readWarriorFirstReward() {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const weapon = snap.heroes?.[0]?.equipment?.weapon ?? null;
  const reward = snap.rewards?.history?.[0] ?? null;
  return {
    leader: snap.heroes?.[0]?.cls ?? null,
    weapon,
    reward,
    pass: snap.heroes?.[0]?.cls === "warrior" && weapon?.type === "sword" && reward?.itemName?.includes("검"),
  };
}

async function exerciseInvalidItemCleanup(browser, url, snap, shotPath) {
  const cleanupPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  trackDiagnostics(cleanupPage);
  await cleanupPage.addInitScript(seedConsent);
  await cleanupPage.addInitScript(installRenderProbe);
  await cleanupPage.addInitScript(writeSave, buildInvalidItemSave(snap));
  try {
    await cleanupPage.goto(url);
    await cleanupPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await cleanupPage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" })));
    const result = await cleanupPage.evaluate(readInvalidItemCleanup);
    await cleanupPage.screenshot({ path: shotPath });
    await cleanupPage.evaluate(() => document.querySelector('button[data-action="integrity-ack"]')?.click());
    const acknowledgedAfter = await cleanupPage.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").integrity?.acknowledged ?? false);
    return { ...result, acknowledgedAfter, pass: result.pass && acknowledgedAfter };
  } finally {
    await cleanupPage.close();
  }
}

function readInvalidItemCleanup() {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const equip = snap.heroes?.[0]?.equipment ?? {};
  const mail = snap.mailbox?.messages?.[0] ?? {};
  return {
    weapon: equip.weapon ?? null,
    armor: equip.armor ?? null,
    mailboxItem: mail.item ?? null,
    marketListings: snap.market?.listings?.length ?? 0,
    integrity: snap.integrity ?? null,
    noticeText: document.querySelector(".integrity-card")?.textContent ?? "",
    loadFailed: document.body.textContent?.includes("load failed") ?? false,
    pass:
      !equip.weapon &&
      equip.armor?.id === "valid-cleanup-armor" &&
      !mail.item &&
      (snap.market?.listings?.length ?? 0) === 0 &&
      snap.integrity?.cleanedItems === 4 &&
      document.querySelector(".integrity-card")?.textContent?.includes("정리 안내"),
  };
}

async function exerciseMarketAffixDescription(browser, url, snap, shotPath) {
  const marketPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  trackDiagnostics(marketPage);
  await marketPage.addInitScript(seedConsent);
  await marketPage.addInitScript(installRenderProbe);
  await marketPage.addInitScript(writeSave, buildMarketAffixSave(snap));
  try {
    await marketPage.goto(url);
    await marketPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await marketPage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "m" })));
    const result = await marketPage.evaluate(readMarketAffixDescription);
    await marketPage.screenshot({ path: shotPath });
    return result;
  } finally {
    await marketPage.close();
  }
}

function readMarketAffixDescription() {
  const text = [...document.querySelectorAll(".item-card")].map((node) => node.textContent ?? "").join(" ");
  return { text, pass: text.includes("성공률") && text.includes("%") && text.includes("치확") && text.includes("+5%") };
}

async function exerciseEliteEnemy(browser, url, snap, shotPath) {
  const elitePage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  trackDiagnostics(elitePage);
  await elitePage.addInitScript(seedConsent);
  await elitePage.addInitScript(installRenderProbe);
  await elitePage.addInitScript(writeSave, buildEliteEnemySave(snap));
  try {
    await elitePage.goto(url);
    await elitePage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    const before = await elitePage.evaluate(readEliteEnemyState);
    await elitePage.evaluate(() => window.advanceTime?.(34));
    const after = await elitePage.evaluate(readEliteEnemyState);
    await elitePage.screenshot({ path: shotPath });
    return { before, after, pass: before.labelCount > 0 && after.heroDot > 0 };
  } finally {
    await elitePage.close();
  }
}

function readEliteEnemyState() {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const labels = [...document.querySelectorAll(".dom-enemy[data-elite]")].map((node) => node.dataset.elite ?? "");
  const pick = (entity) => ({
    id: entity.id,
    hp: entity.hp,
    cooldown: entity.cooldown,
    range: entity.range,
    pos: entity.pos,
    eliteAffix: entity.eliteAffix,
    eliteTitle: entity.eliteTitle,
  });
  return {
    labels,
    labelCount: labels.length,
    tick: snap.tick,
    hero: snap.heroes?.map(pick) ?? [],
    enemy: snap.enemies?.[0] ? pick(snap.enemies[0]) : null,
    heroDot: Math.max(0, ...(snap.heroes ?? []).map((hero) => hero.dot?.power ?? 0)),
    events: (snap.events ?? []).map((event) => event.skillId).filter(Boolean),
  };
}

async function exerciseEnemyMotion(browser, url, snap, shotPath) {
  const motionPage = await browser.newPage({ viewport: { width: 1728, height: 260 } });
  trackDiagnostics(motionPage);
  await motionPage.addInitScript(seedConsent);
  await motionPage.addInitScript(installRenderProbe);
  await motionPage.addInitScript(writeSave, buildEnemyMotionSave(snap));
  try {
    await motionPage.goto(url);
    await motionPage.waitForFunction(() => document.querySelectorAll(".dom-enemy").length >= 12, null, { timeout: 15000 });
    const before = await motionPage.evaluate(readEnemyMotionState);
    await motionPage.evaluate(() => window.advanceTime?.(900));
    const after = await motionPage.evaluate(readEnemyMotionState);
    await motionPage.screenshot({ path: shotPath });
    return { before, after, pass: enemyMotionPass(before, after) };
  } finally {
    await motionPage.close();
  }
}

function readEnemyMotionState() {
  return [...document.querySelectorAll(".dom-enemy")].map((node) => ({
    monster: node.dataset.monster ?? "",
    sheet: node.dataset.motionSheet ?? "",
    profile: node.dataset.motionProfile ?? "",
    frame: node.dataset.motionFrame ?? "",
    bg: getComputedStyle(node.querySelector(".dom-sprite-layer")).backgroundPosition,
  }));
}

function enemyMotionPass(before, after) {
  const sheets = new Set(after.map((item) => item.sheet).filter(Boolean));
  const moved = after.some((item, index) => item.frame !== before[index]?.frame || item.bg !== before[index]?.bg);
  return after.length >= 12 && sheets.size >= 10 && moved && sheets.has("undead");
}

async function exerciseEnemyStateVisuals(browser, url, snap, shotPath) {
  const statePage = await browser.newPage({ viewport: { width: 1728, height: 300 } });
  trackDiagnostics(statePage);
  await statePage.addInitScript(seedConsent);
  await statePage.addInitScript(writeSave, buildEnemyStateVisualSave(snap));
  try {
    await statePage.goto(url);
    await statePage.waitForFunction(() => document.querySelectorAll(".dom-enemy").length >= 4, null, { timeout: 15000 });
    const result = await statePage.evaluate(readEnemyStateVisuals);
    await statePage.screenshot({ path: shotPath });
    return { ...result, pass: enemyStateVisualPass(result) };
  } finally {
    await statePage.close();
  }
}

function readEnemyStateVisuals() {
  return {
    enemies: [...document.querySelectorAll(".dom-enemy")].map((node) => {
      const sprite = node.querySelector(".dom-sprite-layer");
      const rect = node.getBoundingClientRect();
      return {
        id: node.id,
        monster: node.dataset.monster ?? "",
        motion: node.dataset.motion ?? "",
        effect: node.dataset.motionEffect ?? "",
        bossVisual: node.dataset.bossVisual ?? "",
        profile: node.dataset.motionProfile ?? "",
        frame: node.dataset.motionFrame ?? "",
        opacity: Number(getComputedStyle(node).opacity),
        transform: getComputedStyle(node).transform,
        filter: sprite ? getComputedStyle(sprite).filter : "",
        height: Math.round(rect.height),
      };
    }),
  };
}

function enemyStateVisualPass(result) {
  const byMotion = Object.fromEntries(result.enemies.map((enemy) => [enemy.motion, enemy]));
  const boss = result.enemies.find((enemy) => enemy.bossVisual);
  return (
    byMotion.attack?.effect === "lunge" &&
    byMotion.hit?.effect === "hit" &&
    byMotion.hit?.filter.includes("brightness") &&
    byMotion.dead?.effect === "collapse" &&
    byMotion.dead?.opacity < 0.8 &&
    Boolean(boss?.bossVisual) &&
    boss?.profile === "boss-crusher" &&
    (boss?.height ?? 0) > (byMotion.hit?.height ?? 0)
  );
}

async function exerciseNewClassFx(browser, url, snap, shotPath) {
  const fxPage = await browser.newPage({ viewport: { width: 1728, height: 360 } });
  trackDiagnostics(fxPage);
  await fxPage.addInitScript(seedConsent);
  await fxPage.addInitScript(installRenderProbe);
  await fxPage.addInitScript(writeSave, buildNewClassFxSave(snap));
  try {
    await fxPage.goto(url);
    await fxPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await fxPage.evaluate(() => window.advanceTime?.(40));
    await fxPage.waitForFunction(() => document.querySelectorAll(".dom-effect").length >= 10, null, { timeout: 5000 });
    const result = await fxPage.evaluate(readNewClassFxState);
    await fxPage.screenshot({ path: shotPath });
    return { ...result, pass: newClassFxPass(result) };
  } finally {
    await fxPage.close();
  }
}

function readNewClassFxState() {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const heroImages = [...document.querySelectorAll(".dom-player .dom-sprite-layer")].map((node) => getComputedStyle(node).backgroundImage);
  const dedicatedSheets = ["knight", "ranger", "sorcerer", "paladin", "druid"].filter((cls) => heroImages.some((image) => new RegExp(`${cls}(?:[._-]|%2E|%2D)`, "i").test(image)));
  const visualStack = readFxVisualStack();
  return {
    events: (snap.events ?? []).map((event) => event.skillId).filter(Boolean),
    sprites: [...document.querySelectorAll(".dom-effect")].map((node) => node.dataset.sprite ?? ""),
    effectCount: document.querySelectorAll(".dom-effect").length,
    dedicatedSheets,
    visualStack,
  };

  function readFxVisualStack() {
    const stage = document.querySelector("#stage");
    const rectOf = (node) => {
      const r = node.getBoundingClientRect();
      return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height) };
    };
    if (!(stage instanceof HTMLElement)) return { pass: false, count: 0 };
    const stageRect = rectOf(stage);
    const selector = ".dom-player,.dom-enemy,.dom-effect,.dom-boss-label,.dom-float";
    const visuals = [...document.querySelectorAll(selector)].map(rectOf).filter((r) => r.h > 0);
    const topMost = Math.min(...visuals.map((r) => r.t));
    const bottomMost = Math.max(...visuals.map((r) => r.b));
    const occupied = stageRect.b - topMost;
    const pass = visuals.length >= 10 && occupied <= 320 && topMost >= 0 && stageRect.b - bottomMost <= 80;
    return { count: visuals.length, topMost, bottomGap: stageRect.b - bottomMost, occupied, pass };
  }
}

function newClassFxPass(result) {
  const requiredSprites = ["star_cross", "light_orb", "slash_curve", "spark_line", "swirl", "smoke"];
  return (
    result.dedicatedSheets?.length === 5 &&
    requiredSprites.every((sprite) => result.sprites.includes(sprite)) &&
    result.effectCount >= 10 &&
    result.visualStack?.pass === true
  );
}

async function exerciseAssetCoverage(browser, url, snap, shotPath) {
  const classes = ["warrior", "archer", "mage", "priest", "rogue", "knight", "ranger", "sorcerer", "paladin", "druid"];
  const batches = [classes.slice(0, 5), classes.slice(5)];
  const results = [];
  for (let i = 0; i < batches.length; i += 1) {
    results.push(await exerciseAssetCoverageBatch(browser, url, snap, batches[i], i === 0 ? shotPath : ""));
  }
  const result = mergeAssetCoverage(results);
  return { ...result, pass: assetCoveragePass(result) };
}

async function exerciseAssetCoverageBatch(browser, url, snap, classes, shotPath) {
  const page = await browser.newPage({ viewport: { width: 1728, height: 420 } });
  trackDiagnostics(page);
  await page.addInitScript(seedConsent);
  await page.addInitScript(writeSave, buildAssetCoverageSave(snap, classes));
  try {
    await page.goto(url);
    await page.waitForFunction(() => document.querySelectorAll(".dom-player").length >= 5, null, { timeout: 15000 });
    await page.evaluate(() => window.advanceTime?.(16));
    const result = await page.evaluate(readAssetCoverageState);
    if (shotPath) await page.screenshot({ path: shotPath });
    return result;
  } finally {
    await page.close();
  }
}

function mergeAssetCoverage(results) {
  return {
    heroes: results.flatMap((result) => result.heroes),
    classes: results.flatMap((result) => result.classes),
    sheets: results.flatMap((result) => result.sheets),
    paladinImage: results.map((result) => result.paladinImage).find(Boolean) ?? "",
    brokenImages: results.reduce((sum, result) => sum + result.brokenImages, 0),
  };
}

function readAssetCoverageState() {
  const nodes = [...document.querySelectorAll(".dom-player")];
  const heroes = nodes.map((node) => {
    const image = getComputedStyle(node.querySelector(".dom-sprite-layer")).backgroundImage;
    return { cls: node.dataset.cls, sheet: node.dataset.motionSheet, image };
  });
  const images = heroes.map((hero) => hero.image);
  return {
    heroes,
    classes: heroes.map((hero) => hero.cls).filter(Boolean),
    sheets: heroes.map((hero) => hero.sheet).filter(Boolean),
    paladinImage: images.find((image) => /paladin/i.test(image)) ?? "",
    brokenImages: [...document.images].filter((img) => img.complete && img.naturalWidth === 0).length,
  };
}

function assetCoveragePass(result) {
  const classes = ["warrior", "archer", "mage", "priest", "rogue", "knight", "ranger", "sorcerer", "paladin", "druid"];
  const expectedSheets = classes.map((cls) => `puny-${cls}`);
  return (
    classes.every((cls) => result.classes.includes(cls)) &&
    expectedSheets.every((sheet) => result.sheets.includes(sheet)) &&
    /paladin/i.test(result.paladinImage) &&
    result.brokenImages === 0
  );
}

function buildAssetCoverageSave(snap, classes) {
  const heroes = classes.map((cls, index) => assetCoverageHero(snap, cls, index));
  const roster = { ...snap.roster, started: true, unlocked: classes, formation: classes.slice(0, 5) };
  const ranks = { ...snap.runes?.ranks, "party-charter": 2 };
  const state = { ...snap, version: 32, rngCalls: 0, enemies: [], heroes, roster, runes: { ...snap.runes, ranks } };
  return { version: 32, state: { ...state, player: { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold } } };
}

function assetCoverageHero(snap, cls, index) {
  const item = cleanupItem(`asset-${cls}-weapon`, "weapon", cls.includes("ranger") || cls === "archer" ? "bow" : "sword");
  const hero = localeDetailHero(snap, cls, index, item);
  return { ...hero, motion: "walk", motionTick: 0, cooldown: 10, pos: { x: index * 6, y: index % 2 } };
}

async function exerciseHeroMotion(browser, url, snap, shotPath) {
  const heroPage = await browser.newPage({ viewport: { width: 1728, height: 320 } });
  trackDiagnostics(heroPage);
  await heroPage.addInitScript(seedConsent);
  await heroPage.addInitScript(installRenderProbe);
  await heroPage.addInitScript(writeSave, buildHeroMotionSave(snap));
  try {
    await heroPage.goto(url);
    await heroPage.waitForFunction(() => document.querySelectorAll(".dom-player").length >= 5, null, { timeout: 15000 });
    const before = await heroPage.evaluate(readHeroMotionState);
    await heroPage.evaluate(() => window.advanceTime?.(260));
    const mid = await heroPage.evaluate(readHeroMotionState);
    await heroPage.evaluate(() => window.advanceTime?.(360));
    await heroPage.waitForTimeout(180);
    const after = await heroPage.evaluate(readHeroMotionState);
    await heroPage.screenshot({ path: shotPath });
    return { before, mid, after, pass: heroMotionPass(before, mid, after) };
  } finally {
    await heroPage.close();
  }
}

function readHeroMotionState() {
  return [...document.querySelectorAll(".dom-player")].map((node) => {
    const sprite = node.querySelector(".dom-sprite-layer");
    return {
      motion: node.dataset.motion ?? "",
      display: node.dataset.displayMotion ?? "",
      effect: node.dataset.motionEffect ?? "",
      facing: node.dataset.facing ?? "",
      phase: node.dataset.motionPhase ?? "",
      cell: node.dataset.motionCell ?? "",
      opacity: Number(getComputedStyle(node).opacity),
      rootTransform: getComputedStyle(node).transform,
      transform: sprite ? getComputedStyle(sprite).transform : "",
      filter: sprite ? getComputedStyle(sprite).filter : "",
      bg: sprite ? getComputedStyle(sprite).backgroundPosition : "",
      w: Math.round(node.getBoundingClientRect().width),
      h: Math.round(node.getBoundingClientRect().height),
    };
  });
}

function heroMotionPass(before, mid, after) {
  const byMotion = Object.fromEntries(before.map((hero) => [hero.motion, hero]));
  const settled = after.filter((hero) => ["attack", "skill", "hit"].includes(hero.motion));
  const eastRow = [...before, ...mid, ...after].every((hero) => String(hero.cell ?? "").endsWith(",64"));
  const readableSize = before.every((hero) => hero.w >= 40 && hero.h >= 40 && hero.w <= 50 && hero.h <= 50);
  const actionFramesMove = before.every((start, index) => {
    if (!["attack", "skill", "hit", "dead"].includes(start.motion)) return true;
    const later = [mid[index], after[index]].filter(Boolean);
    return later.some((next) => start.bg !== next.bg || start.cell !== next.cell);
  });
  return (
    eastRow &&
    readableSize &&
    actionFramesMove &&
    byMotion.walk?.facing === "right" &&
    facesRight(byMotion.walk) &&
    byMotion.skill?.facing === "left" &&
    facesLeft(byMotion.skill) &&
    byMotion.attack?.bg !== byMotion.skill?.bg &&
    byMotion.attack?.display === "attack" &&
    byMotion.attack?.effect === "strike" &&
    ["windup", "impact"].includes(byMotion.attack?.phase) &&
    byMotion.attack?.rootTransform !== "none" &&
    byMotion.skill?.display === "skill" &&
    byMotion.skill?.effect === "cast" &&
    ["windup", "impact"].includes(byMotion.skill?.phase) &&
    byMotion.skill?.rootTransform !== "none" &&
    byMotion.hit?.effect === "recoil" &&
    byMotion.hit?.filter.includes("brightness") &&
    byMotion.dead?.display === "dead" &&
    byMotion.dead?.effect === "collapse" &&
    byMotion.dead?.opacity < 0.8 &&
    byMotion.dead?.cell === "704,64" &&
    settled.every((hero) => hero.display === "idle")
  );
}

function facesRight(hero) {
  return String(hero?.transform ?? "").startsWith("matrix(1,");
}

function facesLeft(hero) {
  return String(hero?.transform ?? "").startsWith("matrix(-1,");
}

async function exerciseIdleSoak(browser, url, shotPath) {
  const soakPage = await browser.newPage({ viewport: { width: 1728, height: 724 } });
  trackDiagnostics(soakPage);
  await soakPage.addInitScript(() => localStorage.clear());
  await soakPage.addInitScript(seedConsent);
  await soakPage.addInitScript(installRenderProbe);
  try {
    await soakPage.goto(url);
    await soakPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await ensureStarterSelected(soakPage);
    await soakPage.evaluate(() => window.advanceTime?.(1000));
    const before = await soakPage.evaluate(readIdleSoakState);
    for (let i = 0; i < 240; i += 1) await soakPage.evaluate(() => window.advanceTime?.(1000));
    await soakPage.evaluate(() => window.saveOverlayState?.());
    const after = await soakPage.evaluate(readIdleSoakState);
    const farming = idleFarmingSample(before, after, 240);
    await soakPage.screenshot({ path: shotPath });
    return { seconds: 240, before, after, farming, pass: idleSoakPass(before, after, farming) };
  } finally {
    await soakPage.close();
  }
}

function readIdleSoakState() {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const save = localStorage.getItem("save") ?? "";
  const count = (selector) => document.querySelectorAll(selector).length;
  const rectOf = (node) => {
    const r = node.getBoundingClientRect();
    return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height) };
  };
  const stage = document.querySelector("#stage");
  const world = document.querySelector(".dom-world-far");
  const actors = [...document.querySelectorAll("#stage > .dom-player,#stage > .dom-enemy,#stage > .dom-pet")];
  const stageRect = stage instanceof HTMLElement ? rectOf(stage) : null;
  const worldRect = world instanceof HTMLElement ? rectOf(world) : null;
  const actorRects = actors.map(rectOf);
  const topMost = Math.min(...actorRects.map((r) => r.t));
  const bottomMost = Math.max(...actorRects.map((r) => r.b));
  const stagePass = Boolean(stageRect && worldRect && actors.length && stageRect.h <= 240 && stageRect.b === innerHeight && stageRect.b - bottomMost <= 24);
  const memory = performance.memory
    ? {
        used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
        total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
      }
    : null;
  return {
    tick: snap.tick ?? 0,
    worldX: snap.worldX ?? 0,
    state: {
      level: snap.player?.level ?? 0,
      gold: snap.player?.gold ?? 0,
      heroes: snap.heroes?.length ?? 0,
      enemies: snap.enemies?.length ?? 0,
      floats: snap.floats ?? 0,
      effects: snap.effects ?? 0,
      stash: snap.stash?.items?.length ?? 0,
      chests: snap.rewards?.chests ?? 0,
      opened: snap.rewards?.opened ?? 0,
      bossOpened: snap.rewards?.bossOpened ?? 0,
      autoOpened: snap.rewards?.autoOpened ?? 0,
      bossPity: snap.rewards?.bossPity ?? 0,
    },
    dom: {
      stageChildren: count("#stage *"),
      players: count("#stage > .dom-player"),
      enemies: count("#stage > .dom-enemy"),
      pets: count("#stage > .dom-pet"),
      floats: count(".dom-float"),
      effects: count(".dom-effect"),
      actors: actors.length,
    },
    stage: { stage: stageRect, world: worldRect, occupied: stageRect ? stageRect.b - topMost : null, bottomGap: stageRect ? stageRect.b - bottomMost : null, pass: stagePass },
    saveBytes: save.length,
    memory,
  };
}

function idleFarmingSample(before, after, seconds) {
  const minutes = Math.max(1, seconds / 60);
  const stashGain = after.state.stash - before.state.stash;
  return {
    levelGain: after.state.level - before.state.level,
    goldGain: after.state.gold - before.state.gold,
    stashGain,
    stashPerMin: Number((stashGain / minutes).toFixed(2)),
    autoOpenedGain: after.state.autoOpened - before.state.autoOpened,
    bossPityGain: after.state.bossPity - before.state.bossPity,
  };
}

function idleSoakPass(before, after, farming) {
  const tickDelta = after.tick - before.tick;
  const boundedDom = after.dom.stageChildren <= Math.max(90, before.dom.stageChildren + 35);
  const boundedRuntime = after.state.floats <= 24 && after.state.effects <= 48;
  const savedCompact = after.saveBytes > 1000 && after.saveBytes <= 260000;
  const liveActors = after.dom.players >= 1 && after.dom.enemies >= 1 && after.dom.actors >= 2;
  const farmingMoved = farming.stashGain >= 1 && farming.goldGain >= 0;
  return tickDelta >= 7200 && after.stage.pass && boundedDom && boundedRuntime && savedCompact && liveActors && farmingMoved;
}

function bossScenarioState(snap, version) {
  const heroes = bossScenarioHeroes(snap);
  const boss = bossScenarioBoss(snap);
  return {
    version,
    tick: snap.tick,
    rngSeed: 20260616,
    rngCalls: 0,
    player: { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold },
    heroes,
    enemies: [boss],
    nextEnemyId: 999,
    progress: snap.progress,
    roster: bossScenarioRoster(snap, heroes),
    runes: snap.runes,
    cube: snap.cube,
    rewards: snap.rewards,
    achievements: snap.achievements,
    market: snap.market,
    pets: snap.pets,
    portal: snap.portal,
    mailbox: snap.mailbox,
  };
}

function actBossGateState(snap, version) {
  const heroes = bossScenarioHeroes(snap);
  return {
    ...bossScenarioState(snap, version),
    player: { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold },
    heroes,
    enemies: [],
    progress: { ...snap.progress, act: 1, stage: 10, difficulty: 1, stageKills: 10 },
    rewards: { ...snap.rewards, chests: 1, normalChests: 0, bossChests: 0, actBossChests: 1 },
  };
}

function actBossAccessoryState(snap, version) {
  const heroes = bossScenarioHeroes(snap).map((hero) => ({ ...hero, equipment: {} }));
  return {
    ...bossScenarioState(snap, version),
    rngSeed: 7,
    rngCalls: 0,
    player: { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold, equipment: {} },
    heroes,
    enemies: [],
    progress: { ...snap.progress, act: 2, stage: 10, difficulty: 2, stageKills: 10 },
    rewards: { ...snap.rewards, chests: 1, normalChests: 0, bossChests: 0, actBossChests: 1 },
  };
}

function chestMailState(snap, version) {
  return {
    ...bossScenarioState(snap, version),
    enemies: [],
    rewards: { ...snap.rewards, chests: 4, normalChests: 2, bossChests: 1, actBossChests: 1 },
    mailbox: { messages: [], claimed: 0, refreshes: 0, lastRefreshTick: 0 },
  };
}

function buildWarriorFirstRewardSave(snap) {
  const heroes = warriorFirstRewardHeroes(snap);
  const rewards = { ...snap.rewards, chests: 1, normalChests: 1, bossChests: 0, actBossChests: 0, opened: 0, normalOpened: 0, bossOpened: 0, actBossOpened: 0 };
  return { version: 27, state: { ...snap, version: 27, tick: 0, rngSeed: 1, rngCalls: 0, enemies: [], heroes, player: { ...heroes[0], exp: 0, gold: 0 }, roster: { unlocked: ["mage", "warrior", "archer"], formation: ["warrior", "mage", "archer"] }, rewards } };
}

function buildInvalidItemSave(snap) {
  const badType = { ...cleanupItem("bad-cleanup-weapon", "weapon", "sword"), type: "ring" };
  const badRarity = { ...cleanupItem("bad-cleanup-mail", "weapon", "sword"), rarity: "Hacked" };
  const validArmor = cleanupItem("valid-cleanup-armor", "armor", "body");
  const heroes = snap.heroes.map((hero, index) => (index === 0 ? { ...hero, equipment: { weapon: badType, armor: validArmor } } : hero));
  const state = {
    ...snap,
    version: 27,
    rngCalls: 0,
    enemies: [],
    heroes,
    player: { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold },
    mailbox: { ...snap.mailbox, messages: [{ id: "mail-bad-item", title: "무효 장비", item: badRarity }] },
    market: { ...snap.market, listings: [{ id: "market-bad-item", item: badType, price: 100, seller: "guild" }] },
  };
  return { version: 27, state };
}

function buildMarketAffixSave(snap) {
  const item = {
    ...cleanupItem("market-affix-sword", "weapon", "sword"),
    name: "시장 어픽스 검",
    affixes: [{ id: "market-crit", name: "정밀", stat: "critChance", value: 0.05 }],
  };
  const listing = { id: "market-affix", item, price: 10, seller: "guild" };
  const state = { ...snap, version: 27, rngCalls: 0, player: { ...snap.player, gold: 100 }, market: { ...snap.market, listings: [listing] } };
  return { version: 27, state };
}

function buildSetBonusSave(snap) {
  const gear = {
    weapon: setItem("set-storm-weapon", "weapon", "sword"),
    armor: setItem("set-storm-armor", "armor", "body"),
    accessory: setItem("set-storm-ring", "accessory", "ring"),
  };
  const heroes = snap.heroes.map((hero, index) => (index === 0 ? { ...hero, equipment: gear } : hero));
  const player = { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold };
  return { version: 27, state: { ...snap, version: 27, rngCalls: 0, heroes, player, enemies: [] } };
}

function setItem(id, slot, type) {
  return { ...cleanupItem(id, slot, type), rarity: "Legendary", setId: "storm", name: `폭풍 ${id}` };
}

function buildLocaleDetailSave(snap) {
  const item = cleanupItem("locale-detail-sword", "weapon", "sword");
  const classes = ["knight", "ranger", "sorcerer", "paladin", "druid"];
  const unlocked = ["warrior", "archer", "mage", "priest", "rogue", ...classes];
  const heroes = classes.map((cls, index) => localeDetailHero(snap, cls, index, item));
  const listing = { id: "locale-detail-market", item, price: 10, seller: "guild" };
  const market = { ...snap.market, listings: [listing], shipListings: [] };
  const player = { ...heroes[0], exp: snap.player.exp, gold: 100 };
  const ranks = { ...snap.runes?.ranks, "party-charter": 2, "skill-manual": 2 };
  const roster = { ...snap.roster, unlocked, formation: classes };
  const runes = { ...snap.runes, ranks };
  return { version: 27, state: { ...snap, version: 27, rngCalls: 0, heroes, player, market, roster, runes } };
}

function localeDetailHero(snap, cls, index, item) {
  const base = snap.heroes[index % snap.heroes.length] ?? snap.player;
  const { skills: _skills, ...rest } = base;
  const maxHp = 110 + index * 8;
  return {
    ...rest,
    id: index === 0 ? "player" : `hero-${index + 1}-${cls}`,
    kind: "player",
    cls,
    level: snap.player.level ?? 1,
    hp: maxHp,
    maxHp,
    power: 16 + index * 3,
    defense: 6 + index,
    range: localeDetailRange(cls),
    pos: { x: index * 10, y: index % 2 },
    equipment: index === 0 ? { ...rest.equipment, weapon: item } : rest.equipment ?? {},
  };
}

function localeDetailRange(cls) {
  return { knight: 14, ranger: 54, sorcerer: 64, paladin: 18, druid: 46 }[cls] ?? 40;
}

function buildNewClassFxSave(snap) {
  const classes = ["knight", "ranger", "sorcerer", "paladin", "druid"];
  const heroes = classes.map((cls, index) => newClassFxHero(snap, cls, index));
  const enemies = classes.map((cls, index) => newClassFxEnemy(snap, cls, index));
  const ranks = { ...snap.runes?.ranks, "party-charter": 2, "skill-manual": 2 };
  const roster = { ...snap.roster, unlocked: ["warrior", "archer", "mage", "priest", "rogue", ...classes], formation: classes };
  const skillTactics = { ...snap.skillTactics, priority: newClassFxPriority() };
  const state = { ...snap, version: 32, rngCalls: 0, heroes, enemies, nextEnemyId: 950, roster, runes: { ...snap.runes, ranks }, skillTactics };
  return { version: 32, state: { ...state, player: { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold } } };
}

function newClassFxPriority() {
  return {
    knight: ["knight_guard"],
    ranger: ["ranger_volley"],
    sorcerer: ["sorcerer_chain"],
    paladin: ["paladin_heal"],
    druid: ["druid_bloom"],
  };
}

function newClassFxHero(snap, cls, index) {
  const hero = localeDetailHero(snap, cls, index, cleanupItem(`fx-${cls}-weapon`, "weapon", "sword"));
  const hp = cls === "paladin" ? Math.max(1, hero.maxHp - 30) : hero.maxHp;
  return { ...hero, hp, skills: [], cooldown: 0, pos: { x: index * 8, y: index % 2 } };
}

function newClassFxEnemy(snap, cls, index) {
  return {
    ...snap.player,
    id: `fx-enemy-${cls}`,
    kind: "enemy",
    cls: "warrior",
    monster: index % 2 === 0 ? "skeleton" : "goblin",
    level: 30,
    hp: 900,
    maxHp: 900,
    power: 1,
    defense: 0,
    range: 8,
    pos: { x: 20 + index * 3, y: index % 2 },
    facing: -1,
    cooldown: 10,
    motion: "walk",
  };
}

function buildEliteEnemySave(snap) {
  const heroes = bossScenarioHeroes(snap);
  const enemy = {
    ...snap.player,
    id: "elite-e2e-venom",
    kind: "enemy",
    cls: "warrior",
    monster: "venom-slime",
    eliteAffix: "venom",
    eliteTitle: "맹독 정예",
    eliteRewardMul: 1.7,
    level: 24,
    hp: 180,
    maxHp: 180,
    power: 12,
    defense: 3,
    range: 120,
    pos: { x: 8, y: 0 },
    facing: -1,
    cooldown: 0,
    motion: "walk",
  };
  const state = { ...snap, version: 27, rngCalls: 0, heroes, player: { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold }, enemies: [enemy], nextEnemyId: 900 };
  return { version: 27, state };
}

function buildEnemyMotionSave(snap) {
  const heroes = bossScenarioHeroes(snap);
  const ids = [
    "slime", "bat", "goblin", "skeleton", "ghost", "spider",
    "beetle", "cactus", "crystal", "eyerock", "flameeye", "frostturtle",
  ];
  const enemies = ids.map((monster, index) => enemyMotionEntity(snap, monster, index));
  const state = { ...snap, version: 32, tick: 0, rngCalls: 0, heroes, player: { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold }, enemies, nextEnemyId: 950 };
  return { version: 32, state };
}

function buildEnemyStateVisualSave(snap) {
  const heroes = bossScenarioHeroes(snap);
  const specs = [
    ["attack", "goblin", 20],
    ["hit", "skeleton", 31],
    ["dead", "ghost", 42],
    ["attack", "brute", 55, "crusher"],
  ];
  const enemies = specs.map((spec, index) => enemyStateVisualEntity(snap, spec, index));
  const player = { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold };
  return { version: 32, state: { ...snap, version: 32, tick: 0, rngCalls: 0, heroes, player, enemies, nextEnemyId: 980 } };
}

function buildHeroMotionSave(snap) {
  const specs = [
    ["warrior", "walk", 1, -18],
    ["archer", "attack", 1, -40],
    ["mage", "skill", -1, 45],
    ["priest", "hit", -1, 36],
    ["rogue", "dead", -1, 30],
  ];
  const heroes = specs.map((spec, index) => heroMotionHero(snap, spec, index));
  const ranks = { ...snap.runes?.ranks, "party-charter": 2 };
  const roster = { ...snap.roster, unlocked: specs.map(([cls]) => cls), formation: specs.map(([cls]) => cls) };
  const enemy = heroMotionEnemy(snap);
  const player = { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold };
  const state = { ...snap, version: 32, tick: 0, rngCalls: 0, heroes, player, enemies: [enemy], nextEnemyId: 990, roster, runes: { ...snap.runes, ranks } };
  return { version: 32, state };
}

function heroMotionHero(snap, spec, index) {
  const [cls, motion, facing, x] = spec;
  const hero = localeDetailHero(snap, cls, index, cleanupItem(`motion-${cls}-weapon`, "weapon", "sword"));
  const motionTick = motion === "dead" ? 10 : ["attack", "skill", "hit"].includes(motion) ? 8 : 0;
  return {
    ...hero,
    id: index === 0 ? "player" : `motion-hero-${cls}`,
    level: snap.player.level,
    hp: motion === "dead" ? -999 : hero.maxHp,
    motion,
    motionTick,
    facing,
    cooldown: 9,
    skills: [],
    pos: { x, y: index % 2 },
  };
}

function heroMotionEnemy(snap) {
  return {
    ...snap.player,
    id: "hero-motion-target",
    kind: "enemy",
    monster: "slime",
    boss: true,
    hp: 999,
    maxHp: 999,
    power: 0,
    defense: 999,
    range: 1,
    pos: { x: 0, y: 0 },
    facing: -1,
    cooldown: 9999,
    motion: "idle",
  };
}

function enemyStateVisualEntity(snap, spec, index) {
  const [motion, monster, x, bossPattern] = spec;
  return {
    ...enemyMotionEntity(snap, monster, index),
    id: `state-${motion}-${monster}`,
    boss: Boolean(bossPattern),
    bossId: bossPattern ? `state-${bossPattern}` : undefined,
    bossTitle: bossPattern ? "검수 파쇄자" : undefined,
    bossPattern,
    hp: motion === "dead" ? 40 : 120,
    maxHp: 160,
    motion,
    range: 120,
    cooldown: 10,
    pos: { x, y: index % 2 },
  };
}

function enemyMotionEntity(snap, monster, index) {
  return {
    ...snap.player,
    id: `motion-${monster}`,
    kind: "enemy",
    cls: "warrior",
    monster,
    level: 20,
    hp: 120,
    maxHp: 120,
    power: 1,
    defense: 0,
    range: 20,
    pos: { x: 22 + index * 9, y: index % 2 },
    facing: -1,
    cooldown: 10,
    motion: "walk",
  };
}

function cleanupItem(id, slot, type) {
  return { id, name: id, slot, type, rarity: "Common", level: 1, power: 1, stats: { power: 1 }, affixes: [] };
}

function warriorFirstRewardHeroes(snap) {
  const byClass = (cls) => snap.heroes.find((hero) => hero.cls === cls);
  return ["warrior", "mage", "archer"].map((cls, index) => {
    const hero = byClass(cls) ?? snap.heroes[index];
    return { ...hero, id: index === 0 ? "player" : `hero-${index + 1}-${cls}`, cls, equipment: {} };
  });
}

function bossScenarioHeroes(snap) {
  return snap.heroes.map((hero, index) => ({
    ...hero,
    hp: 100,
    maxHp: 100,
    skills: [],
    cooldown: 9,
    pos: { x: index * 10, y: 0 },
  }));
}

function bossScenarioBoss(snap) {
  return {
    ...snap.player,
    id: "boss-e2e-crusher",
    kind: "enemy",
    cls: "warrior",
    monster: "slime",
    boss: true,
    bossId: "e2e-crusher",
    bossTitle: "T1 A1-1 검수 파쇄자",
    bossPattern: "crusher",
    level: 1,
    hp: 2000,
    maxHp: 2000,
    power: 20,
    defense: 0,
    range: 120,
    pos: { x: 5, y: 0 },
    facing: -1,
    cooldown: 0,
    motion: "walk",
  };
}

function bossScenarioRoster(snap, heroes) {
  return { ...snap.roster, formation: heroes.map((hero) => hero.cls) };
}

async function exerciseCubeControls(page) {
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "c" })));
  const before = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const salvaged = await page.evaluate(() => {
    let clicks = 0;
    for (let i = 0; i < 9; i += 1) {
      const button = document.querySelector('button[data-action="cube-salvage"]');
      if (!(button instanceof HTMLButtonElement)) break;
      button.click();
      clicks += 1;
    }
    return clicks;
  });
  await page.evaluate(() => document.querySelector('button[data-action="cube-craft"][data-slot="weapon"]:not(:disabled)')?.click());
  await page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    if (!snap.heroes?.slice(1).some((hero) => hero.equipment?.weapon)) window.cubeCraft?.(1, "weapon");
  });
  await page.evaluate(() => document.querySelector('button[data-action="cube-fuse"]:not(:disabled)')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="cube-awaken"]:not(:disabled)')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="cube-enhance"]:not(:disabled)')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="cube-engrave"]:not(:disabled)')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="cube-decorate"]:not(:disabled)')?.click());
  await page.evaluate(() => document.querySelector('button[data-action="cube-inscribe"]:not(:disabled)')?.click());
  const withOptions = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await ensureGold(page, 1100);
  await page.evaluate(() => document.querySelector('button[data-action="cube-extract"]:not(:disabled)')?.click());
  const afterExtract = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => document.querySelector('button[data-action="cube-alchemy"]')?.click());
  const alchemyVisual = await page.evaluate(collectAlchemyVisual, before.cube?.alchemyGold ?? 0);
  await ensureGold(page, 3200);
  await page.evaluate(() => document.querySelector('button[data-action="cube-offer"][data-slot="accessory"]:not(:disabled)')?.click());
  const after = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const items = withOptions.heroes?.flatMap((hero) => Object.values(hero.equipment ?? {})) ?? [];
  const extractedItems = afterExtract.heroes?.flatMap((hero) => Object.values(hero.equipment ?? {})) ?? [];
  return {
    before: before.cube,
    after: after.cube,
    salvaged,
    leaderWeapon: after.heroes?.[0]?.equipment?.weapon?.name ?? null,
    upgraded: items.some((item) => item?.upgrade >= 1),
    awakened: items.some((item) => item?.awakened),
    engraved: items.some((item) => item?.engraving),
    decorated: items.some((item) => item?.decoration),
    inscribed: items.some((item) => item?.inscription),
    extracted: extractedItems.some((item) => !item?.engraving && (item?.decoration || item?.inscription)),
    alchemyVisual,
    offered: after.heroes?.[0]?.equipment?.accessory?.slot === "accessory",
    pass:
      salvaged > 0 &&
      after.cube?.salvages > before.cube?.salvages &&
      after.cube?.crafts > before.cube?.crafts &&
      after.cube?.fusions > before.cube?.fusions &&
      after.cube?.awakenings > before.cube?.awakenings &&
      after.cube?.enhancements > before.cube?.enhancements &&
      after.cube?.engravings > before.cube?.engravings &&
      after.cube?.decorations > before.cube?.decorations &&
      after.cube?.inscriptions > before.cube?.inscriptions &&
      after.cube?.alchemies > before.cube?.alchemies &&
      alchemyVisual.pass &&
      after.cube?.extractions > before.cube?.extractions &&
      after.cube?.offerings > before.cube?.offerings &&
      extractedItems.some((item) => !item?.engraving && (item?.decoration || item?.inscription)) &&
      after.heroes?.[0]?.equipment?.accessory?.slot === "accessory" &&
      after.cube?.level > before.cube?.level,
  };
}

async function exerciseLegacyCubePanel(browser, url, seedSnap) {
  const legacyPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  trackDiagnostics(legacyPage);
  await legacyPage.addInitScript(seedConsent);
  await legacyPage.addInitScript(installRenderProbe);
  await legacyPage.addInitScript((save) => localStorage.setItem("save", JSON.stringify(save)), buildLegacySave(seedSnap));
  await legacyPage.goto(url);
  await legacyPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
  await legacyPage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "c" })));
  const panel = await legacyPage.evaluate(readLegacyCubePanel);
  const before = JSON.parse(await legacyPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await legacyPage.evaluate(() => window.cubeFuse?.(0, "weapon"));
  await legacyPage.evaluate(() => document.querySelector('button[data-action="cube-engrave"][data-hero="0"][data-slot="weapon"]:not(:disabled)')?.click());
  await legacyPage.evaluate(() => document.querySelector('button[data-action="cube-decorate"][data-hero="0"][data-slot="weapon"]:not(:disabled)')?.click());
  await legacyPage.evaluate(() => document.querySelector('button[data-action="cube-inscribe"][data-hero="0"][data-slot="weapon"]:not(:disabled)')?.click());
  const after = JSON.parse(await legacyPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await legacyPage.close();
  const gear = after.heroes?.[0]?.equipment?.weapon;
  return {
    panel,
    fusionsBefore: before.cube?.fusions ?? 0,
    fusionsAfter: after.cube?.fusions ?? 0,
    donorStill: Boolean(after.heroes?.[1]?.equipment?.weapon),
    gear,
    pass:
      panel.nonSynthLabel &&
      panel.fuseDisabled &&
      panel.optionsEnabled &&
      after.cube?.fusions === before.cube?.fusions &&
      Boolean(after.heroes?.[1]?.equipment?.weapon) &&
      gear?.synthesizable === false &&
      Boolean(gear?.engraving && gear?.decoration && gear?.inscription),
  };
}

async function exerciseLockedCubeCraft(browser, url, seedSnap, screenshotPath) {
  const craftPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  try {
    trackDiagnostics(craftPage);
    await craftPage.addInitScript(seedConsent);
    await craftPage.addInitScript(installRenderProbe);
    await craftPage.addInitScript(writeSave, buildLockedCubeSave(seedSnap));
    await craftPage.goto(url);
    await craftPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await craftPage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "c" })));
    await craftPage.evaluate(() => window.cubeCraft?.(0, "weapon"));
    const result = await craftPage.evaluate(readLockedCubeCraft);
    await craftPage.screenshot({ path: screenshotPath });
    return result;
  } finally {
    await craftPage.close();
  }
}

async function exerciseStashCubeSynthesis(browser, url, seedSnap, screenshotPath) {
  const synthPage = await browser.newPage({ viewport: { width: 1728, height: 260 } });
  try {
    trackDiagnostics(synthPage);
    await synthPage.addInitScript(seedConsent);
    await synthPage.addInitScript(installRenderProbe);
    await synthPage.addInitScript(writeSave, buildStashSynthesisSave(seedSnap));
    await synthPage.goto(url);
    await synthPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await synthPage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "c" })));
    const before = JSON.parse(await synthPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelBefore = await synthPage.evaluate(readCubeSynthesisPanel);
    await synthPage.evaluate(() => document.querySelector('button[data-action="cube-synthesize-stash"]:not(:disabled)')?.click());
    const after = JSON.parse(await synthPage.evaluate(() => window.render_game_to_text?.() ?? "{}"));
    const panelAfter = await synthPage.evaluate(readCubeSynthesisPanel);
    await synthPage.screenshot({ path: screenshotPath });
    return stashSynthesisResult(before, after, panelBefore, panelAfter);
  } finally {
    await synthPage.close();
  }
}

function readLockedCubeCraft() {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const weapon = snap.heroes?.[0]?.equipment?.weapon ?? null;
  const panelText = document.querySelector("#party-panels")?.textContent ?? "";
  return {
    unlocked: snap.roster?.unlocked ?? [],
    weapon,
    panelText: panelText.slice(0, 220),
    pass: weapon?.slot === "weapon" && weapon.type !== "dagger" && !panelText.includes("단검"),
  };
}

function readLegacyCubePanel() {
  const cards = [...document.querySelectorAll(".item-card")];
  const card = cards.find((node) => node.textContent?.includes("legacy-main"));
  const button = (action) => card?.querySelector(`button[data-action="${action}"]`);
  const enabled = (action) => button(action) instanceof HTMLButtonElement && !button(action).disabled;
  return {
    text: card?.textContent ?? "",
    nonSynthLabel: card?.textContent?.includes("비합성") ?? false,
    fuseDisabled: button("cube-fuse") instanceof HTMLButtonElement && button("cube-fuse").disabled,
    optionsEnabled: enabled("cube-engrave") && enabled("cube-decorate") && enabled("cube-inscribe"),
  };
}

function buildLegacySave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  const main = legacyItem("legacy-main", 10);
  const donor = legacyItem("legacy-donor", 5);
  state.version = 25;
  state.rngSeed = 20260613;
  state.rngCalls = 0;
  state.nextEnemyId = 1;
  state.enemies = [];
  state.cube = { ...state.cube, dust: 40, level: 50 };
  state.heroes = state.heroes.map((hero, index) => ({ ...hero, equipment: { ...hero.equipment, weapon: index < 1 ? main : donor } }));
  state.player = { ...state.player, equipment: { ...state.player.equipment, weapon: main } };
  return { version: 25, state };
}

function buildLockedCubeSave(snap) {
  const heroes = (snap.heroes ?? []).slice(0, 3).map((hero) => ({ ...hero, equipment: {} }));
  const roster = { unlocked: ["mage", "warrior", "archer"], formation: ["mage", "warrior", "archer"] };
  const state = { ...snap, version: 27, rngSeed: 9, rngCalls: 0, enemies: [], roster, heroes };
  state.cube = { ...snap.cube, dust: 20 };
  state.player = { ...heroes[0], exp: snap.player.exp, gold: snap.player.gold, equipment: {} };
  return { version: 27, state };
}

function buildStashSynthesisSave(snap) {
  const state = JSON.parse(JSON.stringify(snap));
  state.version = 32;
  state.rngSeed = 91;
  state.rngCalls = 0;
  state.enemies = [];
  state.stash = { ...state.stash, capacity: 12, items: Array.from({ length: 9 }, commonSynthItem), stored: 9 };
  state.achievements = { ...state.achievements, obtainedRarities: ["Common"] };
  return { version: 32, state };
}

function commonSynthItem(_, index) {
  return { id: `synth-common-${index}`, name: `synth-common-${index}`, slot: "weapon", type: "sword", rarity: "Common", level: 1, power: 4, stats: { power: 4 }, affixes: [] };
}

function readCubeSynthesisPanel() {
  const button = document.querySelector('button[data-action="cube-synthesize-stash"]');
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  return {
    text: text.slice(0, 260),
    enabled: button instanceof HTMLButtonElement && !button.disabled,
    label: button?.textContent ?? "",
    hasLabel: text.includes("보관합성") || text.includes("Stash Synthesis"),
  };
}

function stashSynthesisResult(before, after, panelBefore, panelAfter) {
  const reward = after.stash?.items?.[0] ?? {};
  return {
    before: { count: before.stash?.items?.length ?? 0, fusions: before.cube?.fusions ?? 0 },
    after: { count: after.stash?.items?.length ?? 0, fusions: after.cube?.fusions ?? 0, rarity: reward.rarity },
    panelBefore,
    panelAfter,
    pass:
      panelBefore.enabled &&
      panelBefore.hasLabel &&
      before.stash?.items?.length === 9 &&
      after.stash?.items?.length === 1 &&
      reward.rarity === "Uncommon" &&
      after.cube?.fusions === (before.cube?.fusions ?? 0) + 1 &&
      (after.achievements?.obtainedRarities ?? []).includes("Uncommon"),
  };
}

function legacyItem(id, power) {
  return { id, name: id, slot: "weapon", type: "sword", rarity: "희귀", level: 5, power: 10, stats: { power }, affixes: [], synthesizable: false };
}

function collectAlchemyVisual(beforeAlchemyGold) {
  const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const floats = [...document.querySelectorAll(".dom-float")].map((node) => node.textContent ?? "");
  const event = (snap.events ?? []).find((item) => item.skillId === "alchemy_gold");
  const gained = (snap.cube?.alchemyGold ?? 0) - beforeAlchemyGold;
  const expected = `+${gained}G`;
  return { event: event?.text ?? "", floats, gained, expected, pass: floats.includes(expected) };
}

async function ensureGold(page, amount) {
  for (let i = 0; i < 180; i += 1) {
    const gold = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").player?.gold ?? 0);
    if (gold >= amount) return gold;
    await page.evaluate(() => {
      for (let j = 0; j < 12; j += 1) window.openRewardChest?.();
      window.claimOfflineRewards?.();
      window.advanceTime?.(1000);
    });
  }
  return page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").player?.gold ?? 0);
}

async function exerciseAchievementPanel(page) {
  await seedBossBoxAchievement(page);
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" })));
  await page.evaluate(() => {
    for (let i = 0; i < 12; i += 1) window.openRewardChest?.();
    window.advanceTime?.(1000);
  });
  const snap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const count = await page.evaluate(() => document.querySelectorAll(".achievement-item").length);
  const labels = await page.evaluate(() => [...document.querySelectorAll(".achievement-item")].map((node) => node.textContent ?? ""));
  const unlocked = snap.achievements?.unlocked ?? [];
  const expected = ["boss-box-10"];
  const hasObsession = labels.some((text) => text.includes("Obsession? No, Dedication."));
  const hasPerfectionist = labels.some((text) => text.includes("The Perfectionist"));
  const hasRookieMerchant = labels.some((text) => text.includes("Rookie Merchant"));
  const hasHorroricCube = labels.some((text) => text.includes("Horroric Cube"));
  const hasBoss100 = labels.some((text) => text.includes("보스 100"));
  const hasBoss50 = labels.some((text) => text.includes("보스 50"));
  const hasGeneric = labels.some((text) => text.includes("환생 1") || text.includes("성장 5") || text.includes("골드 100"));
  return {
    total: count,
    unlocked: unlocked.length,
    expected,
    hasObsession,
    hasPerfectionist,
    hasRookieMerchant,
    hasHorroricCube,
    hasBoss100,
    hasBoss50,
    hasGeneric,
    pass:
      count === 56 &&
      hasObsession &&
      hasPerfectionist &&
      hasRookieMerchant &&
      hasHorroricCube &&
      !hasBoss100 &&
      !hasBoss50 &&
      !hasGeneric &&
      expected.every((id) => unlocked.includes(id)),
  };
}

async function seedBossBoxAchievement(page) {
  await page.evaluate(() => window.saveOverlayState?.());
  await page.addInitScript(() => {
    const save = JSON.parse(localStorage.getItem("save") ?? "{}");
    save.state.rewards = { ...save.state.rewards, chests: 12, normalChests: 0, bossChests: 12, actBossChests: 0, opened: 0, bossOpened: 0 };
    localStorage.setItem("save", JSON.stringify(save));
  });
  await page.reload();
  await page.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
}

async function exerciseStatsPanel(page) {
  await page.evaluate(ensurePanelOpen, { panel: "stats", marker: "통계" });
  const snap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const panel = await page.evaluate(readStatsPanelState);
  const titles = (snap.stats ?? []).map((item) => item.title);
  return {
    count: panel.count,
    titles,
    text: panel.text.slice(0, 220),
    pass: panel.count === 8 && titles.includes("전투") && titles.includes("큐브") && panel.text.includes("강타"),
  };
}

function readStatsPanelState() {
  const cards = [...document.querySelectorAll(".stats-card")];
  return {
    count: cards.length,
    text: document.querySelector("#party-panels")?.textContent ?? "",
    labels: cards.map((node) => node.textContent ?? ""),
  };
}

async function exerciseMarketControls(page) {
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "m" })));
  await page.evaluate(() => document.querySelector('button[data-action="market-refresh"]')?.click());
  const before = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => {
    if (!document.querySelector('button[data-action="market-buy"]:not(:disabled)')) {
      document.querySelector('button[data-action="market-sell"]')?.click();
    }
    document.querySelector('button[data-action="market-buy"]:not(:disabled)')?.click();
  });
  await page.evaluate(() => {
    if (!document.querySelector('button[data-action="market-sell"]')) window.cubeCraft?.(0, "armor");
  });
  await page.evaluate(() => document.querySelector('button[data-action="market-sell"]')?.click());
  await page.evaluate(() => {
    if (!document.querySelector('button[data-action="market-ship-list"]')) window.cubeCraft?.(0, "weapon");
  });
  await page.evaluate(() => document.querySelector('button[data-action="market-ship-list"]')?.click());
  const listed = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const slotUi = await page.evaluate(readMarketSlotUi);
  await advanceUntilFirstShipmentReady(page, listed);
  await page.evaluate(() => document.querySelector('button[data-action="market-ship-collect"]:not(:disabled)')?.click());
  const after = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const marketRarities = after.market?.listings?.map((listing) => listing.item?.rarity) ?? [];
  return {
    before: before.market,
    listed: listed.market,
    after: after.market,
    slotUi,
    listings: after.market?.listings?.length ?? 0,
    marketRarities,
    gold: after.player?.gold ?? null,
    pass:
      after.market?.refreshed > 0 &&
      after.market?.bought > before.market?.bought &&
      listed.market?.listed > before.market?.listed &&
      listed.market?.shipListings?.length > 0 &&
      slotUi.pass &&
      after.market?.collected > before.market?.collected &&
      after.market?.shipListings?.length < listed.market?.shipListings?.length &&
      marketRarities.every(isOriginalRarity),
  };
}

async function advanceUntilFirstShipmentReady(page, snap) {
  const listing = snap.market?.shipListings?.[0];
  const seconds = Math.ceil(Math.max(1, ((listing?.readyTick ?? snap.tick) - snap.tick + 1) / 30));
  for (let i = 0; i < seconds; i += 1) await page.evaluate(() => window.advanceTime?.(1000));
}

function readMarketSlotUi() {
  const summary = document.querySelector(".market-summary")?.textContent ?? "";
  const history = document.querySelector(".market-demand-history")?.textContent ?? "";
  const ship = document.querySelector(".ship-listing")?.textContent ?? "";
  const demand = document.querySelector(".market-demand")?.textContent ?? "";
  const sell = document.querySelector(".market-sells")?.textContent ?? "";
  const quoteVisible = demand.includes("시장") && demand.includes("x") && sell.includes("G");
  const chanceVisible = demand.includes("성공률") && demand.includes("%") && sell.includes("성공률");
  const trendVisible = summary.includes("인기") && summary.includes("전환") && summary.includes("T");
  const historyVisible = history.includes("최근 수요") && history.includes("현재");
  return { summary, history, ship, demand, sell, quoteVisible, chanceVisible, trendVisible, historyVisible, pass: summary.includes("슬롯") && summary.includes("/4") && ship.includes("S") && quoteVisible && chanceVisible && trendVisible && historyVisible };
}

function isOriginalRarity(rarity) {
  return ["Common", "Uncommon", "Rare", "Legendary", "Immortal", "Arcana", "Beyond", "Celestial", "Divine", "Cosmic"].includes(rarity);
}

async function exerciseMailboxControls(page) {
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" })));
  const before = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  await page.evaluate(() => document.querySelector('button[data-action="mailbox-refresh"]')?.click());
  const cooldown = await readMailboxRefreshUi(page);
  await page.evaluate(() => document.querySelector('button[data-action="mailbox-claim"]:not(:disabled)')?.click());
  const after = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const cards = await page.evaluate(() => document.querySelectorAll(".mailbox-card").length);
  return {
    before: before.mailbox,
    after: after.mailbox,
    cards,
    cooldown,
    pass: cooldown.pass && cards > 0 && after.mailbox?.refreshes > before.mailbox?.refreshes && after.mailbox?.claimed > before.mailbox?.claimed,
  };
}

async function exerciseChestMailMigration(page, screenshotPath) {
  const seed = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}"));
  const payload = { version: 26, state: chestMailState(seed, 26) };
  const mailPage = await browser.newPage({ viewport: { width: 1728, height: 200 } });
  try {
    trackDiagnostics(mailPage);
    await mailPage.addInitScript(seedConsent);
    await mailPage.addInitScript(writeSave, payload);
    await mailPage.goto(url);
    await mailPage.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
    await mailPage.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" })));
    const before = await readChestMail(mailPage);
    await mailPage.evaluate(() => document.querySelector('button[data-action="mailbox-claim"]:not(:disabled)')?.click());
    const after = await readChestMail(mailPage);
    await mailPage.screenshot({ path: screenshotPath });
    return { before, after, pass: before.hasChestMail && before.rewards.chests === 0 && after.rewards.chests === 4 && after.claimed };
  } finally {
    await mailPage.close();
  }
}

async function readMailboxRefreshUi(page) {
  return await page.evaluate(() => {
    const summary = document.querySelector(".mailbox-summary")?.textContent ?? "";
    const button = document.querySelector('button[data-action="mailbox-refresh"]');
    const label = button?.textContent ?? "";
    return { summary, label, disabled: button?.disabled ?? false, pass: summary.includes("다음") && label.includes("대기") && Boolean(button?.disabled) };
  });
}

async function readChestMail(page) {
  return page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    const text = document.querySelector("#party-panels")?.textContent ?? "";
    return {
      text,
      rewards: snap.rewards,
      claimed: snap.mailbox?.messages?.[0]?.claimed ?? false,
      hasChestMail: text.includes("보유 상자 이전") && text.includes("N2/B1/A1"),
    };
  });
}

async function collectRewardFeed(page) {
  return await page.evaluate(() => {
    const root = document.querySelector("#reward-feed");
    const rows = [...document.querySelectorAll(".reward-feed-item")];
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    return {
      hidden: root?.hidden ?? true,
      rows: rows.length,
      text: root?.textContent ?? "",
      rects: rows.map(rect),
      pass: root?.hidden === false && rows.length >= 1 && rows.every((row) => rect(row).left >= 0 && rect(row).right <= innerWidth),
    };
  });
}

async function collectGoalFeed(page) {
  return await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".goal-feed-item")];
    const panel = document.querySelector("#party-panels");
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    const overlaps = (a, b) => {
      const x = a.left < b.right && a.right > b.left;
      const y = a.top < b.bottom && a.bottom > b.top;
      return x && y;
    };
    const text = rows.map((row) => row.textContent ?? "");
    const panelRect = panel instanceof HTMLElement && !panel.hidden ? rect(panel) : null;
    const clearsPanel = !panelRect || rows.every((row) => !overlaps(rect(row), panelRect));
    const hasLongProgress = text.some((item) => item.includes("보스 진행") || item.includes("Cube") || item.includes("업적"));
    const regionName = document.querySelector("#stage")?.dataset.regionName ?? "";
    return {
      rows: rows.length,
      text,
      regionName,
      rects: rows.map(rect),
      panelRect,
      pass:
        rows.length === 3 &&
        clearsPanel &&
        text.some((item) => item.includes("다음 보스") && item.includes("드랍")) &&
        text.some((item) => item.includes("파밍 목표") && item.includes("보스 보정")) &&
        regionName.length > 0 &&
        text.some((item) => item.includes(regionName)) &&
        hasLongProgress &&
        text.some((item) => item.includes("다음 장비")) &&
        rows.every((row) => rect(row).top >= 0 && rect(row).right <= innerWidth),
    };
  });
}

async function exercisePetPanel(page) {
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "t" })));
  const snap = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const ui = await page.evaluate(readPetPanelState);
  await page.evaluate(() => document.querySelector('button[data-action="pet-select"][data-pet="slime"]')?.click());
  await page.waitForTimeout(50);
  const after = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const companion = await page.evaluate(readPetCompanionState);
  const kills = Object.values(snap.pets?.kills ?? {});
  return {
    ...ui,
    unlocked: snap.pets?.unlocked ?? [],
    kills: snap.pets?.kills ?? {},
    active: after.pets?.active,
    companion,
    pass:
      ui.cards >= 5 &&
      ui.supporterCards === 0 &&
      ui.activeCards >= 1 &&
      ui.text.includes("박쥐 펫") &&
      ui.text.includes("점액 펫") &&
      after.pets?.active === "slime" &&
      companion.visible &&
      (snap.pets?.unlocked?.length ?? 0) > 0 &&
      kills.some((count) => count > 0),
  };
}

function readPetPanelState() {
  return {
    cards: document.querySelectorAll(".pet-card").length,
    supporterCards: document.querySelectorAll(".pet-card.supporter").length,
    activeCards: document.querySelectorAll(".pet-card.active").length,
    text: document.querySelector("#party-panels")?.textContent ?? "",
  };
}

function readPetCompanionState() {
  const node = document.querySelector(".dom-pet");
  const rect = node?.getBoundingClientRect();
  return {
    visible: !!rect && rect.width > 20 && rect.height > 20,
    pet: node?.dataset.pet ?? "",
    sheet: node?.dataset.motionSheet ?? "",
    frame: node?.dataset.motionFrame ?? "",
  };
}

async function exercisePortalPanel(page) {
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "o" })));
  const before = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const panel = await page.evaluate(readPortalPanelState);
  const target = await page.evaluate(() => document.querySelector('button[data-action="portal-travel"]')?.dataset.key ?? null);
  await page.evaluate(() => document.querySelector('button[data-action="portal-travel"]')?.click());
  const after = JSON.parse(await page.evaluate(() => window.render_game_to_text?.() ?? "{}"));
  const cards = await page.evaluate(() => document.querySelectorAll(".portal-card").length);
  return {
    before: before.portal,
    after: after.portal,
    cards,
    panel,
    target,
    progress: after.progress,
    pass:
      cards > 0 &&
      panel.hasLootTargets &&
      panel.hasRecommendation &&
      panel.hasFarmTargets &&
      after.portal?.travels > before.portal?.travels &&
      target === progressKey(after.progress) &&
      after.progress?.bossKills === 0,
  };
}

function readPortalPanelState() {
  const cards = [...document.querySelectorAll(".portal-card")];
  const text = document.querySelector("#party-panels")?.textContent ?? "";
  return {
    active: document.querySelectorAll(".portal-card.active").length,
    hasLootTargets: cards.some((card) => Boolean(card.dataset.bossLoot)) && text.includes("드랍"),
    hasRecommendation: text.includes("추천"),
    hasFarmTargets: cards.every((card) => Boolean(card.dataset.farmTarget)) && text.includes("파밍 목표") && text.includes("보스 보정"),
    text,
  };
}

function progressKey(progress) {
  return progress ? `${progress.difficulty}-${progress.act}-${progress.stage}` : null;
}

function installRenderProbe() {
  window.__renderProbe = { playerAdds: 0, enemyAdds: 0 };
  const count = (node) => {
    if (!(node instanceof HTMLElement)) return;
    if (node.classList.contains("dom-player")) window.__renderProbe.playerAdds += 1;
    if (node.classList.contains("dom-enemy")) window.__renderProbe.enemyAdds += 1;
  };
  const start = () => {
    const stage = document.querySelector("#stage");
    if (!stage) return requestAnimationFrame(start);
    new MutationObserver((items) => items.forEach((item) => item.addedNodes.forEach(count))).observe(stage, {
      childList: true,
      subtree: true,
    });
  };
  start();
}

async function collectImages() {
  const els = Array.from(document.querySelectorAll("#stage *"));
  const withBg = els.filter((e) => getComputedStyle(e).backgroundImage.startsWith("url"));
  const sized = await Promise.all(withBg.slice(0, 12).map(sizeBackground));
  return { bgElementCount: withBg.length, sized };

  function sizeBackground(e) {
    return new Promise((res) => {
      const m = getComputedStyle(e).backgroundImage.match(/url\(["']?(.+?)["']?\)/);
      const u = m?.[1] ?? "";
      const img = new Image();
      img.onload = () => res({ name: u.split("/").pop() ?? u, w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => res({ name: u.split("/").pop() ?? u, w: -1, h: -1 });
      img.src = u;
    });
  }
}

function readBackgroundLayer() {
  const far = document.querySelector(".dom-world-far");
  const floor = document.querySelector(".dom-world-floor");
  if (!(far instanceof HTMLElement)) return { pass: false };
  const style = getComputedStyle(far);
  const rect = far.getBoundingClientRect();
  const bandHeight = Number(far.dataset.worldBandHeight ?? 0);
  const footOffset = Number(far.dataset.worldFootOffset ?? 0);
  return {
    opacity: Number(style.opacity),
    image: style.backgroundImage,
    size: style.backgroundSize,
    position: style.backgroundPosition,
    height: Math.round(rect.height),
    bandHeight,
    footOffset,
    hasFloorLayer: Boolean(floor),
    pass: Number(style.opacity) > 0.9 && bandHeight >= 96 && bandHeight <= 140 && footOffset >= 70 && !floor,
  };
}

async function exerciseTallViewportBottomBand(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1279, height: 1324 } });
  await page.addInitScript(seedConsent);
  await page.goto(url);
  await page.waitForFunction(() => Boolean(window.render_game_to_text), null, { timeout: 15000 });
  await ensureStarterSelected(page);
  await page.waitForSelector("#stage > .dom-player", { timeout: 15000 });
  await page.evaluate(() => window.advanceTime?.(1000));
  const result = await page.evaluate(readTallViewportBottomBand);
  await page.screenshot({ path: "screenshots/02b-tall-bottom.png" });
  await page.close();
  return result;
}

function readTallViewportBottomBand() {
  const rect = (node) => {
    const r = node.getBoundingClientRect();
    return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height) };
  };
  const stage = document.querySelector("#stage");
  const world = document.querySelector(".dom-world-far");
  const actors = [...document.querySelectorAll("#stage > .dom-player,#stage > .dom-enemy,#stage > .dom-pet")].map(rect);
  if (!(stage instanceof HTMLElement) || !(world instanceof HTMLElement) || !actors.length) return { pass: false };
  const stageRect = rect(stage);
  const worldRect = rect(world);
  const bottomMost = Math.max(...actors.map((item) => item.b));
  const stageCenter = Math.round((stageRect.t + stageRect.b) / 2);
  const stageBottomGap = Math.round(innerHeight - stageRect.b);
  const actorBottomGap = Math.round(stageRect.b - bottomMost);
  const bottomBand = stageRect.h <= 240 && stageCenter >= Math.round(innerHeight * 0.86);
  const pass = innerHeight >= 1200 && bottomBand && stageBottomGap <= 2 && actorBottomGap <= 24 && worldRect.b === stageRect.b;
  return { viewport: { w: innerWidth, h: innerHeight }, stage: stageRect, world: worldRect, actorBottomGap, stageBottomGap, stageCenter, bottomBand, pass };
}

function readTaskbarCompanion() {
  const rectOf = (node) => {
    const r = node.getBoundingClientRect();
    return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const positionOf = (selector) => {
    const node = document.querySelector(selector);
    return node ? getComputedStyle(node).position : "missing";
  };
  const stage = document.querySelector("#stage");
  const world = document.querySelector(".dom-world-far");
  if (!(stage instanceof HTMLElement) || !(world instanceof HTMLElement)) return { pass: false };
  const stageRect = rectOf(stage);
  const worldRect = rectOf(world);
  const heroes = Array.from(document.querySelectorAll("#stage > .dom-player")).map(rectOf);
  const enemies = Array.from(document.querySelectorAll("#stage > .dom-enemy")).map(rectOf);
  const pets = Array.from(document.querySelectorAll("#stage > .dom-pet")).map(rectOf);
  const overlays = Array.from(document.querySelectorAll(".dom-effect,.dom-boss-label,.dom-float")).map(rectOf);
  const dockUi = Array.from(document.querySelectorAll("#goal-feed,#panel-dock")).map(rectOf);
  const actors = [...heroes, ...enemies, ...pets];
  const visuals = [...actors, ...overlays];
  const topMost = Math.min(...actors.map((r) => r.t));
  const visualTopMost = Math.min(...visuals.map((r) => r.t));
  const bottomMost = Math.max(...actors.map((r) => r.b));
  const actorBottomGaps = actors.map((r) => stageRect.b - r.b);
  const maxActorBottomGap = Math.max(...actorBottomGaps);
  const minActorBottomGap = Math.min(...actorBottomGaps);
  const maxHeroH = Math.max(0, ...heroes.map((r) => r.h));
  const maxEnemyH = Math.max(0, ...enemies.map((r) => r.h));
  const maxOverlayH = Math.max(0, ...overlays.map((r) => r.h));
  const occupied = stageRect.b - topMost;
  const occupiedWithFx = stageRect.b - visualTopMost;
  const stageBottomGap = Math.round(innerHeight - stageRect.b);
  const bottomGap = stageRect.b - bottomMost;
  const stageIsBottomBand = stageRect.h <= 240 && stageRect.t >= innerHeight - 240;
  const floatingUiAboveBand = dockUi.length >= 2 && dockUi.every((r) => r.b <= stageRect.t - 6 && r.t >= 0);
  const dockToStageGap = dockUi.map((r) => stageRect.t - r.b);
  const floatingUiGrounded = dockToStageGap.length >= 2 && dockToStageGap.every((gap) => gap >= 6 && gap <= 32);
  const allActorsGrounded = maxActorBottomGap <= 32 && minActorBottomGap >= -24;
  const fixedLayers = ["#stage", "#game-canvas", "#goal-feed", "#panel-dock", "#combat-dock", "#party-panels"].every((selector) => positionOf(selector) === "fixed");
  const pass = actors.length > 0 && fixedLayers && stageIsBottomBand && floatingUiAboveBand && floatingUiGrounded && allActorsGrounded && stageBottomGap <= 2 && worldRect.h <= 124 && occupied <= 160 && occupiedWithFx <= 300 && maxHeroH <= 48 && maxEnemyH <= 92 && maxOverlayH <= 160 && bottomGap <= 24;
  return { stage: stageRect, world: worldRect, dockUi, dockToStageGap, fixedLayers, stageIsBottomBand, floatingUiAboveBand, floatingUiGrounded, allActorsGrounded, maxActorBottomGap, minActorBottomGap, maxHeroH, maxEnemyH, maxOverlayH, overlayCount: overlays.length, occupied, occupiedWithFx, stageBottomGap, bottomGap, pass };
}

function collectSprites() {
  const state = JSON.parse(window.render_game_to_text?.() ?? "{}");
  const els = Array.from(document.querySelectorAll("#stage *"));
  const roots = Array.from(document.querySelectorAll("#stage > .dom-entity"));
  const heroSheet = /(?:rpg_classes|player_mage_sheet|\/(?:warrior|archer|mage|priest|rogue|knight|ranger|sorcerer|paladin|druid)\b)/;
  const heroes = els.filter((e) => heroSheet.test(getComputedStyle(e).backgroundImage)).map(rectOf);
  const enemies = roots.filter((e) => e.classList.contains("dom-enemy")).map(rectOf);
  const enemySheets = els.filter((e) => e.closest(".dom-enemy")).map(spriteName).filter(Boolean);
  return {
    vw: window.innerWidth,
    vh: window.innerHeight,
    heroes,
    enemies,
    enemySheets,
    appendProbe: window.__renderProbe ?? null,
    stateBackgroundTheme: state.backgroundTheme ?? null,
    stateRegionName: state.regionName ?? null,
    stateCounts: { heroes: state.heroes?.length ?? 0, enemies: state.enemies?.length ?? 0 },
    domCounts: {
      players: roots.filter((e) => e.classList.contains("dom-player")).length,
      enemies: roots.filter((e) => e.classList.contains("dom-enemy")).length,
      spriteLayers: document.querySelectorAll("#stage .dom-sprite-layer").length,
    },
  };

  function rectOf(e) {
    const r = e.getBoundingClientRect();
    return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) };
  }

  function spriteName(e) {
    const image = getComputedStyle(e).backgroundImage.match(/\/([^/]+\.png)/)?.[1];
    return image ?? "";
  }
}

function trackDiagnostics(target) {
  target.on("console", (msg) => consoleMessages.push({ type: msg.type(), text: msg.text() }));
  target.on("pageerror", (err) => pageErrors.push(err.message));
}
