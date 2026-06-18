import { expect, test } from "@playwright/test";
import { heroClasses } from "../src/data/classes";
import { createInitialState } from "../src/render/state";
import { serialize } from "../src/sim/save/core";
import { tradeDemandEventTicks } from "../src/sim/market";
import type { Item } from "../src/sim/types";

type Snapshot = {
  tick: number;
  player: { level: number; exp: number; gold: number };
};

const dockPanels = [
  "party",
  "inventory",
  "skills",
  "runes",
  "cube",
  "achievements",
  "market",
  "pets",
  "portal",
  "mailbox",
  "stash",
  "stats",
  "settings",
] as const;

test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.title.includes("new players start")) return;
  await page.addInitScript((raw) => {
    if (!localStorage.getItem("save")) localStorage.setItem("save", raw);
  }, serialize(createInitialState()));
});

test("new players start from class select with no party pets or rewards", async ({ page, baseURL }) => {
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await expect(page.locator("#starter-select")).toBeVisible();
  await expect(page.locator("#panel-dock")).toBeHidden();
  await expect(page.locator(".goal-feed-item")).toHaveCount(0);
  expect(await starterSnapshot(page)).toMatchObject({ heroes: 0, enemies: 0, pets: 0, rewards: 0 });
  await page.locator('button[data-action="starter"][data-class="warrior"]').click();

  const snap = await page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}"));
  expect(snap.heroes).toHaveLength(1);
  expect(snap.heroes[0].cls).toBe("warrior");
  expect(snap.heroes[0].equipment).toBeUndefined();
  expect(snap.pets.unlocked).toEqual([]);
  await expect(page.locator(".goal-feed-item")).toHaveCount(3);
});

test("new players start with visible HP on choices and combat", async ({ page, baseURL }) => {
  await page.addInitScript(seedConsent);
  await page.goto(freshUrl(baseURL));
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await expect(page.locator("#starter-select")).toBeVisible();
  await expect(page.locator('button[data-class="warrior"]')).toContainText("HP");
  await page.locator('button[data-action="starter"][data-class="warrior"]').click();

  await expect(page.locator(".dom-player .dom-hp")).toBeVisible();
  await expect(page.locator("#hud")).toContainText("HP");
  await page.locator('#panel-dock button[data-panel="party"]').click();
  await expect(page.locator('[data-role="hero-hp"]').first()).toContainText("HP");
});

test("new players start and panels fit the deployed interactive height", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1200, height: 640 });
  await page.addInitScript(seedConsent);
  await page.goto(freshUrl(baseURL));
  await page.waitForFunction(() => Boolean(window.render_game_to_text));

  expect(await deployedInteractiveFit(page, "#starter-select")).toBe(true);
  await page.locator('button[data-action="starter"][data-class="warrior"]').click();
  await page.locator('#panel-dock button[data-panel="party"]').click();

  expect(await deployedInteractiveFit(page, "#party-panels")).toBe(true);
});

test("canvas advances and save restores", async ({ page, baseURL }) => {
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  const first = await snapshot(page);
  await page.evaluate(() => window.advanceTime?.(6000));
  const advanced = await snapshot(page);
  expect(advanced.tick).toBeGreaterThan(first.tick);
  expect(await visibleDomSprites(page)).toBeGreaterThan(0);
  await page.evaluate(() => window.saveOverlayState?.());
  const saved = await savedSnapshot(page);
  expect(saved.tick).toBeGreaterThanOrEqual(advanced.tick);
  expect(saved.player.gold).toBeGreaterThanOrEqual(advanced.player.gold);
  await page.reload();
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  const restored = await snapshot(page);
  expect(restored.tick).toBeGreaterThanOrEqual(saved.tick);
  expect(restored.player.gold).toBeGreaterThanOrEqual(saved.player.gold);
  expect(restored.player.level).toBeGreaterThanOrEqual(saved.player.level);
});

test("real-time loop advances without manual stepping", async ({ page, baseURL }) => {
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  const first = await snapshot(page);
  await page.waitForTimeout(700);
  const later = await snapshot(page);

  expect(later.tick).toBeGreaterThan(first.tick);
  expect(later.tick - first.tick).toBeLessThanOrEqual(30);
});

test("panels stay above the bottom play band", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1279, height: 1324 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "b" })));
  const layout = await bottomPlayLayout(page);

  expect(layout.stage.bottom).toBe(layout.viewport.h);
  expect(layout.actorBottomGap).toBeLessThanOrEqual(24);
  expect(layout.panel.bottom).toBeLessThanOrEqual(layout.stage.top - 8);
  expect(layout.dock.bottom).toBeLessThanOrEqual(layout.stage.top - 6);
  expect(layout.goal.bottom).toBeLessThanOrEqual(layout.stage.top - 6);
});

