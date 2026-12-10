---
type: story
importance: "Won't have"
---

# Keep Processes out of the agent tool catalog

This is a constraint the product keeps, not a feature to build, so it is marked Won't have.

As an owner of this machine, I want process management to remain outside the registered agent tools, so that Processes does not introduce an agent integration for inspecting or ending programs.

## Acceptance criteria

- Processes registers no agent tool or dedicated agent HTTP route for listing, inspecting or ending processes.
- The app HTTP routes used by the window are available to any client that can reach them. They do not identify the caller. The provider still determines the visible and controllable processes, and endings require an explicit confirmation request.

## Related

- Design: [Processes window](../designs/001-processes-window.md)
- Decision: [Give agents no access to processes](../decisions/001-no-agent-access-to-processes.md)
