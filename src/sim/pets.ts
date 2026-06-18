import type { Entity, ItemStats, PetState, SimState } from "./types";

export type PetDef = {
  id: string;
  name: string;
  family: string;
  required: number;
  cost: number;
  bonus: ItemStats;
};

export type SupporterPetDef = {
  id: string;
  name: string;
  bonus: SupporterRewardBonus;
};

export type SupporterRewardBonus = {
  exp: number;
  gold: number;
  commonChest: number;
};

export type PetOffer = {
  cost: number;
  required: number;
  kills: number;
  killReady: boolean;
  goldReady: boolean;
  canBuy: boolean;
};

export const petDefs: PetDef[] = [
  { id: "bat", name: "박쥐 펫", family: "bat", required: 8, cost: 120, bonus: { power: 3 } },
  { id: "slime", name: "점액 펫", family: "slime", required: 14, cost: 260, bonus: { maxHp: 16 } },
  { id: "ghost", name: "망령 펫", family: "ghost", required: 16, cost: 320, bonus: { defense: 2 } },
  { id: "spider", name: "거미 펫", family: "spider", required: 26, cost: 620, bonus: { power: 5 } },
  { id: "demon", name: "데몬 펫", family: "demon", required: 30, cost: 780, bonus: { maxHp: 28 } },
];

export const supporterPetDefs: SupporterPetDef[] = [
  { id: "supporter-sword", name: "검 펫", bonus: { exp: 0.15, gold: 0, commonChest: 0 } },
  { id: "supporter-butterfly", name: "나비 펫", bonus: { exp: 0, gold: 0.1, commonChest: 0 } },
  { id: "supporter-dragon", name: "드래곤 펫", bonus: { exp: 0.2, gold: 0.15, commonChest: 0.2 } },
];

export function initialPets(): PetState {
  return { kills: {}, unlocked: [] };
}

export function normalizePets(value?: Partial<PetState>): PetState {
  const known = new Set(petDefs.map((pet) => pet.id));
  const kills = Object.fromEntries(Object.entries(value?.kills ?? {}).map(([key, count]) => [key, whole(count)]));
  const unlocked = (value?.unlocked ?? []).filter((id, index, arr) => known.has(id) && arr.indexOf(id) === index);
  const active = activePetId(value?.active, unlocked);
  return { kills, unlocked, ...(active ? { active } : {}) };
}

export function recordPetKills(pets: PetState | undefined, dead: Entity[]): PetState {
  const next = normalizePets(pets);
  for (const enemy of dead) addKill(next, enemy.monster);
  return normalizePets(next);
}

export function petOffer(state: SimState, id: unknown): PetOffer {
  const pets = normalizePets(state.pets);
  const pet = petDefs.find((item) => item.id === id);
  const kills = pet ? pets.kills[pet.family] ?? 0 : 0;
  const owned = typeof id === "string" && pets.unlocked.includes(id);
  const killReady = !!pet && kills >= pet.required;
  const goldReady = !!pet && state.player.gold >= pet.cost;
  return { cost: pet?.cost ?? 0, required: pet?.required ?? 0, kills, killReady, goldReady, canBuy: !!pet && !owned && killReady && goldReady };
}

export function buyPetInState(state: SimState, id: unknown): SimState {
  const offer = petOffer(state, id);
  if (!offer.canBuy || typeof id !== "string") return state;
  const pets = normalizePets(state.pets);
  return { ...state, player: { ...state.player, gold: state.player.gold - offer.cost }, pets: buyPet(pets, id) };
}

export function petStatBonus(pets?: PetState): ItemStats {
  const out: ItemStats = {};
  for (const id of normalizePets(pets).unlocked) addStats(out, petDefs.find((pet) => pet.id === id)?.bonus);
  return out;
}

export function supporterRewardBonus(pets?: PetState): SupporterRewardBonus {
  const active = normalizePets(pets).active;
  const pet = supporterPetDefs.find((item) => item.id === active);
  return pet?.bonus ?? { exp: 0, gold: 0, commonChest: 0 };
}

export function selectActivePet(pets: PetState | undefined, id: unknown): PetState {
  const next = normalizePets(pets);
  const petId = typeof id === "string" ? id : "";
  return selectablePetIds(next).has(petId) ? { ...next, active: petId } : next;
}

function selectablePetIds(pets: PetState): Set<string> {
  return new Set(pets.unlocked);
}

function activePetId(active: unknown, unlocked: string[]): string | undefined {
  const id = typeof active === "string" ? active : "";
  if (unlocked.includes(id)) return id;
  if (supporterPetDefs.some((pet) => pet.id === id)) return id;
  return unlocked[0];
}

function addKill(pets: PetState, monster?: string): void {
  const family = monster?.split("-").pop();
  if (family) pets.kills[family] = (pets.kills[family] ?? 0) + 1;
}

function buyPet(pets: PetState, id: string): PetState {
  const unlocked = pets.unlocked.includes(id) ? pets.unlocked : [...pets.unlocked, id];
  return { ...pets, unlocked, active: pets.active ?? id };
}

function addStats(out: ItemStats, bonus?: ItemStats): void {
  for (const [key, value] of Object.entries(bonus ?? {})) out[key as keyof ItemStats] = Number(((out[key as keyof ItemStats] ?? 0) + Number(value)).toFixed(3));
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
