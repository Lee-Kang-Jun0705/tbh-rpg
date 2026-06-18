import { initialProgress } from "./progression";
import type { PortalState, ProgressState, SimState } from "./types";

export function initialPortal(): PortalState {
  return { unlocked: [stageKey(initialProgress())], travels: 0 };
}

export function normalizePortal(value?: Partial<PortalState>): PortalState {
  const unlocked = (value?.unlocked ?? [stageKey(initialProgress())]).filter(uniqueValid);
  return { unlocked: unlocked.length ? unlocked : [stageKey(initialProgress())], travels: whole(value?.travels) };
}

export function recordPortalStage(portal: PortalState | undefined, progress: ProgressState): PortalState {
  const next = normalizePortal(portal);
  const key = stageKey(progress);
  return next.unlocked.includes(key) ? next : { ...next, unlocked: [...next.unlocked, key] };
}

export function travelPortal(state: SimState, key: unknown): SimState {
  const portal = normalizePortal(state.portal);
  if (typeof key !== "string" || !portal.unlocked.includes(key)) return { ...state, portal };
  return { ...state, progress: progressFromKey(key), enemies: [], portal: { ...portal, travels: portal.travels + 1 } };
}

export function stageKey(progress: ProgressState): string {
  return `${progress.difficulty}-${progress.act}-${progress.stage}`;
}

function progressFromKey(key: string): ProgressState {
  const [difficulty, act, stage] = key.split("-").map((part) => Math.max(1, Math.floor(Number(part) || 1)));
  return { difficulty, act, stage, stageKills: 0, bossKills: 0, stageStartedTick: 0 };
}

function uniqueValid(key: string, index: number, arr: string[]): boolean {
  return /^\d+-\d+-\d+$/.test(key) && arr.indexOf(key) === index;
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
