# Search, Replies & Pins

> **Feature location:** Conversation header → Search / Pins

[Documentation home](README.md)

## How to use

- Search retained messages from public, DM or group chat.
- Replies keep a target reference/preview. Public and group chats have pin panels; DM intentionally does not.
- Use Jump to latest while reading older history.

### More detail

### History and Search

SQLite is the recommended storage backend.

```yaml
chat:
  history-storage: "sqlite"
  history-sqlite-file: "history.db"
  history-retention-days: 5
  history-size: 0
  history-page-size: 80
```

Storage modes:

- `sqlite`: recommended for search and long-running servers
- `jsonl`: legacy single-file persistence
- `memory`: history is lost at server restart

`history-retention-days: 0` disables age cleanup. `history-size: 0` disables count cleanup.

Optional one-time JSONL import when the SQLite database is empty:

```yaml
chat:
  history-sqlite-migrate-jsonl: true
```

Search:

```yaml
search:
  enabled: true
  result-limit: 50
```

Search filters include message text, sender, date/time range, source, and whether system/event messages are included. Selecting a result loads surrounding history and jumps to the message. Very large result limits increase database, memory, and response-size costs.

### Public Message Replies

```yaml
reply:
  game-click:
    enabled: true
    local-game-chat: true
  game-command-format: "&8[&dReply&8] &f{player}&7: &f{message}"
  game-preview:
    enabled: true
    format: "&7{sender}: {preview}"
    max-length: 120
  game-prefix:
    enabled: true
    text: "↪ [Reply] "
```

Clicking a non-URL part of a KWC-rendered Minecraft message suggests:

```text
/kchat reply <messageId>
```

Send a reply with:

```text
/kchat reply <messageId> <message>
```

Permission:

```text
kwc.reply
```

`local-game-chat: true` replaces local game chat display with an equivalent clickable component. Disable it if another chat-format plugin must own final rendering. Web-to-game and relay replies continue to work when it is disabled.

URLs keep their open-link action. Only non-URL message parts suggest the reply command.

### Pinned Messages

```yaml
pinned:
  enabled: true
  max-pins: 20
  show-to-logged-out: true
  count-display: MESSAGE
  preserve-uploads: true
```

`pinned.count-display` supports `MESSAGE` (default; "and N more" in the collapsed bar), `TITLE` (total count next to the pinned-message dialog title), `BOTH`, and `NONE`. The dialog title shows the total number, while the bar shows the number after the first visible pin. Applies to public and group chat; direct messages have no pin panel.

Pinned messages are stored separately from normal history and appear in a compact top bar. Referenced uploads are protected from cleanup when `preserve-uploads` is enabled. Moderator/admin pin and delete controls are shown only after the corresponding temporary admin-panel toggle is enabled. In both public chat and group chat, the **pinned by** identity follows the same Display name / Real name mode as ordinary user names. Older public pins that predate structured pinner identity remain readable and use their saved label as a fallback.

## Settings / operation

The most relevant top-level configuration areas are:

- `search`
- `reply`
- `pinned`
- `chat.history`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- Search queries server-retained history, not only the currently rendered DOM.
- Reply metadata stores stable target information and pin order is stored separately from message order.

Search queries stored history; replies keep canonical origin metadata and stable Relay IDs when needed; pins reference stored messages. Jump-to-message and history paging preserve scroll anchors rather than rebuilding the view from scratch.

## Troubleshooting

- No result can mean retention/scope/deletion.
- A missing reply preview can mean the original message is no longer retained.

---

← [Notifications & Web Push](05-notifications.md) · [Documentation home](README.md) · [Profiles, Presence & Blocking](07-profiles-presence-blocking.md) →
