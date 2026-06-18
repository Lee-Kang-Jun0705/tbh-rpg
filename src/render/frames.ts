import rawFrames from "./mageFrames.json";
import type { MageFrameData } from "./types";

const data = rawFrames as MageFrameData;

export function frameSummary(): string {
  const rows = data.rows.map((row) => `r${row.index}:${row.frames}`).join(", ");
  return `${data.frames.length} frames (${rows})`;
}