test("mobile panel grids do not hide scrollable content", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 420, height: 720 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="skills"]').click();
  let clipped = await clippedPanelGrids(page);
  await page.locator('#panel-dock button[data-panel="achievements"]').click();
  clipped = [...clipped, ...(await clippedPanelGrids(page))];

  expect(clipped).toEqual([]);
});

test("live panel scrolling survives frame updates", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 420, height: 720 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="party"]').click();
  await page.evaluate(() => document.querySelector<HTMLElement>(".panel-card")?.scrollTo(0, 300));
  await page.waitForTimeout(350);

  expect(await panelScrollTop(page)).toBeGreaterThan(200);
});

test("switching panels starts the new panel at the top", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 620 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="party"]').click();
  await page.evaluate(() => document.querySelector<HTMLElement>(".panel-card")?.scrollTo(0, 420));
  await expect.poll(() => panelScrollTop(page)).toBeGreaterThan(200);
  await page.locator('#panel-dock button[data-panel="settings"]').click();

  expect(await panelScrollTop(page)).toBe(0);
  await expect(page.locator(".panel-head")).toContainText("설정");
});

test("returning to a panel restores its own scroll position", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 620 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="party"]').click();
  await page.evaluate(() => document.querySelector<HTMLElement>(".panel-card")?.scrollTo(0, 420));
  await expect.poll(() => panelScrollTop(page)).toBeGreaterThan(200);
  await page.locator('#panel-dock button[data-panel="settings"]').click();
  await page.locator('#panel-dock button[data-panel="party"]').click();

  expect(await panelScrollTop(page)).toBeGreaterThan(200);
});

test("mouse wheel scrolls compact panel content", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 620 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="party"]').click();
  await page.locator(".panel-card").hover();
  await page.mouse.wheel(0, 520);
  await page.waitForTimeout(120);

  expect(await panelScrollTop(page)).toBeGreaterThan(120);
});

test("all mobile dock panels open without console errors", async ({ page, baseURL }) => {
  const diagnostics = collectDiagnostics(page);
  await page.setViewportSize({ width: 420, height: 720 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));

  for (const panel of dockPanels) {
    await page.locator(`#panel-dock button[data-panel="${panel}"]`).click();
    await page.waitForSelector("#party-panels:not([hidden]) .panel-card");
    expect(await currentPanelHealth(page)).toMatchObject({ visible: true, hasContent: true });
  }

  expect(diagnostics.errors).toEqual([]);
});

test("mobile recruit buttons stay reachable and clickable", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 420, height: 720 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await seedRecruitGold(page);
  await page.locator('#panel-dock button[data-panel="party"]').click();
  const button = page.locator('button[data-action="recruit"][data-class="priest"]');
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeVisible();
  await button.click();

  expect(await unlockedClasses(page)).toContain("priest");
});

test("party hire and formation buttons accept visible point clicks", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await seedRecruitGold(page);
  await page.locator('#panel-dock button[data-panel="party"]').click();
  const recruit = 'button[data-action="recruit"][data-class="priest"]';
  await expect(page.locator(recruit)).toContainText("고용");
  expect(await buttonHitArea(page, recruit)).toMatchObject({ minHeight: true, touchReady: true });
  await clickVisibleCenter(page, 'button[data-action="recruit"][data-class="priest"]');
  const formation = 'button[data-action="formation"][data-class="priest"][data-slot="0"]';
  await expect(page.locator(formation)).toContainText("S1");
  expect(await buttonHitArea(page, formation)).toMatchObject({ minHeight: true, touchReady: true });
  await clickVisibleCenter(page, formation);

  const roster = await rosterState(page);
  expect(roster.unlocked).toContain("priest");
  expect(roster.formation[0]).toBe("priest");
  await expect(page.locator("[data-panel-notice]")).toContainText("사제: S1 편성");
});

test("party action buttons show visible click feedback", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await seedLockedRecruitGate(page);
  await page.locator('#panel-dock button[data-panel="party"]').click();
  await clickVisibleCenter(page, 'button[data-action="recruit"][data-class="priest"]');
  await expect(page.locator("[data-panel-notice]")).toContainText("사제: 골드 부족");

  await seedRecruitGold(page);
  await page.locator('#panel-dock button[data-panel="party"]').click();
  await clickVisibleCenter(page, 'button[data-action="recruit"][data-class="priest"]');
  await expect(page.locator("[data-panel-notice]")).toContainText("사제: 고용");
});

