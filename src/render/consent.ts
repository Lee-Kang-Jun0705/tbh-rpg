import type { Store } from "../sim/types";
import { readLocale, supportedLocales, t, writeLocale, type Locale } from "./i18n";
import { setOverlayInteractive } from "./overlayWindow";

export const consentKey = "tbh.consent.v2";
export const consentVersion = 2;

export type ConsentRecord = {
  version: number;
  acceptedAt: string;
  localOnly: boolean;
};

export function readConsent(store: Pick<Store, "getItem">): ConsentRecord | null {
  try {
    return parseConsent(store.getItem(consentKey));
  } catch {
    return null;
  }
}

export function hasCurrentConsent(store: Pick<Store, "getItem">): boolean {
  const record = readConsent(store);
  return record?.version === consentVersion && record.localOnly === true;
}

export function acceptConsent(store: Store, now = new Date()): ConsentRecord {
  const record = { version: consentVersion, acceptedAt: now.toISOString(), localOnly: true };
  store.setItem(consentKey, JSON.stringify(record));
  return record;
}

export function mountConsentGate(root: HTMLElement, store: Store, onAccept: () => void): boolean {
  if (hasCurrentConsent(store)) return false;
  const gate = buildGate(store);
  root.appendChild(gate);
  setOverlayInteractive(true);
  bindGate(gate, store, onAccept);
  return true;
}

function parseConsent(raw: string | null): ConsentRecord | null {
  if (!raw) return null;
  const record = JSON.parse(raw) as Partial<ConsentRecord>;
  if (typeof record.version !== "number" || typeof record.acceptedAt !== "string") return null;
  return { version: record.version, acceptedAt: record.acceptedAt, localOnly: record.localOnly === true };
}

function buildGate(store: Store): HTMLElement {
  const gate = document.createElement("section");
  gate.id = "consent-gate";
  gate.setAttribute("aria-label", t("consentTitle", readLocale(store)));
  gate.innerHTML = consentMarkup(store);
  return gate;
}

function bindGate(gate: HTMLElement, store: Store, onAccept: () => void): void {
  bindLocale(gate, store, onAccept);
  gate.querySelector<HTMLButtonElement>("[data-action='consent-accept']")?.addEventListener("click", () => {
    acceptConsent(store);
    gate.remove();
    setOverlayInteractive(false);
    onAccept();
  });
}

function bindLocale(gate: HTMLElement, store: Store, onAccept: () => void): void {
  gate.querySelector<HTMLSelectElement>("[data-locale]")?.addEventListener("change", (event) => {
    const select = event.target instanceof HTMLSelectElement ? event.target : null;
    if (!select) return;
    writeLocale(store, select.value);
    const next = buildGate(store);
    gate.replaceWith(next);
    bindGate(next, store, onAccept);
  });
}

function consentMarkup(store: Store): string {
  const locale = readLocale(store);
  return `
    <div class="consent-copy">
      <strong>${t("consentTitle", locale)}</strong>
      <span>${t("consentLocal", locale)}</span>
      <span>${t("consentSteam", locale)}</span>
    </div>
    ${localeSelect(locale)}
    <div class="consent-points" aria-label="저장 항목">
      <span>${t("consentVersion", locale)}</span>
      <span>${t("consentLocalOnly", locale)}</span>
      <span>${t("consentNoServer", locale)}</span>
    </div>
    <button type="button" data-action="consent-accept">${t("consentAccept", locale)}</button>
  `;
}

function localeSelect(locale: Locale): string {
  const options = supportedLocales.map((item) => `<option value="${item.id}"${item.id === locale ? " selected" : ""}>${item.name}</option>`);
  return `<label class="locale-control"><span>${t("language", locale)}</span><select data-locale>${options.join("")}</select></label>`;
}
