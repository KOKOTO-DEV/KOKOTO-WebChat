# Moderation & Permissions

> **Feature location:** Admin → Content filter

[Documentation home](README.md)

## How to use

- Admins/moderators manage users from Admin and profile management controls.
- Typical actions: chat/upload restrictions, role changes, message/event moderation, content filters, accounts/sessions.
- Moderator capabilities can be granted individually.

### More detail

### Web Console Command Panel

Disabled by default.

```yaml
commands:
  enabled: false
  allow-all: false
  min-role: "ADMIN"
  show-button: true
  run-from-chat-input: false
  show-when-input-starts-with-slash: true
  require-confirm: true
  max-length: 0
  broadcast-result-to-web-chat: false
```

When `broadcast-result-to-web-chat: true`, the execution notice is posted to public web chat and delivered to online Minecraft players. Existing console/audit logging is unchanged and is not duplicated by this player delivery path.

`allow-all: true` allows arbitrary console commands from a web account and is highly sensitive. Do not enable it without HTTPS, administrator IP restrictions, strong credentials, and a restrictive minimum role. Prefer configured presets.

```yaml
commands:
  presets:
    - id: "day"
      label: "Set day"
      description: "Set the current world time to day."
      command: "time set day"
      confirm: true
```

### Administrator and Moderator Features

Depending on role and configuration, the web administration UI provides:

- Message deletion and public pin/delete action controls
- Pin management
- Guest and IP mutes
- Per-user chat/upload restrictions and custom-profile-image removal
- Per-moderator delegated capability checkboxes
- Session review and revoke
- Custom emoji folder/file management
- Upload and storage usage information
- Private-chat metadata administration
- Server console command panel

```yaml
moderation:
  enabled: true
  allow-web-admin-panel: true
  allow-moderator-message-delete: true
  allow-moderator-guest-mute: true
  default-mute-minutes: 60
```

These five `moderation.*` policy keys are **config.yml-only**. They are intentionally not exposed as editable settings in Web Admin; change them in `config.yml` and reload KWC. They govern whether the web moderation surface is available and what moderators may do.

ADMIN can additionally apply/release per-account chat and upload restrictions and delete custom profile images. Moderator permissions for online-list access, message delete, guest/IP mute, pin management, USER restrictions, and USER profile-image deletion are stored per moderator; the global moderator policy switches remain ceilings. These delegated capabilities never grant administrator role/settings/session powers. Every signed-in role also has its own personal block list, which is not an administrative sanction.

### 28.1 Private-Chat Metadata Super Administrators

```yaml
private-chat-super-admins:
  - "ExactMinecraftName"
  - "00000000-0000-0000-0000-000000000000"
```

The metadata view can show DM/group titles and participants, message counts, approximate storage usage, retention state, locks/exclusions, and the remaining metadata-management actions. The old cleanup-preview counter workflow is not part of 5.3.3.

`direct-message.admin-audit.enabled` is a default-off, read-only DM body-audit switch. It grants content access only to exact accounts also listed in `private-chat-super-admins`. The audit view cannot send, reply, delete messages, or change read state, and each page read is logged as `admin.dm-audit-read`. `group-chat.admin-audit.enabled` remains an independent read-only group-body audit switch.

### 28.2 Audit Log

```yaml
audit:
  enabled: true
  directory: "audit"
```

Administrative actions are appended to dated files under `<KWC data dir>/audit` by default. Audit records are not displayed in the web UI.

## Settings / operation

The most relevant top-level configuration areas are:

- `admin`
- `moderation`
- `content-filter`
- `commands`
- `audit`
- `private-chat-super-admins`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- Final authorization is server-side; hidden/visible UI controls are not the authority.
- KWC global roles are separate from group room roles.

Every privileged action is re-authorized server-side. UI hiding is convenience only. Moderator capability delegation, global roles, room-local group roles, private-chat metadata super-admins, and audit records are separate security concepts.

## Troubleshooting

- Visible button but denied: inspect exact capability and target protection.
- Do not diagnose permissions only from frontend DOM.


## Web settings (5.4.0)

**Admin → Settings** provides pinned count mode (`MESSAGE/TITLE/BOTH/NONE`), DM/group retention badges, confirmation dialogs, image/YouTube/external-media previews, emoji sizes, clipboard uploads, search, web sign-up/login options, and server announcements. Values are validated, written to `config.yml`, and broadcast to connected browser clients. **Pinned count display is ADMIN-only.**

DM/group retention badges, message deletion and group-leave confirmations, image previews and emoji sizes are controlled in **Admin → Settings** for the whole server. These controls are not individual account preferences; previously saved account overrides are ignored. Personal theme, font and notification preferences remain available.

---

← [Events](10-events.md) · [Documentation home](README.md) · [Standalone, Adapters & PiP](12-standalone-adapters.md) →
