import { describe, expect, test } from "vitest";
import { balanceResetBackupKey, deserialize, loadFromStore, serialize } from "../src/sim/save/core";
import { claimMailboxMessage } from "../src/sim/mailbox";
import { collectShipSales, marketQuote, tradeShipTicks } from "../src/sim/market";
import { acknowledgeIntegrityNotice } from "../src/sim/integrity";
import type { Item } from "../src/sim/types";
import { step } from "../src/sim/tick";
import { baseState, memoryStore } from "./support";

describe("save core", () => {
  test("serialize and deserialize preserve deterministic rng calls", () => {
    const state = baseState(8);
    state.rng();
    const loaded = deserialize(serialize(state));

    expect(loaded.rng.calls).toBe(1);
    expect(loaded.player.id).toBe("player");
    expect(loaded.heroes).toHaveLength(3);
  });

  test("deserialize migrates legacy player into heroes", () => {
    const state = baseState(3);
    const legacy = legacySave(state);
    const loaded = deserialize(JSON.stringify({ version: 1, state: legacy }));

    expect(loaded.heroes[0].id).toBe(state.player.id);
    expect(loaded.heroes.length).toBeGreaterThanOrEqual(3);
    expect(loaded.player.id).toBe(loaded.heroes[0].id);
  });

  test("loadFromStore preserves broken save backup", () => {
    const fallback = baseState(1);
    const store = memoryStore({ save: "{bad-json" });
    const loaded = loadFromStore(store, fallback);

    expect(loaded).toBe(fallback);
    expect(store.getItem("save.broken-backup")).toBe("{bad-json");
  });

  test("loadFromStore keeps normal previous balance saves", () => {
    const fallback = baseState(1);
    const raw = previousVersionSave(baseState(2));
    const loaded = loadFromStore(memoryStore({ save: raw }), fallback);

    expect(loaded).not.toBe(fallback);
    expect(loaded.player.id).toBe("player");
  });

  test("loadFromStore backs up runaway previous balance saves", () => {
    const fallback = baseState(1);
    const runaway = baseState(2);
    runaway.player = { ...runaway.player, level: 419, gold: 288714889, hp: 816779, maxHp: 816779 };
    runaway.heroes = [{ ...runaway.heroes[0], level: 419, hp: 816779, maxHp: 816779 }, ...runaway.heroes.slice(1)];
    const raw = previousVersionSave(runaway);
    const store = memoryStore({ save: raw });
    const loaded = loadFromStore(store, fallback);

    expect(loaded).toBe(fallback);
    expect(store.getItem(balanceResetBackupKey)).toBe(raw);
  });

  test("serialize and deserialize preserve equipment", () => {
    const state = baseState(4);
    const heroes = state.heroes.map((hero, i) => (i === 0 ? { ...hero, equipment: { weapon: item() } } : hero));
    const loaded = deserialize(serialize({ ...state, heroes }));

    expect(loaded.heroes[0].equipment?.weapon?.id).toBe("blade");
    expect(loaded.heroes[0].equipment?.weapon?.engraving?.power).toBe(2);
    expect(loaded.heroes[0].equipment?.weapon?.decoration?.critChance).toBe(0.01);
    expect(loaded.heroes[0].equipment?.weapon?.inscription?.elementalDamage).toBe(3);
    expect(loaded.heroes[0].equipment?.weapon?.engravingCount).toBe(2);
    expect(loaded.heroes[0].equipment?.weapon?.decorationCount).toBe(2);
    expect(loaded.heroes[0].equipment?.weapon?.inscriptionCount).toBe(2);
    expect(loaded.heroes[0].equipment?.weapon?.provenance).toMatchObject({ region: "달빛 지하묘지", bossLootLabel: "결투 무기" });
    expect(loaded.player.equipment?.weapon?.id).toBe("blade");
  });

  test("serialize and deserialize preserve stage progress", () => {
    const state = { ...baseState(5), progress: { act: 2, stage: 9, difficulty: 3, stageKills: 7, bossKills: 18, stageStartedTick: 123 } };
    const loaded = deserialize(serialize(state));

    expect(loaded.progress).toEqual(state.progress);
  });

  test("serialize and deserialize preserve rune tree state", () => {
    const runes = { points: 3, spent: ["power-root"], ranks: { "gold-vein": 2 }, prestige: 2, goldSpent: 321 };
    const state = { ...baseState(6), runes };
    const loaded = deserialize(serialize(state));

    expect(loaded.runes).toEqual(runes);
  });

  test("serialize and deserialize preserve skill tactics", () => {
    const skillTactics = { priority: { mage: ["mage_freeze", "mage_meteor"] } };
    const loaded = deserialize(serialize({ ...baseState(20), skillTactics }));

    expect(loaded.skillTactics).toEqual(skillTactics);
  });

  test("serialize and deserialize preserve build presets", () => {
    const buildPresets = {
      activeSlot: 2,
      saved: 1,
      loaded: 0,
      presets: [{ slot: 2, name: "boss farm", savedTick: 12, formation: ["priest", "warrior", "mage"], skillPriority: { mage: ["mage_meteor"] }, stash: { autoSalvage: true, autoShip: true, autoSalvageMaxRank: "Rare", filter: "weapon", sort: "rarity" }, petActive: "supporter-dragon" }],
    };
    const loaded = deserialize(serialize({ ...baseState(22), buildPresets }));

    expect(loaded.buildPresets).toEqual(buildPresets);
  });

  test("serialize and deserialize preserve cube state", () => {
    const cube = {
      dust: 12,
      level: 200,
      crafts: 1,
      salvages: 2,
      enhancements: 3,
      fusions: 4,
      awakenings: 5,
      engravings: 6,
      decorations: 7,
      inscriptions: 8,
      bestFusionRank: 4,
      bestDecorationTier: 5,
      bestEngravingTier: 5,
      bestInscriptionTier: 5,
      bestSameItemInscriptions: 88,
      craftedAccessories: 2,
      bestCraftedAccessoryRank: 4,
      alchemies: 9,
      alchemyGold: 321,
      extractions: 10,
      offerings: 11,
      offeringGold: 3333,
    };
    const state = { ...baseState(7), cube };
    const loaded = deserialize(serialize(state));

    expect(loaded.cube).toEqual(cube);
  });

  test("serialize and deserialize preserve reward state", () => {
    const rewards = {
      chests: 3,
      normalChests: 1,
      bossChests: 1,
      actBossChests: 1,
      autoOpenNormal: true,
      autoOpenBoss: true,
      autoNormalReadyTick: 123,
      autoBossReadyTick: 456,
      autoOpened: 2,
      opened: 1,
      normalOpened: 1,
      bossOpened: 0,
      actBossOpened: 0,
      chestGold: 88,
      chestProgress: 0.5,
      bossPity: 5,
      offlineClaims: 1,
      offlineGold: 44,
      offlineExp: 22,
      lastClaimTick: 900,
      history: [{ id: "reward-1", tick: 1, source: "chest" as const, title: "일반 상자", detail: "Rare · 검", itemName: "검", rarity: "Rare" as const, gold: 88 }],
    };
    const loaded = deserialize(serialize({ ...baseState(12), rewards }));

    expect(loaded.rewards).toEqual(rewards);
  });

  test("legacy held chests migrate to mailbox and can be claimed back", () => {
    const rewards = { ...baseState(13).rewards, chests: 6, normalChests: 2, bossChests: 3, actBossChests: 1 };
    const legacy = { ...baseState(13), rewards, mailbox: { messages: [], claimed: 0, refreshes: 0 } };
    const loaded = deserialize(JSON.stringify({ version: 25, state: legacy }));
    const message = loaded.mailbox.messages[0];
    const claimed = claimMailboxMessage(loaded, message.id);

    expect(loaded.rewards.chests).toBe(0);
    expect(message.chests).toEqual({ normal: 2, boss: 3, actBoss: 1 });
    expect(claimed.rewards.chests).toBe(6);
    expect(claimed.mailbox.messages[0].claimed).toBe(true);
  });

  test("serialize and deserialize preserve achievements", () => {
    const achievements = {
      unlocked: ["kill-1000"],
      kills: 9,
      bossKills: 2,
      goldEarned: 100,
      maxLevel: 7,
      soloClears: 1,
      duoClears: 2,
      lastStandClears: 3,
      noHitClears: 1,
      fastStageClears: 1,
      bossDamageTaken: true,
      clearedStages: ["1-1-1"],
      clearedDifficulties: [1],
      obtainedRarities: ["Arcana"],
    };
    const loaded = deserialize(serialize({ ...baseState(8), achievements }));

    expect(loaded.achievements).toEqual(achievements);
  });

  test("serialize and deserialize preserve local market state", () => {
    const market = {
      listings: [],
      shipListings: [{ id: "ship-1", item: item(), price: 120, seller: "player" as const, listedTick: 4, readyTick: 64, shipSlot: 2 }],
      shipSlotReadyTicks: [0, 0, 864004, 0],
      bought: 1,
      sold: 2,
      listed: 3,
      collected: 4,
      refreshed: 5,
    };
    const state = { ...baseState(9), market };
    const loaded = deserialize(serialize(state));

    expect(loaded.market).toEqual(market);
  });

  test("deserialize pending shipment can return item once without gold duplication", () => {
    const gear = testItem("save-return");
    const listing = { id: "ship-save-return", item: gear, price: marketQuote(gear).shipPrice, seller: "player" as const, listedTick: 0, readyTick: tradeShipTicks, shipSlot: 0 };
    const state = { ...baseState(19), tick: tradeShipTicks, market: { ...baseState(19).market, shipListings: [listing] } };
    const loaded = deserialize(serialize(state));
    const collected = collectShipSales(loaded);
    const collectedAgain = collectShipSales(collected);

    expect(collected.player.gold).toBe(0);
    expect(collected.market.shipListings).toHaveLength(0);
    expect(collected.mailbox.messages).toHaveLength(1);
    expect(collected.mailbox.messages[0].item?.id).toBe("save-return");
    expect(collectedAgain.mailbox.messages).toHaveLength(1);
  });

  test("serialize and deserialize preserve support systems", () => {
    const state = {
      ...baseState(10),
      pets: { kills: { bat: 2 }, unlocked: ["bat"], active: "bat" },
      portal: { unlocked: ["1-1-1", "1-2-3"], travels: 1 },
      mailbox: { messages: [{ id: "mail-1", title: "테스트" }], claimed: 0, refreshes: 1, lastRefreshTick: 7 },
    };
    const loaded = deserialize(serialize(state));

    expect(loaded.pets).toEqual(state.pets);
    expect(loaded.portal).toEqual(state.portal);
    expect(loaded.mailbox).toEqual(state.mailbox);
  });

  test("serialize and deserialize preserve audio volume controls", () => {
    const audio = { master: 0.4, bgm: 0.2, sfx: 0.9, muted: true, soundtrack: "boss" as const };
    const loaded = deserialize(serialize({ ...baseState(15), audio }));

    expect(loaded.audio).toEqual(audio);
  });

  test("deserialize migrates legacy saves with default audio", () => {
    const state = baseState(16);
    const { audio, ...legacy } = state;
    const loaded = deserialize(JSON.stringify({ version: 27, state: { ...legacy, rngCalls: 0 } }));

    expect(audio.master).toBeGreaterThan(0);
    expect(loaded.audio.master).toBeGreaterThan(0);
    expect(loaded.audio.muted).toBe(false);
    expect(loaded.audio.soundtrack).toBe("taskbar");
  });

  test("serialize and deserialize preserve manual combat state", () => {
    const manual = { strikes: 7, lastStrikeTick: 123, combo: 3 };
    const loaded = deserialize(serialize({ ...baseState(17), manual }));

    expect(loaded.manual).toEqual(manual);
  });

  test("serialize and deserialize preserve stash state", () => {
    const stash = {
      items: [{ ...testItem("save-stash"), locked: true }],
      capacity: 12,
      stored: 1,
      sold: 2,
      salvaged: 3,
      discarded: 4,
      autoSalvage: true,
      autoShip: true,
      autoSalvageMaxRank: "Uncommon" as const,
      filter: "weapon" as const,
      sort: "rarity" as const,
    };
    const loaded = deserialize(serialize({ ...baseState(18), stash }));

    expect(loaded.stash).toEqual(stash);
    expect(loaded.stash.items[0].locked).toBe(true);
  });

  test("deserialize hydrates legacy boss metadata", () => {
    const state = baseState(11);
    const legacyBoss = { ...state.player, id: "boss-legacy", kind: "enemy" as const, boss: true };
    const loaded = deserialize(serialize({ ...state, enemies: [legacyBoss], progress: { ...state.progress, stageKills: 10 } }));

    expect(loaded.enemies[0].bossId).toBe("tier1-act1-stage1-crusher");
    expect(loaded.enemies[0].bossTitle).toContain("파쇄자");
  });

  test("deserialize drops dead enemies so reconnect cannot claim stale chests", () => {
    const state = baseState(13);
    const progress = { ...state.progress, stage: 10, stageKills: 10 };
    const deadBoss = { ...state.player, id: "stale-boss", kind: "enemy" as const, boss: true, hp: 0 };
    const loaded = deserialize(serialize({ ...state, enemies: [deadBoss], progress }));
    const next = step(loaded, 0);

    expect(loaded.enemies).toHaveLength(0);
    expect(next.rewards.chests).toBe(0);
    expect(next.enemies.some((enemy) => enemy.boss && enemy.hp > 0)).toBe(true);
  });

  test("deserialize removes abnormal items from save surfaces", () => {
    const state = baseState(14);
    const badType = { ...item(), id: "bad-type", slot: "weapon", type: "ring" };
    const badRarity = { ...item(), id: "bad-rarity", rarity: "Hacked" };
    const heroes = [{ ...state.heroes[0], equipment: { weapon: badType, armor: item() } }, ...state.heroes.slice(1)];
    const player = { ...heroes[0], exp: state.player.exp, gold: state.player.gold };
    const mailbox = { ...state.mailbox, messages: [{ id: "mail-bad", title: "무효 장비", item: badRarity }] };
    const market = { ...state.market, listings: [{ id: "listing-bad", item: badType, price: 100, seller: "guild" as const }] };
    const loaded = deserialize(JSON.stringify({ version: 27, state: { ...state, player, heroes, mailbox, market, rngCalls: 0 } }));

    expect(loaded.heroes[0].equipment?.weapon).toBeUndefined();
    expect(loaded.heroes[0].equipment?.armor?.id).toBe("blade");
    expect(loaded.mailbox.messages[0].item).toBeUndefined();
    expect(loaded.market.listings).toHaveLength(0);
    expect(loaded.integrity).toMatchObject({ cleanedItems: 4, equipment: 2, mailbox: 1, market: 1, acknowledged: false });

    const acknowledged = acknowledgeIntegrityNotice(loaded);
    expect(acknowledged.integrity.acknowledged).toBe(true);
  });
});

