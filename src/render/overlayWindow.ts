export function setOverlayInteractive(active: boolean): void {
  if (!("__TAURI_INTERNALS__" in window)) return;
  void import("@tauri-apps/api/core")
    .then(({ invoke }) => invoke("set_overlay_interactive", { active }))
    .catch(() => undefined);
}
