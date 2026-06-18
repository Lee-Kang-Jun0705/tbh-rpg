export const petVisualFamilies: Record<string, string> = {
  bat: "bat",
  slime: "slime",
  ghost: "ghost",
  spider: "spider",
  demon: "demon",
  "supporter-sword": "bat",
  "supporter-butterfly": "bat",
  "supporter-dragon": "demon",
};

export function petMonsterFamily(id?: string): string | undefined {
  return id ? petVisualFamilies[id] : undefined;
}
