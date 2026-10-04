# Reference

[Documentation home](README.md)

## How to use

- Use `/kchat docs [ko|en|ja|zh]` for localized docs. `/kchat wiki` (or `/kchat wiki en`) opens the English Wiki; `/kchat wiki ko|ja|zh` opens the matching localized Docs mirror.
- Other command families cover auth/account, DM/group/reply, `/kchat game`, and admin features when permitted.
- Use this page as a quick index, not the first page to learn a feature.

### More detail

### Complete Command Reference

User commands:

```text
/kchat docs [en|ko|ja|zh]
/kchat wiki [en|ko|ja|zh]
/kchat auth <code>
/kchat password <newPassword>
/kchat status
/kchat dm
/kchat dm list [pageSize]
/kchat dm unread [pageSize]
/kchat dm <player> <message>
/kchat dm read <player> [pageSize]
/kchat dm next
/kchat dm prev
/kchat dm delete <messageId>
/kchat reply <messageId> <message>
/kchat group list
/kchat group <room> <message>
/kchat group send <room> <message>
/kchat group read <room> [pageSize]
/kchat group next
/kchat group prev
```

Language aliases such as `english`, `korean`, `japanese`, `chinese`, `한국어`, `日本語`, `中文`, and `简体中文` are also accepted.

Administrator commands:

```text
/kchat reload
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
/kchat guest mute <guest|ip> <value> [minutes] [reason]
/kchat guest unmute <guest|ip> <value>
/kchat guest list
/kchat sessions
/kchat revoke <username>
```

Root alias:

```text
/kchat
```

Group alias:

```text
/kchat gc
```

### Permission Reference

```text
kwc.auth      Link a web account
kwc.webchat   Use authenticated web chat
kwc.dm        Send and read direct messages
kwc.reply     Reply to public messages from Minecraft
kwc.group     Use group chat
kwc.admin     Administer the plugin
kwc.update.notify  Receive update notices (OP by default)
```

User permissions are allowed by default. `kwc.admin` and `kwc.update.notify` default to OP.

### Data Files and Backup

Common files:

```text
<KWC data dir>/config.yml
<KWC data dir>/history.db
<KWC data dir>/direct-messages.db
<KWC data dir>/group-messages.db
<KWC data dir>/web-push-subscriptions.jsonl
<KWC data dir>/emojis/
<KWC data dir>/uploads/
<KWC data dir>/audit/
```

Names can differ when customized.

Recommended backup scope:

- `config.yml`
- SQLite and JSONL stores
- `emojis/`
- uploads that must be retained
- Web Push subscriptions and VAPID key files

Copy SQLite databases after a clean server shutdown whenever possible.

### Reload Versus Restart

Usually reloadable with `/kchat reload`:

- Most configuration changes
- HTTP service and relay reinitialization
- UI default changes

Requires a server restart:

- JAR replacement
- Java code changes
- Plugin load-order changes
- Some port-lock or web-resource conditions

`/kchat reload` automatically requests `bluemap reload light`; if BlueMap assets still appear stale or the command dispatch failed, run `/bluemap reload light` manually.

## Settings / operation

The most relevant top-level configuration areas are:

- `config.yml`
- `lang/*.yml`
- `/kchat`
- `permissions`
- `data files`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.
Offline Help is served from the same KWC HTTP API as the WebChat UI. The browser receives rendered HTML rather than raw Markdown; headings, lists, tables, code blocks, internal documentation links, and safe external links remain usable. Every local page includes top/bottom links to the matching online GitHub document and the English Wiki. Official `en`, `ko`, `ja`, and `zh-CN` pages are bundled in the JAR. On startup KWC refreshes `plugins/KOKOTO-WebChat/docs/_template/en/` plus `docs/TRANSLATING.md`; copy that template to `docs/<locale>/` before translating. Custom locale folders are never overwritten by KWC updates. Resolution order is custom server locale → bundled official locale → bundled English.


## How it works

- Core is loader-neutral; platform modules bridge Bukkit/Fabric/Forge/NeoForge APIs.
- The browser frontend is generated from ordered fragments into `inner.js` and wrapper assets. Relay Protocol 2.2 is the 5.3.x relay contract.

Reference material is the lowest-level view: commands, permission nodes, configuration keys, data files, protocol/revision notes, and release/build boundaries. Feature pages should be preferred for normal operation.

## Troubleshooting

- For exact defaults trust the `config.yml` bundled with the same build.
- For command availability trust `/kchat` help and server permissions.

---

← [Troubleshooting](16-troubleshooting.md) · [Documentation home](README.md)