test("fully hired roster keeps action labels explicit", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.addInitScript((raw) => localStorage.setItem("save", raw), fullRosterSave());
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="party"]').click();
  const knightCard = page.locator(".roster-class").filter({ has: page.locator('button[data-action="formation"][data-class="knight"]') });

  await expect(knightCard).toContainText("고용 완료");
  await expect(page.locator('button[data-action="formation"][data-class="knight"][data-slot="0"]')).toContainText("편성 S1");
  await expect(page.locator('button[data-action="formation"][data-class="warrior"][data-slot="0"]')).toContainText("현재 S1");
});

test("party equipment rows show rarity score and key stats", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.addInitScript((raw) => localStorage.setItem("save", raw), partyGearSave());
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="party"]').click();
  const row = page.locator(".equip-row").filter({ hasText: "Sky Crown Blade" }).first();

  await expect(row.locator(".equip-meta")).toContainText("Cosmic · 점수");
  await expect(row.locator(".equip-stats")).toContainText("공격");
  await expect(row.locator(".item-origin")).toContainText("출처");
});

test("party surface keeps HP and labels inside cards", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="party"]').click();
  const health = await partySurfaceHealth(page);

  expect(health.heroHp).toContain("HP");
  expect(health.innerOverflow).toEqual([]);
  expect(health.rosterColumns).toBeLessThanOrEqual(4);
});

test("gear origin appears on party stash market and mailbox surfaces", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.addInitScript((raw) => localStorage.setItem("save", raw), provenanceSurfaceSave());
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));

  const surfaces = [["party", ".equip-row", "Origin Party"], ["stash", ".item-card", "Origin Stash"], ["market", ".item-card", "Origin Market"], ["mailbox", ".mailbox-card", "Origin Mail"]] as const;
  for (const [panel, selector, text] of surfaces) {
    await page.locator(`#panel-dock button[data-panel="${panel}"]`).click();
    await expect(page.locator(selector).filter({ hasText: text }).locator(".item-origin")).toContainText("달빛 지하묘지");
  }
});

test("inventory gear cards expose working equipped item actions", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.addInitScript((raw) => localStorage.setItem("save", raw), partyGearSave());
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="inventory"]').click();
  const card = page.locator(".item-card").filter({ hasText: "Sky Crown Blade" });

  await expect(card.locator(".item-actions")).toContainText("보관");
  await expect(card.locator(".item-actions")).toContainText("선적");
  await expect(card.locator(".item-actions")).toContainText("판매");
  await expect(card.locator(".item-actions")).toContainText("분해");
  await card.locator('button[data-action="inventory-stash"]').click();

  expect(await equippedWeaponId(page, 0)).toBeUndefined();
  expect(await stashItemIds(page)).toContain("party-gear-cosmic");
});

test("inventory sell ship and salvage buttons mutate equipped gear", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);

  await openInventoryGear(page, baseURL);
  await page.locator('button[data-action="market-sell"]').click();
  expect(await equippedWeaponId(page, 0)).toBeUndefined();
  expect((await economyStats(page)).gold).toBeGreaterThan(0);

  await openInventoryGear(page, baseURL);
  await page.locator('button[data-action="market-ship-list"]').click();
  expect(await equippedWeaponId(page, 0)).toBeUndefined();
  expect((await economyStats(page)).shipListings).toBe(1);

  await openInventoryGear(page, baseURL);
  await page.locator('button[data-action="cube-salvage"]').click();
  expect(await equippedWeaponId(page, 0)).toBeUndefined();
  expect((await economyStats(page)).dust).toBeGreaterThan(0);
});

test("skills panel exposes loadout slots and priority changes", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 420, height: 720 });
  await page.addInitScript(seedConsent);
  await page.addInitScript((raw) => localStorage.setItem("save", raw), skillLoadoutSave(0));
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await clickVisibleCenter(page, '#panel-dock button[data-panel="skills"]');
  const mage = page.locator(".skill-card").filter({ hasText: "마법사" });

  await expect(mage.locator(".skill-loadout")).toContainText("활성 1/3");
  await expect(mage.locator(".skill-loadout")).toContainText("S1 화염폭발");
  await expect(mage.locator(".skill-loadout")).toContainText("잠금 빙결");
  await expect(mage.locator('button[data-skill="mage_fire_blast"]')).toBeDisabled();
  await expect(mage.locator('button[data-skill="mage_freeze"]')).toBeEnabled();
  await clickVisibleCenter(page, 'button[data-skill="mage_freeze"]');

  await expect(mage.locator(".skill-loadout")).toContainText("S1 빙결");
  await expect(mage.locator(".skill-loadout")).toContainText("잠금 화염폭발");
  await expect(mage.locator('button[data-skill="mage_freeze"]')).toBeDisabled();
  expect(await skillPriority(page, "mage")).toEqual(["mage_freeze", "mage_fire_blast", "mage_meteor"]);
});

