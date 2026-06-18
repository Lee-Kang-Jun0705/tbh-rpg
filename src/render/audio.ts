import { cueForFloatingText, normalizeAudio, soundCue, soundCueCatalog, soundtrackTracks } from "../sim/audio";
import type { AudioSettings, SoundCueId, SoundtrackId } from "../sim/types";
import { bgmSources, sfxSources } from "./audioAssets";
import type { FloatingText } from "./types";

type AudioInternals = {
  settings: AudioSettings;
  bgm: HTMLAudioElement | null;
  bgmTrack?: SoundtrackId;
  bgmStarted: boolean;
  attempted: number;
  played: number;
  sfxPool: Partial<Record<SoundCueId, HTMLAudioElement[]>>;
};

export type AudioEngine = ReturnType<typeof createAudioEngine>;

export function createAudioEngine(settings: AudioSettings) {
  const audio: AudioInternals = {
    settings: normalizeAudio(settings),
    bgm: null,
    bgmStarted: false,
    attempted: 0,
    played: 0,
    sfxPool: {},
  };
  bindAudioUnlock(audio);
  return {
    apply: (next: AudioSettings) => applyAudioSettings(audio, next),
    play: (floats: FloatingText[]) => playAudioEvents(audio, floats),
    debug: () => audioDebugState(audio),
  };
}

function applyAudioSettings(audio: AudioInternals, settings: AudioSettings): void {
  audio.settings = normalizeAudio(settings);
  ensureBgm(audio);
  updateBgmVolume(audio);
}

function playAudioEvents(audio: AudioInternals, floats: FloatingText[]): void {
  if (floats.length === 0 || channelGain(audio.settings, "sfx") <= 0) return;
  for (const item of floats.slice(0, 4)) playCue(audio, cueForFloatingText(item.text));
}

function playCue(audio: AudioInternals, id: ReturnType<typeof cueForFloatingText>): void {
  audio.attempted += 1;
  const cue = soundCue(id);
  const gain = channelGain(audio.settings, "sfx") * cue.gain;
  if (gain <= 0) return;
  const sample = sfxSample(audio, cue.id);
  sample.volume = clampVolume(gain);
  attemptPlay(sample);
  audio.played += 1;
}

function sfxSample(audio: AudioInternals, id: SoundCueId): HTMLAudioElement {
  const pool = audio.sfxPool[id] ?? [];
  const reusable = pool.find((item) => item.paused || item.ended);
  const sample = reusable ?? growSfxPool(pool, sfxSources[id]);
  audio.sfxPool[id] = pool;
  resetSample(sample);
  return sample;
}

function growSfxPool(pool: HTMLAudioElement[], src: string): HTMLAudioElement {
  if (pool.length < 2) {
    const sample = makeSample(src, false);
    pool.push(sample);
    return sample;
  }
  return pool[0];
}

function ensureBgm(audio: AudioInternals): void {
  const track = audio.settings.soundtrack;
  if (audio.bgm && audio.bgmTrack === track) return;
  stopBgm(audio);
  audio.bgm = makeSample(bgmSources[track], true);
  audio.bgmTrack = track;
  audio.bgmStarted = true;
  updateBgmVolume(audio);
  attemptPlay(audio.bgm);
}

function makeSample(src: string, loop: boolean): HTMLAudioElement {
  const sample = new Audio(src);
  sample.preload = "auto";
  sample.loop = loop;
  return sample;
}

function resetSample(sample: HTMLAudioElement): void {
  try { sample.currentTime = 0; } catch {}
}

function stopBgm(audio: AudioInternals): void {
  if (!audio.bgm) return;
  audio.bgm.pause();
  audio.bgm.currentTime = 0;
  audio.bgm = null;
}

function updateBgmVolume(audio: AudioInternals): void {
  if (!audio.bgm) return;
  const gain = channelGain(audio.settings, "bgm");
  audio.bgm.volume = clampVolume(gain);
  if (gain > 0 && audio.bgm.paused) attemptPlay(audio.bgm);
  if (gain === 0 && !audio.bgm.paused) audio.bgm.pause();
}

function attemptPlay(sample: HTMLAudioElement): void {
  const result = sample.play();
  if (result instanceof Promise) result.catch(() => undefined);
}

function channelGain(settings: AudioSettings, channel: "bgm" | "sfx"): number {
  if (settings.muted) return 0;
  return settings.master * settings[channel];
}

function clampVolume(value: number): number {
  return Math.max(0, Math.min(1, Number(value.toFixed(2))));
}

function bindAudioUnlock(audio: AudioInternals): void {
  const unlock = () => {
    ensureBgm(audio);
    updateBgmVolume(audio);
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);
}

function audioDebugState(audio: AudioInternals): object {
  return {
    ...audio.settings,
    attempted: audio.attempted,
    played: audio.played,
    bgmStarted: audio.bgmStarted,
    bgmTrack: audio.bgmTrack,
    bgmPaused: audio.bgm?.paused ?? true,
    bgmReadyState: audio.bgm?.readyState ?? 0,
    sampleBacked: true,
    trackCount: soundtrackTracks.length,
    cueCount: soundCueCatalog.length,
    sfxPlayers: Object.values(audio.sfxPool).reduce((sum, pool) => sum + (pool?.length ?? 0), 0),
  };
}
