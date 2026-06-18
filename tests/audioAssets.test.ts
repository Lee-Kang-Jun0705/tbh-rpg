import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { soundCueCatalog, soundtrackTracks } from "../src/sim/audio";

type WavStats = { duration: number; peak: number; rms: number };

const root = process.cwd();

describe("audio asset files", () => {
  test("all soundtrack files are playable non-empty waves", () => {
    const hashes = soundtrackTracks.map((track) => inspectFile("bgm", track.file, 12, 30).hash);

    expect(new Set(hashes).size).toBe(soundtrackTracks.length);
  });

  test("all sound cue files are short and unique", () => {
    const hashes = soundCueCatalog.map((cue) => inspectFile("sfx", cue.file, 0.08, 1.2).hash);

    expect(new Set(hashes).size).toBe(soundCueCatalog.length);
  });
});

function inspectFile(kind: "bgm" | "sfx", file: string, min: number, max: number) {
  const path = join(root, "src/assets/audio", kind, file);
  expect(existsSync(path), path).toBe(true);
  const data = readFileSync(path);
  const stats = readWavStats(data);
  expect(stats.duration).toBeGreaterThanOrEqual(min);
  expect(stats.duration).toBeLessThanOrEqual(max);
  expect(stats.rms).toBeGreaterThan(0.02);
  expect(stats.peak).toBeGreaterThan(0.1);
  expect(stats.peak).toBeLessThanOrEqual(1);
  return { hash: createHash("sha1").update(data).digest("hex"), stats };
}

function readWavStats(data: Buffer): WavStats {
  const rate = data.readUInt32LE(24);
  const channels = data.readUInt16LE(22);
  const bits = data.readUInt16LE(34);
  const start = data.indexOf(Buffer.from("data")) + 8;
  expect(bits).toBe(16);
  const samples = Math.floor((data.length - start) / 2);
  let peak = 0;
  let sumSquares = 0;
  for (let i = 0; i < samples; i += 1) {
    const value = data.readInt16LE(start + i * 2) / 32768;
    peak = Math.max(peak, Math.abs(value));
    sumSquares += value * value;
  }
  const rms = Math.sqrt(sumSquares / samples);
  return { duration: samples / channels / rate, peak, rms };
}