test("skill manual rune shows all active loadout slots unlocked", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.addInitScript((raw) => localStorage.setItem("save", raw), skillLoadoutSave(2));
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="skills"]').click();
  const mage = page.locator(".skill-card").filter({ hasText: "마법사" });

  await expect(mage.locator(".skill-loadout")).toContainText("활성 3/3");
  await expect(mage.locator(".skill-loadout")).toContainText("S1 화염폭발");
  await expect(mage.locator(".skill-loadout")).toContainText("S2 빙결");
  await expect(mage.locator(".skill-loadout")).toContainText("S3 메테오");
});

test("mobile stash scroll keeps item action buttons clickable", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 420, height: 720 });
  await page.addInitScript(seedConsent);
  await seedMobileStash(page);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text?.() ?? "{}").stash?.items?.length === 12);
  await page.locator('#panel-dock button[data-panel="stash"]').click();
  await expect(page.locator(".stash-action").first()).toContainText("추천 행동");
  await expect(page.locator(".stash-compare").first()).toContainText("비교");
  const before = await stashStats(page);
  const button = page.locator('button[data-action="stash-sell"]').last();
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeVisible();
  await button.click();
  const after = await stashStats(page);

  expect(before.items).toBeGreaterThan(8);
  expect(after.items).toBe(before.items - 1);
  expect(after.gold).toBeGreaterThan(before.gold);
});

test("mobile market demand history stays visible and refreshable", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 420, height: 720 });
  await page.addInitScript(seedConsent);
  await seedMarketDemandHistory(page);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="market"]').click();
  await expect(page.locator(".market-demand-history")).toContainText("최근 수요");
  await expect(page.locator(".market-demand-history")).toContainText("현재 장신구");
  await page.locator('button[data-action="market-refresh"]').click();

  expect(await marketListingCount(page)).toBe(4);
});

test("portal cards expose boss loot farming targets", async ({ page, baseURL }) => {
  await page.addInitScript((raw) => localStorage.setItem("save", raw), portalFarmingSave());
  await page.setViewportSize({ width: 420, height: 720 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="portal"]').click();
  const info = await portalFarmingInfo(page);

  expect(info.active).toBe(1);
  expect(info.cards).toBeGreaterThan(1);
  expect(info.loot.some(Boolean)).toBe(true);
  expect(info.farmTargets.every(Boolean)).toBe(true);
  expect(info.text).toContain("파밍 목표");
  expect(info.text).toContain("보스 보정");
  expect(info.text).toContain("드랍");
  expect(info.text).toContain("추천");
});

test("compact settings audio controls stay inside the panel", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 360, height: 620 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="settings"]').click();
  await page.locator(".panel-card").hover();
  await page.mouse.wheel(0, 420);
  const layout = await settingsPanelHealth(page);

  expect(layout.audioControls).toBe(3);
  expect(layout.clipped).toEqual([]);
  if (layout.scrollable) expect(layout.scrollTop).toBeGreaterThan(0);
});

test("combat dock accepts held mouse clicks during frame updates", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 720, height: 540 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await heldClick(page, await visibleBox(page, 'button[data-action="toggle-pause"]'));

  expect(await pausedState(page)).toBe(true);
  await heldClick(page, await visibleBox(page, 'button[data-action="toggle-pause"]'));
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text?.() ?? "{}").enemies?.length > 0);
  const before = await manualStrikes(page);
  await heldClick(page, await visibleBox(page, 'button[data-action="manual-strike"]'));

  expect(await manualStrikes(page)).toBeGreaterThan(before);
});

test("settings mute and reset buttons update audio state", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 720, height: 540 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="settings"]').click();
  await page.locator('input[data-audio="master"]').evaluate(setRangeValue, "21");
  await page.locator('select[data-audio-track="soundtrack"]').selectOption("boss");
  await page.locator('button[data-action="audio-muted"]').click();
  expect((await audioState(page)).muted).toBe(true);
  await page.locator('button[data-action="audio-reset"]').click();

  expect(await audioState(page)).toEqual({ master: 0.65, bgm: 0.28, sfx: 0.72, muted: false, soundtrack: "taskbar" });
});

test("settings new game clears save and returns to class select", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 720, height: 540 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="settings"]').click();
  page.once("dialog", async (dialog) => {
    expect(dialog.type()).toBe("confirm");
    await dialog.accept();
  });
  await page.locator('button[data-action="save-reset"]').click();
  await page.waitForFunction(() => Boolean(window.render_game_to_text));

  await expect(page.locator("#starter-select")).toBeVisible();
  await expect(page.locator("#panel-dock")).toBeHidden();
  expect(await starterSnapshot(page)).toMatchObject({ heroes: 0, enemies: 0, pets: 0, rewards: 0 });
  expect(await page.evaluate(() => localStorage.getItem("save"))).toBeNull();
});

