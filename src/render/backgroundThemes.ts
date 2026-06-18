import { regionDefs, regionFor, regionIndex, type RegionId } from "../data/regions";
import type { ProgressState } from "../sim/types";

export const backgroundThemeDefs = regionDefs;
export const backgroundThemeIds = backgroundThemeDefs.map((theme) => theme.id);
export type BackgroundThemeId = RegionId;

export function backgroundThemeIndex(progress: ProgressState): number {
  return regionIndex(progress);
}

export function backgroundThemeId(progress: ProgressState): BackgroundThemeId {
  return regionFor(progress).id;
}
