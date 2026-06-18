import { describe, expect, it } from "vitest";
import { acceptConsent, consentKey, consentVersion, hasCurrentConsent, readConsent } from "../src/render/consent";
import { memoryStore } from "./support";

describe("consent gate", () => {
  it("accepts and reads the current local-only consent version", () => {
    const store = memoryStore({});
    const record = acceptConsent(store, new Date("2026-06-16T00:00:00.000Z"));
    expect(record.version).toBe(consentVersion);
    expect(readConsent(store)?.acceptedAt).toBe("2026-06-16T00:00:00.000Z");
    expect(hasCurrentConsent(store)).toBe(true);
  });

  it("rejects stale, remote, or malformed consent records", () => {
    expect(hasCurrentConsent(memoryStore({ [consentKey]: "{" }))).toBe(false);
    expect(hasCurrentConsent(memoryStore({ [consentKey]: JSON.stringify({ version: 1, acceptedAt: "old", localOnly: true }) }))).toBe(false);
    expect(hasCurrentConsent(memoryStore({ [consentKey]: JSON.stringify({ version: consentVersion, acceptedAt: "now" }) }))).toBe(false);
  });
});
