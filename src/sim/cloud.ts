import { deserialize, saveKey, serialize } from "./save/core";
import type { SimState, Store } from "./types";

export const cloudBackupKey = `${saveKey}.local-cloud`;

export type CloudSummary = {
  tick: number;
  level: number;
  gold: number;
  act: number;
  stage: number;
  difficulty: number;
  kills: number;
};

export type CloudBackup = {
  savedAt: string;
  summary: CloudSummary;
  data: string;
};

export function cloudSummary(state: SimState): CloudSummary {
  return {
    tick: state.tick,
    level: state.player.level,
    gold: state.player.gold,
    act: state.progress.act,
    stage: state.progress.stage,
    difficulty: state.progress.difficulty,
    kills: state.achievements.kills,
  };
}

export function writeCloudBackup(store: Store, state: SimState, savedAt = new Date().toISOString()): CloudBackup {
  const backup = { savedAt, summary: cloudSummary(state), data: serialize(state) };
  store.setItem(cloudBackupKey, JSON.stringify(backup));
  return backup;
}

export function readCloudBackup(store: Store): CloudBackup | undefined {
  const raw = store.getItem(cloudBackupKey);
  if (!raw) return undefined;
  try {
    const backup = JSON.parse(raw) as Partial<CloudBackup>;
    if (!backup.savedAt || !backup.summary || !backup.data) return undefined;
    deserialize(backup.data);
    return backup as CloudBackup;
  } catch {
    return undefined;
  }
}

export function restoreCloudBackup(store: Store): SimState | undefined {
  const backup = readCloudBackup(store);
  if (!backup) return undefined;
  store.setItem(saveKey, backup.data);
  return deserialize(backup.data);
}

export function deleteCloudBackup(store: Store): void {
  if (store.removeItem) store.removeItem(cloudBackupKey);
  else store.setItem(cloudBackupKey, "");
}
