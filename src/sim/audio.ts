import type { AudioSettings, SoundCueId, SoundtrackId } from "./types";

export type SoundtrackTrack = {
  id: SoundtrackId;
  file: string;
  title: { ko: string; en: string };
  tones: readonly [number, number];
};

export type SoundCue = {
  id: SoundCueId;
  file: string;
  gain: number;
};

export const soundtrackTracks: readonly SoundtrackTrack[] = [
  track("taskbar", "작업표시줄 서곡+", "Taskbar Overture+", "taskbar_quest.wav", [110, 165]),
  track("forest", "새벽 폐허 질주", "Dawn Ruins Run", "dawn_ruins.wav", [123, 185]),
  track("crystal", "수정 동굴 반짝임", "Crystal Drift+", "crystal_drift.wav", [98, 147]),
  track("market", "전리품 시장 셔플", "Loot Market Shuffle", "loot_market.wav", [116, 174]),
  track("boss", "보스 러시 펄스", "Boss Rush Pulse", "boss_pulse.wav", [130, 196]),
  track("victory", "승리 휴식 징글", "Victory Rest Jingle", "victory_rest.wav", [147, 220]),
];

export const soundCueCatalog: readonly SoundCue[] = [
  cue("hit", "normal_hit.wav", 0.72),
  cue("slash", "sword_slash.wav", 0.78),
  cue("spell", "staff_cast.wav", 0.74),
  cue("coin", "gold_pickup.wav", 0.64),
  cue("chest", "chest_open.wav", 0.78),
  cue("boss", "boss_attack.wav", 0.84),
  cue("level", "level_up.wav", 0.82),
  cue("ui", "ui_click.wav", 0.46),
  cue("heal", "heal_chime.wav", 0.7),
  cue("hurt", "shield_block.wav", 0.68),
  cue("portal", "portal_open.wav", 0.78),
  cue("loot", "rare_drop.wav", 0.76),
  cue("fire", "fire_impact.wav", 0.74),
  cue("victory", "victory_sting.wav", 0.82),
];

export const defaultAudioSettings: AudioSettings = {
  master: 0.65,
  bgm: 0.28,
  sfx: 0.72,
  muted: false,
  soundtrack: "taskbar",
};

export function initialAudio(): AudioSettings {
  return { ...defaultAudioSettings };
}

export function normalizeAudio(value: unknown): AudioSettings {
  const raw = value && typeof value === "object" ? (value as Partial<AudioSettings>) : {};
  return {
    master: normalizedLevel(raw.master, defaultAudioSettings.master),
    bgm: normalizedLevel(raw.bgm, defaultAudioSettings.bgm),
    sfx: normalizedLevel(raw.sfx, defaultAudioSettings.sfx),
    muted: raw.muted === true,
    soundtrack: normalizedSoundtrack(raw.soundtrack),
  };
}

export function updateAudioSettings(audio: AudioSettings, patch: Partial<AudioSettings>): AudioSettings {
  return normalizeAudio({ ...audio, ...patch });
}

export function soundtrackTrack(id: SoundtrackId): SoundtrackTrack {
  return soundtrackTracks.find((track) => track.id === id) ?? soundtrackTracks[0];
}

export function soundCue(id: SoundCueId): SoundCue {
  return soundCueCatalog.find((cueItem) => cueItem.id === id) ?? soundCueCatalog[0];
}

export function cueForFloatingText(text: string): SoundCueId {
  const lower = text.toLowerCase();
  if (text.includes("G") || lower.includes("gold")) return "coin";
  if (text.includes("상자") || lower.includes("chest")) return "chest";
  if (lower.includes("level") || text.includes("레벨")) return "level";
  if (lower.includes("boss") || text.includes("보스")) return "boss";
  if (lower.includes("heal") || text.includes("회복")) return "heal";
  if (lower.includes("portal") || text.includes("이동")) return "portal";
  if (lower.includes("fire") || text.includes("화염")) return "fire";
  if (lower.includes("slash") || text.includes("베기")) return "slash";
  if (lower.includes("cast") || lower.includes("spell")) return "spell";
  if (text.startsWith("-")) return "hit";
  if (text.startsWith("+")) return "loot";
  return "ui";
}

function normalizedLevel(value: unknown, fallback: number): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(0, Math.min(1, Number(numeric.toFixed(2))));
}

function normalizedSoundtrack(value: unknown): SoundtrackId {
  return soundtrackTracks.some((track) => track.id === value) ? value as SoundtrackId : defaultAudioSettings.soundtrack;
}

function track(id: SoundtrackId, ko: string, en: string, file: string, tones: readonly [number, number]): SoundtrackTrack {
  return { id, file, title: { ko, en }, tones };
}

function cue(id: SoundCueId, file: string, gain: number): SoundCue {
  return { id, file, gain };
}
