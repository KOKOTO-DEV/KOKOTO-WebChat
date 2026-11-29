# Group Chat

> **Feature location:** Group button → room

[Documentation home](README.md)

## How to use

- Open **Group chats** to create/join rooms and talk with multiple members.
- Search, replies, reactions, uploads, pins, read counts and typing are room-local.
- Room roles are owner/admin/member and are separate from KWC global roles.

### More detail

### Group Chat

In Minecraft, group messages are interactive: click the group/sender area to place the existing `/kchat group <room> ` command in the input box, and click the message body to prepare a private reply target for that group message. KWC re-checks current group membership before sending, and URL portions keep their open-URL action. Reply-bearing group messages use the same configured `reply.game-preview` / `reply.game-prefix` presentation as public chat for live receive/send echo and history.

On the Web, group Reply is stored as metadata as well. KWC only accepts a target from the same room while the sender is a current member, derives the sender/preview from the stored original, preserves it across restart, and lets the browser jump to the local original when available.

Each room has a **member join/leave notices** option in Room settings. When enabled, actual membership changes are persisted as `member_join` / `member_leave` events and are visible in group history and as live game notices to online members. Joining or accepting an invite creates an entry event; leaving, being kicked, or being banned creates an exit event. Closing the group-chat window, switching rooms, or hiding a room does **not** leave the room and creates no exit event. These membership events are informational and cannot be used as Reply targets.


A small retention badge appears beside each group room and in the room header. `30` means 30-day retention, `∞` means no age limit, and `30 −` means exempt from **time-based** cleanup (the message-count cap can still apply). Hover or tap to read the explanation. Hide it with `group-chat.show-retention-indicator: false` without changing cleanup behavior.

```yaml
group-chat:
  enabled: true
  allow-web-send: true
  allow-public-rooms: true
  allow-room-passwords: true
  retention-days: 30
  show-retention-indicator: true
  max-messages-per-room: 1000
  max-message-length: 500
  max-rooms-per-user: 20
  max-members-per-room: 50
  max-room-name-length: 32
  invite-expire-hours: 72
  sqlite-file: "group-messages.db"
```

Web features include public/private room creation, optional room passwords stored as PBKDF2 hashes, invites, accept/reject, leave, hide/restore, room settings, unread tracking, room-local owner/admin/member roles, room pinned messages, real room-wide message deletion, member kick/block/unblock, and ownership transfer.

Every group message shows its recipient read state. The number is the count of current room members who were already members when the message was sent and have not yet read it; the message sender is not a recipient. When the unread-recipient count reaches zero, the number changes to `✓`. Normal successful delivery itself is not labeled.

Game commands:

```text
/kchat group
/kchat group list
/kchat group rooms
/kchat group <room|id> <message>
/kchat group send <room|id> <message>
/kchat group read <room|id> [pageSize]
/kchat group next
/kchat group prev
```

Alias:

```text
/kchat gc ...
```

Permission:

```text
kwc.group
```

## Settings / operation

The most relevant top-level configuration areas are:

- `group-chat`
- `reply`
- `pinned`
- `search`
- `notifications`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- Each room stores membership, local roles, read position and notification burst state independently.
- Relay may carry eligible group traffic while room authority stays at the origin.

Each room owns membership, room-local owner/admin/member roles, read positions, pins, and message history. Global KWC roles do not replace room roles. Relay transport does not bypass origin-side membership/authority checks.

## Troubleshooting

- Wrong permissions: distinguish room admin from KWC moderator/admin.
- Ordinary group pushes stop after the per-room burst limit, but unread inbox items continue.

---

← [Direct Messages](03-direct-messages.md) · [Documentation home](README.md) · [Notifications & Web Push](05-notifications.md) →
