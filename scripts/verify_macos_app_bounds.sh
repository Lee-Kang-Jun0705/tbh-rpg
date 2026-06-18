#!/usr/bin/env bash
set -euo pipefail

app="${1:-/Applications/tbh-rpg.app}"
exe="$app/Contents/MacOS/tbh-rpg"
[[ -x "$exe" ]] || { echo "APP_DOCK_BOUNDS_FAIL missing_exe=$exe"; exit 1; }

pid="$(pgrep -n -f "$exe" || true)"
if [[ -z "$pid" ]]; then
  open -n "$app"
  sleep 2
  pid="$(pgrep -n -f "$exe" || true)"
fi
[[ -n "$pid" ]] || { echo "APP_DOCK_BOUNDS_FAIL no_process"; exit 1; }

screen="$(swift - 2>/dev/null <<'SWIFT'
import AppKit
let s = NSScreen.screens[0], f = s.frame, v = s.visibleFrame
print("\(Int(f.height)) \(Int(v.origin.x)) \(Int(v.width))")
SWIFT
)"
read -r frame_h visible_x visible_w <<<"$screen"

bounds="$(TBH_PID="$pid" swift - 2>/dev/null <<'SWIFT'
import AppKit
let pid = Int32(ProcessInfo.processInfo.environment["TBH_PID"] ?? "") ?? -1
let opts = CGWindowListOption(arrayLiteral: .optionOnScreenOnly, .excludeDesktopElements)
let windows = CGWindowListCopyWindowInfo(opts, kCGNullWindowID) as? [[String: Any]] ?? []
func num(_ map: [String: Any], _ key: String) -> Int {
  Int((map[key] as? NSNumber)?.doubleValue ?? -1)
}
let matches = windows.compactMap { win -> (x: Int, y: Int, w: Int, h: Int)? in
  guard (win[kCGWindowOwnerPID as String] as? NSNumber)?.int32Value == pid,
        let b = win[kCGWindowBounds as String] as? [String: Any] else { return nil }
  return (num(b, "X"), num(b, "Y"), num(b, "Width"), num(b, "Height"))
}
guard let best = matches.max(by: { $0.w < $1.w }) else { exit(1) }
print("\(best.x) \(best.y) \(best.w) \(best.h)")
SWIFT
)"
[[ -n "$bounds" ]] || { echo "APP_DOCK_BOUNDS_FAIL no_window pid=$pid"; exit 1; }
read -r x y w h <<<"$bounds"

bottom_gap=$((frame_h - y - h))
if [[ "$x" == "$visible_x" && "$w" == "$visible_w" && "$h" == "260" && "$bottom_gap" == "0" ]]; then
  echo "APP_DOCK_BOUNDS_PASS pid=$pid x=$x y=$y w=$w h=$h bottom_gap=$bottom_gap"
else
  echo "APP_DOCK_BOUNDS_FAIL pid=$pid x=$x y=$y w=$w h=$h expected_x=$visible_x expected_w=$visible_w bottom_gap=$bottom_gap"
  exit 1
fi
