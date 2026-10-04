# Events

> **Feature location:** Events → Create

[Documentation home](README.md)

## How to use

KWC Events are chat-native participation panels that work from both WebChat and `/kchat game`. Four event types are available:

- **First come** — the winner count is the capacity. When every slot fills, the event closes and completes immediately. A participant may cancel only while the event is still open; cancelling frees the slot.
- **Lottery** — participant capacity and winner count are separate. Participants may withdraw while registration is open/ready and before the draw/final result.
- **Poll** — supports single-choice or multi-choice voting. Multi-choice polls may set a per-voter maximum (`0` = unlimited). When **Allow vote cancellation** is enabled (default), a voter may fully withdraw the current vote before close and vote again later.
- **Recruitment** — uses operator-defined role names, per-role capacities, accepted members and waiting queues. It can allow one active role or applications to several roles, and can use single-confirmation or multiple-confirmation behavior.

The Web panel separates viewing from actions: use the detail/view control for the full event, and the relevant Join, Vote, Change, Cancel, Apply, or Withdraw action for participation. Minecraft users can list and inspect events with `/kchat game list` and `/kchat game status [eventId]` and then use the matching action command.

Automatic completion may be driven by the event's natural capacity rule, a configured unique-response target, and/or an absolute end date/time. If more than one enabled condition applies, the first one reached finalizes the event once.

## Settings / operation

Event creation and management are available only to accounts/players with the required event-management permission. Important operational choices are:

- **Announcement scope** — when an Event-capable Relay topology is configured, a new event may be announced through Relay or kept local. Without such a peer, KWC keeps it local and hides the unnecessary scope choice.
- **First come** — capacity is always identical to winner count; there is no separate participant-capacity field.
- **Lottery** — participant capacity and winner count are configured independently; optional capacity-triggered auto-finalization may be used.
- **Poll** — choose single/multi-select, optional maximum selections, vote-cancellation policy, and optional unique-response auto-end target.
- **Recruitment** — define roles and capacities, whether multiple-role application is allowed, and the confirmation policy.
- **Time** — an absolute end date/time can be combined with the applicable capacity/response rule.

Relevant configuration/operation areas include Event permissions/delegation, `server-relay.sources.event`, and notification policy. Live-editable values should be changed from Web Admin Settings when exposed there; deployment/startup values remain in `config.yml`.

Common game-side management commands are under `/kchat game create`, `/kchat game autoend`, `/kchat game scope`, and the finish/draw/close/delete actions. Use tab completion for the event-type-specific arguments.

## How it works

Event state is server-authoritative and persisted. WebChat and Minecraft commands operate on the same event object rather than maintaining presentation-specific copies.

- The event's origin server remains authoritative for management and finalization.
- Relay distributes eligible event announcements/state/actions and routes a remote action back to the origin instead of substituting a local event.
- Automatic-end evaluation runs on the server, so a browser does not need to remain open.
- Unique-response auto-end counts voters/responders, not the number of selected poll choices.
- First-come completion is final once capacity auto-completes it; a later cancellation request does not reopen the completed result.
- Recruitment queue promotion/rebalancing is role-aware and preserves unrelated applications where the selected policy allows them.

## Troubleshooting

- **An action button/command is missing:** check the event type, current status, the caller's permission, and whether the event is owned by another Relay server.
- **First come cannot be cancelled:** it has probably already filled and completed. Cancellation is only valid while open.
- **Lottery cannot be withdrawn:** drawing/finalization has already started or finished.
- **Poll cancel is rejected:** verify **Allow vote cancellation** was enabled for that poll and the poll is still open.
- **Recruitment application behaves differently than expected:** check multiple-role application and single/multiple confirmation settings.
- **Relay scope is unavailable:** KWC hides it when no configured Event-capable Relay peer exists.
- **Automatic end did not trigger:** verify the selected condition is enabled and that the target means what the event type expects (unique responders for Poll, accepted role capacity for Recruitment, etc.).

---

← [File Uploads & Media](09-file-uploads.md) · [Documentation home](README.md) · [Moderation & Permissions](11-moderation-permissions.md) →