test("live roster buttons accept normal held mouse clicks", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await seedRecruitGold(page);
  await page.locator('#panel-dock button[data-panel="party"]').click();
  const button = page.locator('button[data-action="recruit"][data-class="priest"]');
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  await heldClick(page, box!);

  expect(await unlockedClasses(page)).toContain("priest");
});

test("locked roster recruit buttons explain why they cannot be clicked", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await seedLockedRecruitGate(page);
  await page.locator('#panel-dock button[data-panel="party"]').click();
  const button = page.locator('button[data-action="recruit"][data-class="priest"]');
  await expect(button).toBeEnabled();
  await expect(button).toHaveAttribute("data-ready", "false");
  await expect(button).toContainText("골드 부족");
  await button.click();

  await expect(page.locator("[data-panel-status]")).toContainText("사제: 골드 부족");
  expect(await recruitButtonStyle(page, "priest")).toEqual({ cursor: "help", ready: false });
});

test("narrow dock keeps every panel button onscreen", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  const layout = await dockButtonBounds(page);

  expect(layout.dock.left).toBeGreaterThanOrEqual(0);
  expect(layout.dock.right).toBeLessThanOrEqual(layout.viewport.width);
  expect(layout.offscreen).toEqual([]);
});

test("dock labels make party and market actions distinct", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 720, height: 540 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  const labels = await dockButtonLabels(page);

  expect(labels.party).toEqual({ text: "파티", title: "파티" });
  expect(labels.market).toEqual({ text: "거래", title: "거래소" });
});

test("compact overlay layers do not cover each other", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  expect(await overlapArea(page, "#goal-feed", "#panel-dock")).toBe(0);

  await page.setViewportSize({ width: 720, height: 540 });
  await page.locator('#panel-dock button[data-panel="market"]').click();
  await page.waitForSelector("#party-panels:not([hidden]) .panel-card");
  expect(await overlapArea(page, "#party-panels", "#panel-dock")).toBe(0);
  expect(await overlapArea(page, "#party-panels", "#goal-feed")).toBe(0);
});

test("desktop goal chips clear dock and opened panels", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1420, height: 1000 });
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  expect(await overlapArea(page, "#goal-feed", "#panel-dock")).toBe(0);

  await page.locator('#panel-dock button[data-panel="party"]').click();
  await page.waitForSelector("#party-panels:not([hidden]) .panel-card");
  expect(await overlapArea(page, "#goal-feed", "#panel-dock")).toBe(0);
  expect(await overlapArea(page, "#goal-feed", "#party-panels")).toBe(0);
});

async function snapshot(page: import("@playwright/test").Page): Promise<Snapshot> {
  const text = await page.evaluate(() => window.render_game_to_text?.() ?? "{}");
  return JSON.parse(text) as Snapshot;
}

async function starterSnapshot(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    return {
      heroes: snap.heroes?.length ?? 0,
      enemies: snap.enemies?.length ?? 0,
      pets: snap.pets?.unlocked?.length ?? 0,
      rewards: snap.rewards?.opened ?? 0,
    };
  });
}

async function savedSnapshot(page: import("@playwright/test").Page): Promise<Snapshot> {
  return page.evaluate(() => JSON.parse(localStorage.getItem("save") ?? "{}").state);
}

async function seedRecruitGold(page: import("@playwright/test").Page): Promise<void> {
  await patchRecruitSave(page, { gold: 1_000, progress: { difficulty: 1, act: 1, stage: 3 } });
  await page.reload();
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text?.() ?? "{}").player?.gold >= 450);
}

async function seedLockedRecruitGate(page: import("@playwright/test").Page): Promise<void> {
  await patchRecruitSave(page, { gold: 0, progress: { difficulty: 1, act: 1, stage: 3 }, roster: { unlocked: ["warrior", "archer", "mage"], formation: ["warrior", "archer", "mage"] } });
  await page.reload();
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
}

async function patchRecruitSave(page: import("@playwright/test").Page, patch: Record<string, unknown>): Promise<void> {
  await page.addInitScript((data) => {
    const save = JSON.parse(localStorage.getItem("save") ?? "{}");
    if (!save.state) return;
    save.state.player.gold = data.gold;
    save.state.progress = { ...save.state.progress, ...(data.progress as object) };
    if (data.roster) save.state.roster = { ...(data.roster as object), started: true };
    localStorage.setItem("save", JSON.stringify(save));
  }, patch);
}

function fullRosterSave(): string {
  const state = createInitialState();
  const formation = heroClasses.slice(0, 5);
  state.runes = { ...state.runes, ranks: { ...state.runes.ranks, "party-charter": 2 } };
  state.roster = { unlocked: [...heroClasses], formation };
  return serialize(state);
}

