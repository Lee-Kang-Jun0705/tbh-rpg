import { heroClasses, type HeroClass } from "../data/classes";
import { classSkills, skillById } from "../data/skills";
import type { Skill, SkillTacticState } from "./types";

export function initialSkillTactics(): SkillTacticState {
  return normalizeSkillTactics({
    priority: {
      priest: ["priest_heal", "priest_bless"],
      paladin: ["paladin_heal", "paladin_aegis"],
      druid: ["druid_bloom", "druid_roots"],
    },
  });
}

export function normalizeSkillTactics(value?: Partial<SkillTacticState>): SkillTacticState {
  const priority: SkillTacticState["priority"] = {};
  for (const cls of heroClasses) {
    const ids = Array.isArray(value?.priority?.[cls]) ? value.priority[cls] : [];
    const safeIds = ids.filter((id): id is string => validActiveSkill(cls, id));
    if (safeIds.length > 0) priority[cls] = [...new Set(safeIds)];
  }
  return { priority };
}

export function setSkillPriority(state: SkillTacticState, cls: unknown, skillId: unknown): SkillTacticState {
  if (!isHeroClass(cls) || !validActiveSkill(cls, skillId)) return normalizeSkillTactics(state);
  const active = activeClassSkills(cls).map((skill) => skill.id);
  const next = [skillId, ...active.filter((id) => id !== skillId)];
  return normalizeSkillTactics({ priority: { ...state.priority, [cls]: next } });
}

export function orderedActiveSkills(cls: HeroClass, state?: SkillTacticState): Skill[] {
  const active = activeClassSkills(cls);
  const preferred = normalizeSkillTactics(state).priority[cls] ?? [];
  return [...active].sort((a, b) => skillRank(a.id, preferred) - skillRank(b.id, preferred));
}

function activeClassSkills(cls: HeroClass): Skill[] {
  return classSkills[cls].filter((skill) => !skill.passive);
}

function validActiveSkill(cls: HeroClass, value: unknown): value is string {
  const skill = typeof value === "string" ? skillById(value) : undefined;
  return Boolean(skill && skill.cls === cls && !skill.passive);
}

function isHeroClass(value: unknown): value is HeroClass {
  return typeof value === "string" && heroClasses.includes(value as HeroClass);
}

function skillRank(id: string, preferred: string[]): number {
  const index = preferred.indexOf(id);
  return index >= 0 ? index : preferred.length + 1;
}
