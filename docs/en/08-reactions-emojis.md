# Reactions & Emoji

[Documentation home](README.md)

## How to use

- React from message action buttons.
- Emoji/reaction pickers support search, recent items and favorites.
- Custom emoji use canonical tokens and can animate in the web UI.

### More detail

### Custom Emoji

```yaml
emoji:
  enabled: true
  show-button: true
  directory: "emojis"
  max-file-size-kb: 512
  max-total-size-mb: 64
  render-size-px: 32
  picker-size-px: 44
  message-token-limit: 12
  token-format: "short"
```

File layout:

```text
<KWC data dir>/emojis/default/wave.png
<KWC data dir>/emojis/reaction/happy.gif
```

Tokens:

```text
:default/wave:
:reaction/happy:
:emoji:default/wave:
```

`token-format: short` inserts `:pack/name:`. `legacy` inserts `:emoji:pack/name:`. Both formats are accepted for parsing.

Administrators can create folders, select **multiple PNG/JPG/JPEG/GIF/WEBP files in one picker operation**, upload them immediately through the same validated per-file upload path used by normal chat uploads, rename items, and delete items from the web emoji manager. Multi-file uploads run sequentially and keep the existing per-file validation, storage accounting, unique-name allocation, audit logging, and PNG-sidecar generation. Renaming a file or pack can break rendering of historical messages that contain the old token.

### 21.1 In-Game Emoji Handling

Default:

```yaml
emoji:
  game-link:
    enabled: false
```

This preserves tokens for ImageEmojis-Bero or another game-side renderer.

KWC conversion mode:

```yaml
emoji:
  game-link:
    enabled: true
    mode: "link"
    label-format: ":{id}:"
    max-links-per-message: 4
```

Modes:

- `preserve`: keep the token
- `label`: output only a configured label
- `link`: output a label plus a short image URL

### ImageEmojis-Bero 1.9.x Integration

Recommended ImageEmojis-Bero settings:

```yaml
emojisFolder: "/KOKOTO-WebChat/emojis"
templateFormat: ":<emoji>:"
replaceInCommands: true
```

Player permission:

```text
imageemojis.use
```

`replaceInCommands: true` is required for token conversion inside `/kchat reply`, `/kchat dm`, and `/kchat group`.

In a relay deployment, every server must have matching pack and file names. KOKOTO WebChat preserves canonical tokens in web history and relay payloads, then uses the receiving server's runtime token-to-glyph map for Minecraft output.

Recommended refresh order after emoji changes:

```text
/emojis reload
/emojis update
```

Reconnect if the resource pack must be refreshed. See `08-reactions-emojis.md` for full details.

## Settings / operation

The most relevant top-level configuration areas are:

- `emoji`
- `notifications.notify-reactions`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- The server is authoritative for emoji IDs, metadata, permissions and reaction state.
- Relay preserves canonical tokens instead of browser-specific markup.

Reaction mutations are authorized by the message authority/origin. Custom emoji IDs and metadata are server-side; picker search/favorites are presentation/account preferences. Relay transports eligible reaction changes without making the receiving peer authoritative.

## Troubleshooting

- Missing emoji: check catalog/permissions/file limits/public URL.
- Raw token in game: check game-side emoji integration.

Replacing an emoji under the same name: administrator deletion removes the source file and its PNG sidecar. Image URLs include a content revision, so a different image receives a new URL even when its name and file size are unchanged. Open chat/reaction images update with the catalog. After installing this fix, reload the page. Files replaced directly outside the admin UI still require a server reload/restart to refresh the catalog.

Large emoji folders use a fixed scroll-height canvas so updating visible rows does not shift the mobile scroll position.

---

← [Profiles, Presence & Blocking](07-profiles-presence-blocking.md) · [Documentation home](README.md) · [File Uploads & Media](09-file-uploads.md) →