async function seedMobileStash(page: import("@playwright/test").Page): Promise<void> {
  await page.addInitScript((raw) => localStorage.setItem("save", raw), mobileStashSave());
}

async function seedMarketDemandHistory(page: import("@playwright/test").Page): Promise<void> {
  await page.addInitScript((raw) => localStorage.setItem("save", raw), marketDemandSave());
}

function marketDemandSave(): string {
  const state = createInitialState();
  state.tick = tradeDemandEventTicks * 2 + 10;
  state.player.gold = 10_000;
  return serialize(state);
}

function portalFarmingSave(): string {
  const state = createInitialState();
  state.portal = { ...state.portal, unlocked: ["1-1-1", "1-1-2", "2-2-10"] };
  return serialize(state);
}

function mobileStashSave(): string {
  const state = createInitialState();
  state.player.gold = 0;
  state.stash = {
    ...state.stash,
    capacity: 12,
    items: Array.from({ length: 12 }, (_, index) => mobileStashItem(index)),
    stored: 12,
    filter: "all",
    sort: "new",
    autoSalvage: false,
    autoShip: false,
  };
  return serialize(state);
}

function mobileStashItem(index: number): Item {
  return {
    id: `mobile-stash-${index}`,
    name: `Mobile Stash Sword ${index}`,
    slot: "weapon",
    type: "sword",
    rarity: "Rare",
    level: 8 + index,
    power: 80 + index,
    stats: { power: 80 + index, critChance: 0.05 },
    affixes: [],
  };
}

function partyGearSave(): string {
  const state = createInitialState();
  const item = originItem("party-gear-cosmic", "Sky Crown Blade");
  state.heroes[0].equipment = { ...state.heroes[0].equipment, weapon: item };
  state.player.equipment = state.heroes[0].equipment;
  return serialize(state);
}

function provenanceSurfaceSave(): string {
  const state = createInitialState();
  state.heroes[0].equipment = { ...state.heroes[0].equipment, weapon: originItem("origin-party", "Origin Party") };
  state.stash = { ...state.stash, items: [originItem("origin-stash", "Origin Stash")], stored: 1 };
  state.market.listings = [{ id: "origin-market", item: originItem("origin-market", "Origin Market"), price: 100, seller: "guild" }];
  state.mailbox.messages = [{ id: "origin-mail", title: "출처 테스트", item: originItem("origin-mail", "Origin Mail") }];
  state.player.equipment = state.heroes[0].equipment;
  return serialize(state);
}

function originItem(id: string, name: string): Item {
  return {
    id,
    name,
    slot: "weapon",
    type: "sword",
    rarity: "Cosmic",
    level: 42,
    power: 180,
    stats: { power: 180, critChance: 0.12 },
    affixes: [],
    provenance: { source: "chest", chestKind: "boss", route: "T1 A1-2", region: "달빛 지하묘지", bossLootLabel: "결투 무기" },
  };
}

function skillLoadoutSave(manualRank: number): string {
  const state = createInitialState();
  state.heroes[0] = { ...state.heroes[0], cls: "mage", skills: [] };
  state.runes = { ...state.runes, ranks: { ...state.runes.ranks, "skill-manual": manualRank } };
  return serialize(state);
}

async function skillPriority(page: import("@playwright/test").Page, cls: string): Promise<string[]> {
  return page.evaluate((cls) => JSON.parse(window.render_game_to_text?.() ?? "{}").skillTactics?.priority?.[cls] ?? [], cls);
}

async function recruitButtonStyle(page: import("@playwright/test").Page, cls: string) {
  return page.evaluate((cls) => {
    const button = document.querySelector<HTMLButtonElement>(`button[data-action="recruit"][data-class="${cls}"]`);
    if (!button) return null;
    const style = getComputedStyle(button);
    return { cursor: style.cursor, ready: button.dataset.ready === "true" };
  }, cls);
}

function collectDiagnostics(page: import("@playwright/test").Page): { errors: string[] } {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return { errors };
}

function seedConsent(): void {
  localStorage.setItem("tbh.consent.v2", JSON.stringify({ version: 2, acceptedAt: "2026-06-16T00:00:00.000Z", localOnly: true }));
}

function freshUrl(baseURL: string | undefined): string {
  return `${baseURL?.replace(/\/$/, "") ?? ""}/?fresh=1`;
}

async function visibleDomSprites(page: import("@playwright/test").Page): Promise<number> {
  return page.evaluate(() => {
    const nodes = [...document.querySelectorAll<HTMLElement>(".dom-player, .dom-enemy, .dom-world")];
    return nodes.filter((node) => node.getBoundingClientRect().width > 0 && getComputedStyle(node).backgroundImage !== "none").length;
  });
}

