---
type: design
---

# Processes NeoCloud migration

![Approved Processes design on iPhone and iPad](images/approved-os27.png)

This is the Processes comparison from the [approved OS 27 design packet](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md). [Product owner approval](https://flying-dice.atlassian.net/browse/NEOC-580)

## Process and machine reading states

The Processes and This Machine views show an explicit missing-provider state and retry. There are no synthetic readings, exposed agent operations or termination controls while measurements are unavailable.

GET /api/processes and GET /api/machine return 503 with process-provider-unavailable.

## Host dependency

The local NeoCloud node at port 8080 reported no native modules in GET /api/platform and no configured adapters in GET /api/adapters. NeoCloud restricts host capabilities to operator-installed and granted native modules. The current Luau adapter port is for telemetry. [NeoCloud runtime and native modules](https://github.com/flying-dice/neoc/blob/ff2d67937474ae9700c2d4281f2576a8644ac9a5/crates/neocloud/README.md#native-modules)

**Missing functionality.** Process and machine readings, process selection and identity, replacing or retaining a live reading, and both confirmed termination operations.

**Provider requirements.** An operator-installed and granted provider for per-node machine and process snapshots. It must retain a process identity beyond its PID and distinguish an ordinary termination request from force termination. Restrict process controls to the selected host and approved local identity. Expose no agent or arbitrary execution API.

The approved pictures show an operational host. Compare that state at matched iPhone and iPad viewports after the provider is available. The current browser state has separate recovery behavior.

## Framework7 implementation

Use Framework7 9.4.0 in its iOS theme. [Segmented](https://framework7.io/docs/segmented) switches between Processes and This Machine, and [Buttons](https://framework7.io/docs/button) and [Cards](https://framework7.io/docs/cards) present recovery.

## Verification

A scratch NeoCloud deployment and browser verified the missing-provider status and retry for Processes and This Machine. The test used iPhone and iPad viewport dimensions and checked the API returns 503 rather than a fabricated reading.

## Related

- [Product requirements](../index.md)
- [Applicable story](../stories/013-keep-working-when-a-reading-fails.md)
