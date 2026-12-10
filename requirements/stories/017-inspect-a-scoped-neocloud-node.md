---
type: story
importance: "Must have"
status: "VERIFIED"
---

# Inspect an operator-scoped NeoCloud node

As a person with access to Processes, I want to inspect the readings available on my NeoCloud node and explicitly confirm any permitted process ending, so that I can work within the operator's host scope.

## Acceptance criteria

- Processes opens the scoped readings directly from its app URL. An unavailable provider shows why readings are unavailable. The app rejects process endings from cross-origin browser requests and only accepts the app's explicit JSON confirmation.
- Processes identifies the reading scope and uses the provider's stable identity for selection. A replacement with the same PID is a different process and cannot inherit a pending ending.
- Rows show the supplied name, PID, account UID, resident memory and CPU ticks. CPU sorting uses the reported cumulative ticks and lower PID as a tie-break. The qualified provider supplies neither the tick frequency nor CPU utilization, so the browser labels the measurement as ticks and does not show a percentage.
- The inspector shows the reported state, UID, resident memory, thread count and identity, and links to parent and children within the returned scope. A parent outside the reading is unavailable. Command line, executable, virtual memory and running time require additional provider fields.
- This Machine shows logical processors, load averages, memory, uptime, kernel, architecture and the boot identifier when supplied. Processor utilization, swap, disks and network rates are explicitly unavailable with the qualified provider.
- An ending is enabled only while a current reading identifies the process as operator-managed. Cancel issues no request. Each confirmation names the selected process and PID, sends the exact identity and the chosen operation, and refreshes the list after completion. The provider remains authoritative about permission, identity and delivery.
- Missing readings offer retry. A failed refresh preserves the last good reading and suspends endings until a successful refresh. Processes registers no dedicated agent operations. Its app HTTP routes apply the same provider scope to any client that can reach them.

## Verification

Verified against an installed release on a scratch NeoCloud node with the qualified Linux provider. Six browser acceptance cases passed in each of Chromium and WebKit. Independent review captured the installed interface on iPad and iPhone in light and dark.

## Related

- [Approved NeoCloud design and implementation scope](../designs/003-neocloud-migration.md)
- [Hold the exact program](../decisions/004-hold-the-exact-program.md)
- [Confirm every ending](../decisions/003-confirm-every-ending.md)
