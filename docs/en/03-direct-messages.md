# Direct Messages

> **Feature location:** DM button → conversation

[Documentation home](README.md)

## How to use

- Open **Messages** for one-to-one conversations.
- DM supports search, replies, reactions, uploads, read state, typing indicators and Jump to latest.
- Users can delete only DM messages they sent; DM has no pinning.

### More detail

### Direct Messages

In Minecraft, DM history/live notifications are interactive: click the DM participant name to place the existing `/kchat dm <player> ` command in the input box, and click the message body to place `/kchat reply dm-<internal-id> `. The internal ID is server-side only; KWC verifies that the player is actually a participant before sending. URL portions keep their normal open-URL action. When the stored DM is a Reply, live receive/send echo and history use the same configured `reply.game-preview` / `reply.game-prefix` presentation as public chat. A DM sent from the Web is also echoed to the linked sender's Minecraft chat when that player is online.

On the Web, selecting Reply on a DM stores a real relationship to the original message. KWC validates that the target is in the same thread, stores a canonical sender/preview snapshot, displays the reference, and can jump to the local original. The metadata survives restart. Cross-server replies use a stable relay message ID instead of another server’s local numeric database ID.


DM is disabled by default.

A small retention badge appears beside each DM and in the open conversation header. `30` means a 30-day age limit, `∞` means no age limit, and `30 −` means this conversation is exempt from **time-based** cleanup. Hover or tap for details; a message-count cap may still apply. The administrator can disable the display with `direct-message.show-retention-indicator: false`; this affects only the UI, not deletion policy.

```yaml
direct-message:
  enabled: true
  storage: "auto"
  retention-days: 0
  show-retention-indicator: true
  max-messages-per-thread: 0
  max-message-length: 500
  allow-web-send: true
  allow-game-send: true
  capture-game-whispers: true
  notify-on-login: true
  notify-on-message: true
  web-unread-badge: true
  confirm-delete: true
```

Recipients must be known by UUID. In addition to local join and linked-account records, a relayed game or linked-web message with `playerUuid` registers the sender's display name and real Minecraft name in the new-conversation recipient search. This allows a remote-server sender seen in public chat to be found through the normal DM search and sent through the existing DM path. The latest identity is retained in `known-display-names.yml` and remains searchable after restart. Guest and Discord messages without a player UUID are not registered. With `storage: auto`, DM uses JSONL only when public chat storage is JSONL; otherwise it uses SQLite. You may explicitly select `sqlite` or `jsonl`.

In 5.3.0, DM has no message-level **hide for me** operation. A user may delete only a DM they sent; the delete removes it for both participants and clears surviving Reply snapshots that referenced it. `direct-message.confirm-delete` controls the confirmation prompt. Received DMs cannot be deleted by the recipient. Cross-server deletion is acknowledged by the target peer before the origin copy is removed.

Game commands:

```text
/kchat dm
/kchat dm list [pageSize]
/kchat dm unread [pageSize]
/kchat dm list next
/kchat dm list prev
/kchat dm <player> <message>
/kchat dm read <player> [pageSize]
/kchat dm next
/kchat dm prev
/kchat dm delete <messageId>
```

Permission:

```text
kwc.dm
```

### 15.1 Capture Minecraft Whispers

When `capture-game-whispers: true`, the following commands are copied into the same KWC DM thread:

```text
/w /msg /tell /whisper /m /pm /message /t
```

KOKOTO WebChat does not replace a normal same-server Minecraft whisper. It records a copy for both sender and recipient. For a remote target, use `name@server-id`; the same aliases are rewritten to `/kchat dm name@server-id <message>` and sent through the signed cross-server DM relay. An unqualified `/kchat dm <name>` resolves only to a player on the current server. `/r` and `/reply` are not intercepted because they contain no target and remain owned by the server's existing whisper plugin.

### 15.2 Delivery and read status

Normal successful delivery is not labeled. `Sending` appears only while a local send request is pending, and `Failed · Retry` appears only when delivery cannot be confirmed. These compact states are displayed beside the message timestamp. Read status is shown beside the timestamp for every DM message: `Unread` means the single recipient has not read the message yet, and `✓` means the recipient has read it. Group chat remains count-based. For cross-server DMs, the recipient server returns the read acknowledgement through the authenticated relay so the same status is reflected on the message origin. The latest acknowledgement is idempotent and is re-sent when the conversation is viewed, allowing a transient relay or HTTP failure to repair on a later view.

## Settings / operation

The most relevant top-level configuration areas are:

- `direct-message`
- `reply`
- `notifications`
- `ui`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- DM uses stable UUID/account identity rather than display names.
- Read positions and notification targets are stored per conversation; Relay can preserve origin identity for remote DMs.

A DM thread is account/UUID based, not display-name based. Read positions, reply metadata, deletion authority, and Relay acknowledgements are validated server-side. Desktop Standalone may detach threads into independent child windows; mobile always uses single-pane presentation.

## Troubleshooting

- Missing thread: check target identity, blocking, retention and Relay reachability.
- Mobile composing follows newest messages only when the user is still at the bottom.


## Administrator-controlled display settings

DM/group retention badges, message deletion and group-leave confirmations, image previews and emoji sizes are controlled in **Admin → Settings** for the whole server. These controls are not individual account preferences; previously saved account overrides are ignored. Personal theme, font and notification preferences remain available.

---

← [Public Chat](02-public-chat.md) · [Documentation home](README.md) · [Group Chat](04-group-chat.md) →
