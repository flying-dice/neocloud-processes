---
type: design
---

# Processes NeoCloud migration

![Approved Processes design on iPhone and iPad](images/approved-os27.png)

This is the Processes comparison from the [approved OS 27 design packet](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md). [Product owner approval](https://flying-dice.atlassian.net/browse/NEOC-580)

## Operator-scoped implementation

The Processes pane lists readings from the provider’s configured scope. The inspector follows a stable boot, PID and start-time identity. Terminate and Force Terminate are available for a currently managed identity, and each action names the process and PID in a confirmation. The provider checks the identity and allowlist again before sending the selected signal. The app accepts confirmations sent by its same-origin browser client.

This Machine reports the supplied facts. CPU ticks are cumulative, and the qualified provider supplies neither CPU utilization nor a conversion frequency. It supplies process names, state, resident memory, thread count and start ticks instead of detailed metadata such as a command line. Processor utilization, swap, disks and network rates show an unavailable state. [Qualified provider and evidence](https://github.com/flying-dice/neoc/blob/a264252bce240837f90d8659fe4fde220c70957c/spec/neocloud/a7-host/README.md)

Missing or interrupted provider readings have a retry action. When there is a last usable reading, it remains on screen with a warning and ending is disabled until the next good reading. With valid app access, a missing provider returns HTTP 503 and the code `process-provider-unavailable`.

## Fleet web implementation

The window is built as a Svelte app on the shared Fleet UI Kit and follows the approved card: the purple accent, tinted process tiles, the CPU and memory columns, the Sort and Refresh glass controls, the state pill, Terminate and Force Terminate capsules under the header, and the Usage, Process Identity and Command groups. Following the [portfolio decisions of 12 December 2026](https://github.com/flying-dice/neocloud-apps/blob/main/design/2026-12-12-portfolio-decisions.md), CPU percentages, user names, virtual memory, running time, executable, command line, a machine-wide reading and processor utilization, swap, disk and network figures are built against a fixture provider that reports those optional fields. The qualified provider reports none of them, so the release keeps CPU ticks, the account UID, the scope note and the unavailable machine readings. The live wiring is tracked in [NEOC-614](https://flying-dice.atlassian.net/browse/NEOC-614).

## Installed app

The iPad captures place the selected process beside its inspector. On iPhone the inspector occupies its own pane. The screenshots use a real reading from an isolated Linux provider.

| Device | Light | Dark |
| --- | --- | --- |
| iPad | [Light window](images/processes-fleet-ipad-light.png) | [Dark window](images/processes-fleet-ipad-dark.png) |
| iPhone | [Light window](images/processes-fleet-iphone-light.png) | [Dark window](images/processes-fleet-iphone-dark.png) |

## Related

- [Product requirements](../index.md)
- [Inspect an operator-scoped NeoCloud node](../stories/017-inspect-a-scoped-neocloud-node.md)
- [Keep working when a reading fails](../stories/013-keep-working-when-a-reading-fails.md)
