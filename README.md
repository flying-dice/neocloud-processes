# NeoCloud Processes

Processes shows the real processes and resource use reported by this node’s operator-configured Linux provider. Search by process name or PID, sort the list, and inspect a process and its in-scope parent and children. This Machine shows the available processor count, load, memory and host facts. Process CPU readings are cumulative ticks. The current provider does not report utilization percentages, command lines, executable paths, swap, disk or network figures.

Terminate asks an operator-managed process to quit. Force Terminate sends the force-stop signal. Both require a separate confirmation that names the process and PID. The provider controls only its configured, controllable children and signals the exact held identity through a pidfd. An observation-only or unrelated process can be inspected when it is in scope.

## Operator configuration

Install the qualified Linux host provider on the same node, under its unprivileged account and bound to loopback. Use the qualified process-tree configuration and explicitly choose which provider-owned child processes can be ended. The provider’s qualified process routes, identity guarantees and test evidence are documented in the NeoCloud host slice. [Qualified host provider](https://github.com/flying-dice/neoc/blob/a264252bce240837f90d8659fe4fde220c70957c/spec/neocloud/a7-host/README.md)

Set these deployment secrets using the NeoCloud control API or its CLI, then load a new app revision so its VM sees the values.

| Secret | Value |
| --- | --- |
| `ADMIN_TOKEN_SHA256` | SHA-256 of the ASCII application access code, which is a 64-character hexadecimal string generated from 32 random bytes. |
| `PROVIDER_URL` | The configured `http://127.0.0.1:<port>` address. |
| `PROVIDER_TOKEN` | The provider’s separate 64-character hexadecimal bearer. |

Approve the manifest grants for `neocloud:http`, `neocloud:env`, `@neoc/http`, `@neoc/hash`, `@neoc/hex`, `@neoc/hmac` and the app registration URI `kv://apps/registry`. The HTTP grant permits outbound HTTP. The app constrains its upstream requests to the operator’s loopback URL, disables redirects and uses fixed provider routes.

Open the app under its trailing-slash mount URL over HTTPS or loopback. Enter the application access code. The code is held in this page’s memory until you lock the app or reload. Use an origin appropriate for the other apps you trust. The provider credential stays with the deployment. If a reading fails, use Retry. When a previous reading exists, the app keeps it visible and suspends ending controls until it can refresh.

## Verification and releases

```sh
python3 -I scripts/check_links.py requirements
python3 -m unittest discover -s tests
npm ci --ignore-scripts
npm run build
node --check app/public/app.js
git diff --exit-code -- app/public/uikit.js app/public/uikit-notices.txt
python3 scripts/package_release.py v0.1.0-fleet.1 dist
python3 scripts/package_sealed.py v0.1.0-fleet.1 dist --neoc /path/to/neoc
```

The sealed Linux archive uses the published neoc CLI for runtime 0.4.0-alpha.2. Install it on a scratch NeoCloud node with the declared permissions before catalog registration. The public `GET /apps/processes/api/health` checks app loading. Process and machine readings and ending requests require the application access code.

[Requirements](requirements/index.md) · [Approved OS 27 design and implementation scope](requirements/designs/003-neocloud-migration.md)
