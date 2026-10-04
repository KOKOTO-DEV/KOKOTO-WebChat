# Profiles, Presence & Blocking

> **Feature location:** Profile / User settings

[Documentation home](README.md)

## How to use

- Open profiles from user names. Your own profile controls display information and visible status.
- Compact lists show one representative presence; profile view can show Game and Web separately.
- Blocking is personal/account based and hides blocked content and typing activity. A block is keyed to the underlying Minecraft UUID, so the same account is blocked across every Relay server rather than separately per server. KWC-delivered game chat also respects the same block list; on Bukkit/Paper, native player-chat recipients are filtered as well.

### More detail

### Account Linking and Login

### 10.1 Link a Minecraft Account

Generate a link code in the web UI, then run in-game:

```text
/kchat auth <code>
```

Permission:

```text
kwc.auth
```

Related settings:

```yaml
auth:
  enabled: true
  link-code-length: 6
  link-code-expire-seconds: 180
  link-code-cooldown-seconds: 3
  link-code-max-per-minute: 10
```

### 10.2 Password Login

Set a web password in-game:

```text
/kchat password <newPassword>
/kchat status
```

```yaml
auth:
  password-login: true
  remember-session-days: 30
```

Passwords are stored as hashes, but HTTP login traffic is not encrypted. Use HTTPS for public deployments.

### 10.3 Roles

Available roles:

- `USER`
- `MODERATOR`
- `ADMIN`
- Unauthenticated guest access

Permission-based automatic administrator role:

```yaml
auth:
  auto-admin-from-permission: true
  admin-permission: "kwc.admin"
```

### 10.4 Local Administrator Accounts

Local web administrator accounts can exist without a linked Minecraft UUID.

```yaml
admin:
  allow-local-admin-accounts: true
```

Commands:

```text
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
```

### 10.5 Session Management

```text
/kchat sessions
/kchat revoke <username>
```

`revoke` removes active sessions and notifies connected browser clients that authentication expired.

### Login and Connection Security

```yaml
security:
  login-fail-limit: 5
  login-fail-window-seconds: 300
  login-lock-seconds: 600
  max-sse-connections-per-ip: 10
  max-sse-connections-total: 500
```

These settings provide temporary login lockout and per-IP/total SSE connection limits. A value of `0` disables the corresponding limit.

Optional administrator login IP restriction:

```yaml
admin:
  allow-admin-login-from: []
```

An empty list allows all addresses. Public administrator accounts should use HTTPS and strong passwords.

### Guest Chat and Captcha

```yaml
guest:
  enabled: true
  allow-custom-name: true
  name-prefix: "Guest-"
  cooldown-seconds: 6
  max-messages-per-minute: 50
  block-player-name-spoofing: true
```

`block-player-name-spoofing` prevents guests from using known player names. Add protected administrative names to `blocked-names`.

Captcha:

```yaml
captcha:
  mode: "math"
  math-complexity: "normal"
  expire-seconds: 120
  require-on-each-message: false
  pass-valid-minutes: 120
```

`captcha.math-complexity` applies whenever math is selected (including `mixed`): `easy` = single-digit addition/subtraction, `normal` = moderate addition/subtraction/multiplication, `hard` = larger operands plus exact-integer division. The text-code prompt is localized by the selected KWC language.

`captcha.mode` supports four built-in modes and does not require an external CAPTCHA provider:

- `off`: disable guest CAPTCHA.
- `math`: an arithmetic expression shown directly as `a op b = ?` without a `Solve:` prefix.
- `text`: a short case-insensitive code using an ambiguity-reduced letter/number alphabet.
- `mixed`: randomly issue either a math or text challenge.

`expire-seconds` keeps its existing semantics, including immediate/effectively expired challenges when configured as `0` or a negative value. `require-on-each-message` and `pass-valid-minutes` continue to control whether a successful challenge can be reused.

Account/profile moderation in 5.3.0 is intentionally separate from guest/IP mute. ADMIN can apply per-account chat/upload restrictions and remove custom profile images; moderator accounts receive only individually delegated moderation capabilities. Personal user blocks are available to every signed-in role and affect only the blocking user's view/notifications.

Guest/IP moderation commands:

```text
/kchat guest mute guest <name> [minutes] [reason]
/kchat guest mute ip <address> [minutes] [reason]
/kchat guest unmute guest <name>
/kchat guest unmute ip <address>
/kchat guest list
```

### Player Names, Hover Text, and Click Actions

```yaml
player-display:
  mode: "name"
  strip-colors: true
```

Modes:

- `name`: Minecraft account name
- `display-name`: server display name
- `custom-name`: stored custom display name

Optional hover information for linked web senders in Minecraft:

```yaml
chat:
  game-name-hover:
    enabled: false
    text: "&f{real}"
```

Placeholders:

- `{display}`
- `{real}`
- `{uuid}`
- `{source}`

Name click actions:

- Local game player: `/w <realName> `
- Web sender: `/kchat dm <realName> `
- Remote-server game sender: `/kchat dm <realName>@<server-id> `

## Settings / operation

The most relevant top-level configuration areas are:

- `player-display`
- `guest`
- `auth`
- `security`
- `ui.user-profiles`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- Identity uses stable account/player UUIDs; display names are presentation metadata.
- Invisible/offline must hide underlying Game/Web presence from other users. Personal blocking is separate from admin restrictions.

Identity is UUID/account based. Display names are presentation metadata. Presence combines Game/Web state but Invisible hides underlying state from others. Personal blocks suppress message/typing presentation without changing another user’s server account.

## Troubleshooting

- After a rename, compare UUID/account identity rather than visible name.
- If invisible presence leaks, check every compact list/profile surface.

---

← [Search, Replies & Pins](06-search-replies-pins.md) · [Documentation home](README.md) · [Reactions & Emoji](08-reactions-emojis.md) →