async function clippedPanelGrids(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate(() => {
    const grids = [...document.querySelectorAll<HTMLElement>(".item-grid,.stash-grid,.skill-grid,.achievement-grid")];
    return grids.filter((node) => getComputedStyle(node).overflowY === "hidden" && node.scrollHeight > node.clientHeight + 2).map((node) => node.className);
  });
}

async function deployedInteractiveFit(page: import("@playwright/test").Page, selector: string): Promise<boolean> {
  return page.evaluate((selector) => {
    const node = document.querySelector<HTMLElement>(selector);
    const rect = node?.getBoundingClientRect();
    if (!node || node.hidden || !rect) return false;
    return rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth;
  }, selector);
}

async function panelScrollTop(page: import("@playwright/test").Page): Promise<number> {
  return page.evaluate(() => document.querySelector<HTMLElement>(".panel-card")?.scrollTop ?? 0);
}

async function currentPanelHealth(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const root = document.querySelector<HTMLElement>("#party-panels");
    const card = root?.querySelector<HTMLElement>(".panel-card");
    const rect = card?.getBoundingClientRect();
    return {
      visible: Boolean(root && !root.hidden && rect && rect.width > 0 && rect.height > 0),
      hasContent: Boolean(card && (card.textContent ?? "").trim().length > 0),
    };
  });
}

async function stashStats(page: import("@playwright/test").Page): Promise<{ items: number; gold: number }> {
  return page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    return { items: snap.stash?.items?.length ?? 0, gold: snap.player?.gold ?? 0 };
  });
}

async function marketListingCount(page: import("@playwright/test").Page): Promise<number> {
  return page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").market?.listings?.length ?? 0);
}

async function portalFarmingInfo(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const cards = [...document.querySelectorAll<HTMLElement>(".portal-card")];
    return {
      active: document.querySelectorAll(".portal-card.active").length,
      cards: cards.length,
      loot: cards.map((card) => card.dataset.bossLoot ?? ""),
      farmTargets: cards.map((card) => card.dataset.farmTarget ?? ""),
      text: document.querySelector("#party-panels")?.textContent ?? "",
    };
  });
}

async function equippedWeaponId(page: import("@playwright/test").Page, index: number): Promise<string | undefined> {
  return page.evaluate((index) => JSON.parse(window.render_game_to_text?.() ?? "{}").heroes?.[index]?.equipment?.weapon?.id, index);
}

async function economyStats(page: import("@playwright/test").Page): Promise<{ dust: number; gold: number; shipListings: number }> {
  return page.evaluate(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    return { dust: snap.cube?.dust ?? 0, gold: snap.player?.gold ?? 0, shipListings: snap.market?.shipListings?.length ?? 0 };
  });
}

async function stashItemIds(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").stash?.items?.map((item: Item) => item.id) ?? []);
}

async function openInventoryGear(page: import("@playwright/test").Page, baseURL: string | undefined): Promise<void> {
  await page.addInitScript((raw) => localStorage.setItem("save", raw), partyGearSave());
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await page.locator('#panel-dock button[data-panel="inventory"]').click();
  await expect(page.locator(".item-card").filter({ hasText: "Sky Crown Blade" })).toBeVisible();
}

async function rosterState(page: import("@playwright/test").Page): Promise<{ unlocked: string[]; formation: string[] }> {
  return page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").roster ?? { unlocked: [], formation: [] });
}

async function clickVisibleCenter(page: import("@playwright/test").Page, selector: string): Promise<void> {
  const target = page.locator(selector);
  const point = await target.evaluate((node: Element) => {
    const rect = node.getBoundingClientRect();
    const x = Math.round(rect.left + rect.width / 2);
    const y = Math.round(rect.top + rect.height / 2);
    const top = document.elementFromPoint(x, y);
    return { x, y, visible: rect.width > 0 && rect.height > 0, clear: top === node || node.contains(top), inView: x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight };
  });
  expect(point).toMatchObject({ visible: true, clear: true, inView: true });
  await page.mouse.click(point.x, point.y);
}

async function buttonHitArea(page: import("@playwright/test").Page, selector: string) {
  return page.locator(selector).evaluate((node: Element) => {
    const rect = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return {
      minHeight: rect.height >= 28,
      minWidth: rect.width >= 56,
      touchReady: style.touchAction === "manipulation",
    };
  });
}

async function settingsPanelHealth(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const panel = document.querySelector<HTMLElement>(".panel-card");
    const bounds = panel?.getBoundingClientRect();
    const nodes = [...document.querySelectorAll<HTMLElement>(".soundtrack-control,.audio-control,.settings-actions")];
    const clipped = nodes.filter((node) => {
      const rect = node.getBoundingClientRect();
      return !bounds || rect.left < bounds.left - 1 || rect.right > bounds.right + 1;
    }).map((node) => node.className);
    return {
      audioControls: document.querySelectorAll(".audio-control").length,
      clipped,
      scrollable: Boolean(panel && panel.scrollHeight > panel.clientHeight + 2),
      scrollTop: panel?.scrollTop ?? 0,
    };
  });
}

