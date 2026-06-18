import type { HeroClass } from "./classes";
import type { Skill } from "../sim/types";

export const classSkills: Record<HeroClass, Skill[]> = {
  warrior: [
    { id: "warrior_slam", name: "강타", cls: "warrior", cooldownMs: 2600, power: 2.1, aoe: 0, kind: "damage" },
    { id: "warrior_spin", name: "회전베기", cls: "warrior", cooldownMs: 4200, power: 0.9, aoe: 28, kind: "aoe" },
    { id: "warrior_rend", name: "찢기", cls: "warrior", cooldownMs: 5200, power: 0.7, aoe: 0, kind: "dot", durationMs: 3000 },
    { id: "warrior_iron", name: "강철피부", cls: "warrior", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "defense", statValue: 4 },
  ],
  archer: [
    { id: "archer_multishot", name: "사냥덫", cls: "archer", cooldownMs: 3200, power: 0.75, aoe: 42, kind: "slow" },
    { id: "archer_pierce", name: "표식 관통", cls: "archer", cooldownMs: 5000, power: 1.35, aoe: 10, kind: "aoe" },
    { id: "archer_poison", name: "맹독화살", cls: "archer", cooldownMs: 4600, power: 0.6, aoe: 0, kind: "dot", durationMs: 3500 },
    { id: "archer_focus", name: "사냥본능", cls: "archer", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "critChance", statValue: 0.08 },
  ],
  mage: [
    { id: "mage_fire_blast", name: "화염폭발", cls: "mage", cooldownMs: 3600, power: 1.15, aoe: 34, kind: "aoe" },
    { id: "mage_freeze", name: "빙결", cls: "mage", cooldownMs: 5800, power: 0.55, aoe: 36, kind: "slow" },
    { id: "mage_meteor", name: "메테오", cls: "mage", cooldownMs: 7000, power: 2.4, aoe: 40, kind: "aoe" },
    { id: "mage_intellect", name: "지혜", cls: "mage", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "power", statValue: 5 },
  ],
  priest: [
    { id: "priest_smite", name: "응징", cls: "priest", cooldownMs: 3000, power: 1.3, aoe: 0, kind: "damage" },
    { id: "priest_heal", name: "치유", cls: "priest", cooldownMs: 4800, power: 1.2, aoe: 60, kind: "heal", durationMs: 0 },
    { id: "priest_bless", name: "축복", cls: "priest", cooldownMs: 9000, power: 0, aoe: 0, kind: "buff", stat: "power", statValue: 8, durationMs: 5000 },
    { id: "priest_faith", name: "신앙", cls: "priest", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "maxHp", statValue: 20 },
  ],
  rogue: [
    { id: "rogue_backstab", name: "처형", cls: "rogue", cooldownMs: 2200, power: 1.95, aoe: 0, kind: "damage" },
    { id: "rogue_fan", name: "살육 회전", cls: "rogue", cooldownMs: 3800, power: 0.85, aoe: 26, kind: "aoe" },
    { id: "rogue_venom", name: "피의 표식", cls: "rogue", cooldownMs: 4400, power: 0.9, aoe: 0, kind: "dot", durationMs: 4000 },
    { id: "rogue_haste", name: "살육본능", cls: "rogue", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "attackSpeed", statValue: 0.15 },
  ],
  knight: [
    { id: "knight_bash", name: "방패 강타", cls: "knight", cooldownMs: 2600, power: 1.45, aoe: 0, kind: "damage" },
    { id: "knight_guard", name: "수호 진형", cls: "knight", cooldownMs: 7800, power: 0, aoe: 0, kind: "buff", stat: "defense", statValue: 10, durationMs: 5200 },
    { id: "knight_linebreak", name: "전열 돌파", cls: "knight", cooldownMs: 5200, power: 0.8, aoe: 30, kind: "slow" },
    { id: "knight_shield", name: "방패 숙련", cls: "knight", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "defense", statValue: 6 },
  ],
  ranger: [
    { id: "ranger_quickshot", name: "속사", cls: "ranger", cooldownMs: 1800, power: 1.05, aoe: 0, kind: "damage" },
    { id: "ranger_volley", name: "일제 사격", cls: "ranger", cooldownMs: 4200, power: 0.72, aoe: 32, kind: "aoe" },
    { id: "ranger_snare", name: "족쇄 화살", cls: "ranger", cooldownMs: 5200, power: 0.5, aoe: 36, kind: "slow" },
    { id: "ranger_eagle", name: "매의 눈", cls: "ranger", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "attackSpeed", statValue: 0.12 },
  ],
  sorcerer: [
    { id: "sorcerer_chain", name: "연쇄 번개", cls: "sorcerer", cooldownMs: 4300, power: 0.95, aoe: 38, kind: "aoe" },
    { id: "sorcerer_orb", name: "비전 구체", cls: "sorcerer", cooldownMs: 6200, power: 2.65, aoe: 0, kind: "damage" },
    { id: "sorcerer_field", name: "서리 장막", cls: "sorcerer", cooldownMs: 7200, power: 0.58, aoe: 44, kind: "slow" },
    { id: "sorcerer_amp", name: "마력 증폭", cls: "sorcerer", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "elementalDamage", statValue: 0.2 },
  ],
  paladin: [
    { id: "paladin_strike", name: "성역 타격", cls: "paladin", cooldownMs: 2800, power: 1.25, aoe: 0, kind: "damage" },
    { id: "paladin_heal", name: "빛의 회복", cls: "paladin", cooldownMs: 5600, power: 0.95, aoe: 52, kind: "heal" },
    { id: "paladin_aegis", name: "신성 방벽", cls: "paladin", cooldownMs: 9200, power: 0, aoe: 0, kind: "buff", stat: "defense", statValue: 7, durationMs: 6000 },
    { id: "paladin_oath", name: "기사 맹세", cls: "paladin", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "maxHp", statValue: 24 },
  ],
  druid: [
    { id: "druid_thorns", name: "가시 덩굴", cls: "druid", cooldownMs: 3800, power: 0.72, aoe: 0, kind: "dot", durationMs: 4200 },
    { id: "druid_roots", name: "뿌리 속박", cls: "druid", cooldownMs: 5400, power: 0.52, aoe: 40, kind: "slow" },
    { id: "druid_bloom", name: "야생 개화", cls: "druid", cooldownMs: 6500, power: 0.9, aoe: 56, kind: "heal" },
    { id: "druid_grove", name: "숲의 맹약", cls: "druid", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true, stat: "lifeSteal", statValue: 0.05 },
  ],
};

export function skillById(id: string): Skill | undefined {
  return Object.values(classSkills).flat().find((skill) => skill.id === id);
}

export function passiveSkills(cls: HeroClass): Skill[] {
  return classSkills[cls].filter((skill) => skill.passive);
}
