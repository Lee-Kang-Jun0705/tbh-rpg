import type { AudioSettings } from "./sim/types";
import type { CloudBackup } from "./sim/cloud";

export {};

declare global {
  interface Window {
    advanceTime?: (ms: number) => void;
    selectStarterClass?: (cls: unknown) => void;
    recruitHero?: (cls: unknown) => void;
    setFormationSlot?: (slot: number, cls: unknown) => void;
    prestigeRun?: () => void;
    buyRuneNode?: (id: unknown) => void;
    setSkillPriority?: (cls: unknown, skillId: unknown) => void;
    saveBuildPreset?: (slot: unknown) => void;
    loadBuildPreset?: (slot: unknown) => void;
    openRewardChest?: () => void;
    toggleAutoOpenChest?: (kind: unknown) => void;
    claimOfflineRewards?: () => void;
    cubeSalvage?: (heroIndex: number, slot: unknown) => void;
    cubeEnhance?: (heroIndex: number, slot: unknown) => void;
    cubeFuse?: (heroIndex: number, slot: unknown) => void;
    cubeAwaken?: (heroIndex: number, slot: unknown) => void;
    cubeCraft?: (heroIndex: number, slot: unknown) => void;
    cubeEngrave?: (heroIndex: number, slot: unknown) => void;
    cubeDecorate?: (heroIndex: number, slot: unknown) => void;
    cubeInscribe?: (heroIndex: number, slot: unknown) => void;
    cubeAlchemy?: (heroIndex: number, slot: unknown) => void;
    cubeExtract?: (heroIndex: number, slot: unknown, kind: unknown) => void;
    cubeOffer?: (slot: unknown) => void;
    cubeSynthesizeStash?: (rarity: unknown) => void;
    marketRefresh?: () => void;
    marketBuy?: (id: unknown) => void;
    marketSell?: (heroIndex: number, slot: unknown) => void;
    marketShipList?: (heroIndex: number, slot: unknown) => void;
    marketShipCollect?: () => void;
    portalTravel?: (key: unknown) => void;
    mailboxClaim?: (id: unknown) => void;
    mailboxRefresh?: () => void;
    integrityAcknowledge?: () => void;
    buyPet?: (id: unknown) => void;
    selectPet?: (id: unknown) => void;
    manualStrike?: () => void;
    stashEquipped?: (heroIndex: number, slot: unknown) => void;
    stashEquip?: (id: unknown) => void;
    stashEquipSet?: () => void;
    stashShipRecommended?: () => void;
    stashShipList?: (id: unknown) => void;
    stashSell?: (id: unknown) => void;
    stashSalvage?: (id: unknown) => void;
    stashLock?: (id: unknown) => void;
    toggleStashAutoSalvage?: () => void;
    toggleStashAutoShip?: () => void;
    setStashAutoRank?: (rank: unknown) => void;
    setStashFilter?: (filter: unknown) => void;
    setStashSort?: (sort: unknown) => void;
    setAudioSettings?: (patch: Partial<AudioSettings>) => void;
    togglePause?: () => void;
    cloudBackup?: () => CloudBackup | undefined;
    cloudRestore?: () => CloudBackup | undefined;
    cloudDelete?: () => CloudBackup | undefined;
    cloudStatus?: () => CloudBackup | undefined;
    resetGameSave?: () => void;
    audioDebugState?: () => object;
    render_game_to_text?: () => string;
    saveOverlayState?: () => void;
  }
}
