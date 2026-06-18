import { describe, expect, test } from "vitest";
import {
  cueForFloatingText,
  initialAudio,
  normalizeAudio,
  soundCueCatalog,
  soundtrackTracks,
  updateAudioSettings,
} from "../src/sim/audio";

describe("audio settings", () => {
  test("normalizes custom volume levels", () => {
    const audio = normalizeAudio({ master: 1.4, bgm: -0.2, sfx: 0.555, muted: true, soundtrack: "boss" });

    expect(audio).toEqual({ master: 1, bgm: 0, sfx: 0.56, muted: true, soundtrack: "boss" });
  });

  test("updates levels without dropping other channels", () => {
    const audio = updateAudioSettings(initialAudio(), { sfx: 0.15 });

    expect(audio.master).toBeGreaterThan(0);
    expect(audio.bgm).toBeGreaterThan(0);
    expect(audio.sfx).toBe(0.15);
    expect(audio.muted).toBe(false);
    expect(audio.soundtrack).toBe("taskbar");
  });

  test("falls back to the default soundtrack for legacy saves", () => {
    const audio = normalizeAudio({ master: 0.5, soundtrack: "invalid" });

    expect(audio.soundtrack).toBe("taskbar");
  });

  test("ships a varied sample-backed soundtrack catalog", () => {
    const ids = soundtrackTracks.map((track) => track.id);

    expect(soundtrackTracks).toHaveLength(6);
    expect(ids).toEqual(expect.arrayContaining(["taskbar", "crystal", "boss", "forest", "market", "victory"]));
    expect(soundtrackTracks.every((track) => track.file.endsWith(".wav"))).toBe(true);
  });

  test("ships a broad sample-backed SFX catalog", () => {
    const ids = soundCueCatalog.map((cue) => cue.id);

    expect(soundCueCatalog.length).toBeGreaterThanOrEqual(12);
    expect(ids).toEqual(expect.arrayContaining(["hit", "slash", "spell", "coin", "chest", "boss"]));
    expect(soundCueCatalog.every((cue) => cue.file.endsWith(".wav"))).toBe(true);
  });

  test("maps combat and reward text to sound cues", () => {
    expect(cueForFloatingText("-42")).toBe("hit");
    expect(cueForFloatingText("+18G")).toBe("coin");
    expect(cueForFloatingText("상자 우편 수령")).toBe("chest");
    expect(cueForFloatingText("Duel Slash!")).toBe("slash");
  });
});