function testItem(id: string): Item {
  return { id, name: id, slot: "weapon", type: "sword", rarity: "Common", level: 1, power: 1, stats: { power: 1 }, affixes: [] };
}

function legacySave(state: ReturnType<typeof baseState>): unknown {
  const { rng, heroes, ...plain } = state;
  const { cls, range, ...legacyPlayer } = state.player;
  void rng;
  void heroes;
  void cls;
  void range;
  return { ...plain, player: legacyPlayer, rngCalls: 0 };
}

function previousVersionSave(state: ReturnType<typeof baseState>): string {
  const file = JSON.parse(serialize(state));
  file.version = 37;
  file.state.version = 37;
  return JSON.stringify(file);
}

function item(): Item {
  return {
    id: "blade",
    name: "검",
    slot: "weapon",
    type: "sword",
    rarity: "일반",
    level: 1,
    power: 1,
    stats: { power: 1 },
    affixes: [],
    inscriptionAttempts: 12,
    engravingCount: 2,
    decorationCount: 2,
    inscriptionCount: 2,
    engraving: { power: 2 },
    decoration: { critChance: 0.01 },
    inscription: { elementalDamage: 3 },
    provenance: {
      source: "chest",
      chestKind: "boss",
      route: "T1 A1-2",
      region: "달빛 지하묘지",
      bossTitle: "T1 A1-2 지하 결투자",
      bossLootLabel: "결투 무기",
    },
  };
}