async function partySurfaceHealth(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const nodes = [...document.querySelectorAll<HTMLElement>("#party-panels .panel-head,#party-panels .hero-card,#party-panels .hero-hp,#party-panels .roster-class,#party-panels .equip-row,#party-panels button")];
    const innerOverflow = nodes.filter((node) => node.scrollWidth > node.clientWidth + 2).map((node) => (node.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 50));
    const grid = document.querySelector<HTMLElement>("#party-panels .roster-grid");
    const columns = grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length : 0;
    return {
      heroHp: document.querySelector("[data-role='hero-hp']")?.textContent ?? "",
      innerOverflow,
      rosterColumns: columns,
    };
  });
}

async function audioState(page: import("@playwright/test").Page) {
  const text = await page.evaluate(() => window.render_game_to_text?.() ?? "{}");
  return JSON.parse(text).audio;
}

async function pausedState(page: import("@playwright/test").Page): Promise<boolean> {
  const text = await page.evaluate(() => window.render_game_to_text?.() ?? "{}");
  return Boolean(JSON.parse(text).paused);
}

async function manualStrikes(page: import("@playwright/test").Page): Promise<number> {
  const text = await page.evaluate(() => window.render_game_to_text?.() ?? "{}");
  return Number(JSON.parse(text).manual?.strikes ?? 0);
}

function setRangeValue(node: SVGElement | HTMLElement, value: string): void {
  if (!(node instanceof HTMLInputElement)) return;
  node.value = value;
  node.dispatchEvent(new Event("input", { bubbles: true }));
}

async function heldClick(page: import("@playwright/test").Page, box: { x: number; y: number; width: number; height: number }): Promise<void> {
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(350);
  await page.mouse.up();
  await page.waitForTimeout(120);
}

async function visibleBox(page: import("@playwright/test").Page, selector: string) {
  await page.waitForFunction((sel) => {
    const node = document.querySelector<HTMLElement>(sel);
    if (!node) return false;
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }, selector);
  const box = await page.locator(selector).evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
  });
  expect(box.width).toBeGreaterThan(0);
  expect(box.height).toBeGreaterThan(0);
  return box;
}

async function unlockedClasses(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate(() => JSON.parse(window.render_game_to_text?.() ?? "{}").roster?.unlocked ?? []);
}

async function dockButtonBounds(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const viewport = { width: innerWidth, height: innerHeight };
    const box = (node: Element) => {
      const rect = node.getBoundingClientRect();
      return { left: Math.round(rect.left), right: Math.round(rect.right) };
    };
    const dock = box(document.querySelector("#panel-dock")!);
    const buttons = [...document.querySelectorAll("#panel-dock button[data-panel]")];
    const offscreen = buttons.filter((node) => box(node).left < 0 || box(node).right > innerWidth).map((node) => node.getAttribute("data-panel"));
    return { viewport, dock, offscreen };
  });
}

async function dockButtonLabels(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const read = (panel: string) => {
      const node = document.querySelector<HTMLButtonElement>(`#panel-dock button[data-panel="${panel}"]`);
      return { text: node?.textContent?.trim(), title: node?.title };
    };
    return { party: read("party"), market: read("market") };
  });
}

async function overlapArea(page: import("@playwright/test").Page, first: string, second: string): Promise<number> {
  return page.evaluate(([first, second]) => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
    const a = rect(first);
    const b = rect(second);
    if (!a || !b || a.width === 0 || b.width === 0) return 0;
    const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return Math.round(width * height);
  }, [first, second]);
}

async function bottomPlayLayout(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const rect = (selector: string) => {
      const node = document.querySelector<HTMLElement>(selector);
      const r = node?.getBoundingClientRect();
      return { top: Math.round(r?.top ?? 0), bottom: Math.round(r?.bottom ?? 0) };
    };
    const actors = [...document.querySelectorAll<HTMLElement>("#stage > .dom-player,#stage > .dom-enemy,#stage > .dom-pet")];
    const stage = rect("#stage");
    const bottomMost = Math.max(...actors.map((node) => Math.round(node.getBoundingClientRect().bottom)));
    return {
      viewport: { h: innerHeight },
      stage,
      panel: rect("#party-panels"),
      dock: rect("#panel-dock"),
      goal: rect("#goal-feed"),
      actorBottomGap: stage.bottom - bottomMost,
    };
  });
}
