# Processes browser acceptance

Chromium and WebKit exercise keyboard and touch input against the public files
from the sealed Processes release. An in-memory API fixture mirrors the qualified
scoped provider's read and ending responses. Its PIDs exist only in fixture records.
One case serves the approved design's processes from a fixture provider that reads the
whole machine with CPU percentages, users, virtual memory, running time, executable,
command line and machine-wide swap, disk and network figures (`ScopedHost(design=True)`),
so the states blocked on the platform (NEOC-614) are built and checked before the live
provider offers them. The qualified provider reports none of these fields.
The NeoCloud host acceptance independently verifies the deployed provider.

Pass the extracted public directory from the Linux Processes release. To create an
archive locally on Linux, use the packaging CLI pinned in the release workflow.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
scratch="$(mktemp -d)"
python3 scripts/package_sealed.py v0.0.0-ci "$scratch" --neoc /path/to/neoc
tar -xf "$scratch/processes-0.0.0-ci-linux_x64.app.ntar" -C "$scratch"
python3 -m venv "$scratch/venv"
"$scratch/venv/bin/python" -m pip install -r tests/browser/requirements.txt
"$scratch/venv/bin/python" -m playwright install chromium webkit
"$scratch/venv/bin/python" -B tests/browser/check_processes.py --browser chromium --public-dir "$scratch/public"
"$scratch/venv/bin/python" -B tests/browser/check_processes.py --browser webkit --public-dir "$scratch/public"
```
