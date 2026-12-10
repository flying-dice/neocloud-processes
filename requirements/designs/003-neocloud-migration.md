---
type: design
---

# Processes NeoCloud migration

![Approved Processes design on iPhone and iPad](images/approved-os27.png)

This is the Processes comparison from the [approved OS 27 design packet](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md). [Product owner approval](https://flying-dice.atlassian.net/browse/NEOC-580)

## Operator-scoped implementation

The Processes pane lists readings from the provider’s configured scope. The inspector follows a stable boot, PID and start-time identity. Terminate and Force Terminate are available for a currently managed identity, and each action names the process and PID in a confirmation. The provider checks the identity and allowlist again before sending the selected signal. These are authenticated browser operations offered to the person using the app.

This Machine reports the supplied facts. CPU ticks are cumulative, and the qualified provider supplies neither CPU utilization nor a conversion frequency. It supplies process names, state, resident memory, thread count and start ticks instead of detailed metadata such as a command line. Processor utilization, swap, disks and network rates show an unavailable state. [Qualified provider and evidence](https://github.com/flying-dice/neoc/blob/a264252bce240837f90d8659fe4fde220c70957c/spec/neocloud/a7-host/README.md)

Missing or interrupted provider readings have a retry action. When there is a last usable reading, it remains on screen with a warning and ending is disabled until the next good reading. With valid app access, a missing provider returns HTTP 503 and the code `process-provider-unavailable`.

## Fleet web implementation

The pinned UIKit Lit bundle supplies Fleet’s window and Phosphor symbols. The web layout follows the approved process list and inspector arrangement, including the full-width phone stack, collapsible sidebar and independent light and dark appearance. The scoped provider implementation supplies the data shown in the approved layouts.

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
