import type { SoundCueId, SoundtrackId } from "../sim/types";

export const bgmSources: Record<SoundtrackId, string> = {
  taskbar: new URL("../assets/audio/bgm/taskbar_quest.wav", import.meta.url).href,
  forest: new URL("../assets/audio/bgm/dawn_ruins.wav", import.meta.url).href,
  crystal: new URL("../assets/audio/bgm/crystal_drift.wav", import.meta.url).href,
  market: new URL("../assets/audio/bgm/loot_market.wav", import.meta.url).href,
  boss: new URL("../assets/audio/bgm/boss_pulse.wav", import.meta.url).href,
  victory: new URL("../assets/audio/bgm/victory_rest.wav", import.meta.url).href,
};

export const sfxSources: Record<SoundCueId, string> = {
  hit: new URL("../assets/audio/sfx/normal_hit.wav", import.meta.url).href,
  slash: new URL("../assets/audio/sfx/sword_slash.wav", import.meta.url).href,
  spell: new URL("../assets/audio/sfx/staff_cast.wav", import.meta.url).href,
  coin: new URL("../assets/audio/sfx/gold_pickup.wav", import.meta.url).href,
  chest: new URL("../assets/audio/sfx/chest_open.wav", import.meta.url).href,
  boss: new URL("../assets/audio/sfx/boss_attack.wav", import.meta.url).href,
  level: new URL("../assets/audio/sfx/level_up.wav", import.meta.url).href,
  ui: new URL("../assets/audio/sfx/ui_click.wav", import.meta.url).href,
  heal: new URL("../assets/audio/sfx/heal_chime.wav", import.meta.url).href,
  hurt: new URL("../assets/audio/sfx/shield_block.wav", import.meta.url).href,
  portal: new URL("../assets/audio/sfx/portal_open.wav", import.meta.url).href,
  loot: new URL("../assets/audio/sfx/rare_drop.wav", import.meta.url).href,
  fire: new URL("../assets/audio/sfx/fire_impact.wav", import.meta.url).href,
  victory: new URL("../assets/audio/sfx/victory_sting.wav", import.meta.url).href,
};
