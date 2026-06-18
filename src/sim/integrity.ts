import type { IntegrityState, SimState } from "./types";

export type IntegrityReport = {
  equipment: number;
  mailbox: number;
  market: number;
  stash: number;
  version: number;
};

export function initialIntegrity(): IntegrityState {
  return { cleanedItems: 0, equipment: 0, mailbox: 0, market: 0, stash: 0, lastScanVersion: 0, acknowledged: true };
}

export function normalizeIntegrity(value?: Partial<IntegrityState>, report?: IntegrityReport): IntegrityState {
  const base = {
    cleanedItems: whole(value?.cleanedItems),
    equipment: whole(value?.equipment),
    mailbox: whole(value?.mailbox),
    market: whole(value?.market),
    stash: whole(value?.stash),
    lastScanVersion: whole(value?.lastScanVersion),
    acknowledged: value?.acknowledged !== false,
  };
  const total = report ? report.equipment + report.mailbox + report.market + report.stash : 0;
  if (total <= 0 || !report) return base;
  return { ...report, cleanedItems: total, lastScanVersion: report.version, acknowledged: false };
}

export function acknowledgeIntegrityNotice(state: SimState): SimState {
  return { ...state, integrity: { ...normalizeIntegrity(state.integrity), acknowledged: true } };
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
