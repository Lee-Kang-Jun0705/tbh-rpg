import { describe, expect, it } from "vitest";
import { localeKey, normalizeLocale, readLocale, supportedLocales, t, writeLocale } from "../src/render/i18n";
import { memoryStore } from "./support";

describe("ui localization", () => {
  it("matches the Steam language count and keeps ids unique", () => {
    const ids = supportedLocales.map((locale) => locale.id);
    expect(ids).toHaveLength(16);
    expect(new Set(ids).size).toBe(16);
    expect(ids).toContain("ko");
    expect(ids).toContain("en");
  });

  it("normalizes unknown locales to Korean", () => {
    expect(normalizeLocale("ja")).toBe("ja");
    expect(normalizeLocale("missing")).toBe("ko");
  });

  it("persists and reads the selected locale", () => {
    const store = memoryStore({});
    expect(writeLocale(store, "en")).toBe("en");
    expect(readLocale(store)).toBe("en");
    expect(store.getItem(localeKey)).toBe("en");
  });

  it("translates visible settings copy", () => {
    expect(t("settings", "en")).toBe("Settings");
    expect(t("settings", "ja")).toBe("設定");
    expect(t("language", "ko")).toBe("언어");
  });
});
