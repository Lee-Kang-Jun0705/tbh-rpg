import { describe, expect, test } from "vitest";
import { cloudBackupKey, deleteCloudBackup, readCloudBackup, restoreCloudBackup, writeCloudBackup } from "../src/sim/cloud";
import { saveKey } from "../src/sim/save/core";
import { baseState, memoryStore } from "./support";

describe("local cloud backup", () => {
  test("writes a restorable backup with progress summary", () => {
    const store = memoryStore({});
    const state = { ...baseState(41), tick: 90, player: { ...baseState(41).player, gold: 77 } };

    const backup = writeCloudBackup(store, state, "2026-06-16T00:00:00.000Z");
    const restored = restoreCloudBackup(store);

    expect(backup.summary.tick).toBe(90);
    expect(readCloudBackup(store)?.summary.gold).toBe(77);
    expect(restored?.tick).toBe(90);
    expect(store.getItem(saveKey)).toBe(backup.data);
  });

  test("deletes the backup slot", () => {
    const store = memoryStore({});
    writeCloudBackup(store, baseState(42));
    deleteCloudBackup(store);

    expect(store.getItem(cloudBackupKey)).toBeNull();
    expect(readCloudBackup(store)).toBeUndefined();
  });
});
