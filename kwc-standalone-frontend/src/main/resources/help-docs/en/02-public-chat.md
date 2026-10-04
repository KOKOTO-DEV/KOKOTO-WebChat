# Public Chat

> **Feature location:** Public Chat

[Documentation home](README.md)

## How to use

- Read/send public messages from the main panel.
- Use reply, @mention, reactions, search, uploads, pins and Jump to latest from the same surface.
- Guest visibility and sending follow server policy.

### More detail

### Web UI Basics

Main interface areas include:

- Public message list
- Message composer
- Login and logout controls
- DM and group-chat menus
- Search
- Pinned messages
- Emoji picker
- File upload
- Notification settings
- Moderation and administration panels

Since 5.0.0, signed-in users can save visual preferences as multiple KWC account profiles, while guests keep browser-local presets. Window position/size, minimized state, the selected profile ID, and Web Push registration remain in localStorage/device storage. Signed-in notification types and keyword alerts are account-level rather than browser-specific. The signed-in notification inbox is account-wide, so recent items, read/unread state, clear operations, and badge count stay aligned across PC and mobile browsers.

Default UI settings:

```yaml
ui:
  language: "en-US"
  language-fallback: "en-US"
  time-zone: "local"
  theme: "system"
  opacity: 0.92
  resizable: true
  remember-window-size: true
```

Supported languages:

- `en-US`
- `ko-KR`
- `ja-JP`
- `zh-CN`

Supported themes:

- `system`
- `dark`
- `light`
- `high-contrast`

### Public Chat

### 8.1 Game to Web

```yaml
chat:
  broadcast-ingame-chat-to-web: true
```

Normal Minecraft chat is published to the public web chat. Sender names follow `player-display.mode`.

### 8.2 Web to Game

```yaml
chat:
  send-web-chat-to-game: true
  web-user-to-game-format: "[Web] {player}: {message}"
  web-guest-to-game-format: "[Web Guest] {guest}: {message}"
  web-admin-to-game-format: "[Web Admin] {player}: {message}"
```

Legacy `&` colors are translated only in configured format templates. User message text is not arbitrarily color-translated.

### 8.3 Web to Web

```yaml
chat:
  broadcast-web-chat-to-web: true
```

A public web message is pushed to other connected browser clients through SSE.

### 8.4 Message Length

```yaml
chat:
  max-message-length: 120
  max-url-message-length: 2048
```

Normal text and URL-oriented messages can use different limits. `0` means unlimited.


### 8.5 Message Tokens

KOKOTO WebChat can replace administrator-configured `:alias:` tokens before messages are stored or relayed. The built-in alias names are English-only defaults, but aliases can be replaced or extended in any language.

Default controls:

- `:enter:`, `:newline:`, `:nextline:`, `:linebreak:`, `:br:` → one new line
- `:blankline:`, `:emptyline:`, `:paragraphbreak:` → one empty line
- `:tab:`, `:indent:` → configurable spaces (4 by default)

Unknown tokens are left unchanged, so ImageEmojis/custom emoji tokens continue to work. Backslash escape forms such as `:\n:` are not supported. Printable custom replacements can also be configured, for example `:separator:` → `────────────`.

For Minecraft output, ordinary CR/LF characters still follow the existing one-line flattening behavior. Only line breaks produced by configured `newline` / `blank-line` aliases are carried through that sanitizer and emitted as explicit Minecraft chat lines at final delivery, so `:enter:` works without changing the treatment of arbitrary pasted newlines. For server-relayed game output, the receiving KOKOTO WebChat server must also have the same 4.7.0 token-line delivery support; an older receiver flattens the normal relayed LF.

YAML list settings accept both inline (`aliases: [bullet, arrow]`) and block (`aliases:` followed by `- bullet`) forms. Use normal ASCII spaces for indentation; tabs and full-width spaces are invalid. A malformed edit is rejected by `/kchat reload` before live services are stopped, so the previous running configuration and UI language remain active.

```yaml
message-tokens:
  enabled: true
  max-replacements-per-message: 24
  newline:
    aliases: [enter, newline, nextline, linebreak, br]
  blank-line:
    aliases: [blankline, emptyline, paragraphbreak]
  tab:
    aliases: [tab, indent]
    spaces: 4
  custom: {}
```

The server-side processor is shared by normal chat, direct messages, group chat, supported Minecraft command/chat paths, and relayed messages, so the stored/relayed content contains the resolved line breaks or printable replacement text.

## Settings / operation

The most relevant top-level configuration areas are:

- `chat`
- `message-tokens`
- `reply`
- `pinned`
- `search`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- History/actions use HTTP APIs and live delivery uses SSE.
- The browser virtualizes history and preserves the current message anchor while loading history or handling mobile keyboard changes.

The server is authoritative for accepted public messages. Game, Web, and eligible Relay input are normalized into one stored message model, then SSE fans updates to browsers. Virtual scrolling keeps large history efficient.

## Troubleshooting

- No live messages: check SSE and reverse-proxy buffering.
- Unexpected jumps: verify page/API build parity and retest without browser extensions.

---

← [Installation & First Start](01-installation.md) · [Documentation home](README.md) · [Direct Messages](03-direct-messages.md) →
