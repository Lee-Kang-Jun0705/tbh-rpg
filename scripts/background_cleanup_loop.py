from __future__ import annotations

import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
MAX_PASSES = 3
GENERATE = [sys.executable, str(ROOT / "scripts/generate_background_chroma.py")]
REFINE = [sys.executable, str(ROOT / "scripts/refine_background_alpha.py")]
AUDIT = [sys.executable, str(ROOT / "scripts/audit_background_alpha.py")]


def run_step(cmd: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(cmd, cwd=ROOT, text=True, capture_output=True, check=False)


def print_result(label: str, result: subprocess.CompletedProcess[str]) -> None:
    print(f"\n[{label}] exit={result.returncode}")
    if result.stdout:
        print(result.stdout.rstrip())
    if result.stderr:
        print(result.stderr.rstrip(), file=sys.stderr)


def main() -> None:
    last_audit: subprocess.CompletedProcess[str] | None = None
    for attempt in range(1, MAX_PASSES + 1):
        generate = run_step(GENERATE)
        print_result(f"generate {attempt}", generate)
        if generate.returncode != 0:
            raise SystemExit(generate.returncode)
        refine = run_step(REFINE)
        print_result(f"refine {attempt}", refine)
        if refine.returncode != 0:
            raise SystemExit(refine.returncode)
        last_audit = run_step(AUDIT)
        print_result(f"audit {attempt}", last_audit)
        if last_audit.returncode == 0:
            print(f"BACKGROUND_LOOP_PASS attempts={attempt}")
            return
    raise SystemExit(last_audit.returncode if last_audit else 1)


if __name__ == "__main__":
    main()
