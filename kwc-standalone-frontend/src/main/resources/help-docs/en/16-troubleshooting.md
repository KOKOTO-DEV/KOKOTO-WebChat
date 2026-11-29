# Troubleshooting

[Documentation home](README.md)

## How to use

- Identify the presentation first: Standalone/map adapter, desktop/mobile, PiP or not.
- Reproduce with the same account and note whether public, DM and group differ.
- Collect exact steps, screenshot/video and relevant logs.

### More detail

### Troubleshooting Quick Reference

### Page Does Not Open

- Confirm `enabled: true`
- Check `http.host` and `http.port`
- Check for a port conflict
- Confirm reverse-proxy upstream points to `127.0.0.1:8899`
- Enable `frontend.standalone.enabled` when a standalone page is required

### No BlueMap Chat Button

- Enable `adapters.bluemap.auto-install`
- Enable `adapters.bluemap.auto-patch-webapp-conf`
- Check BlueMap paths
- Read installation/patch log messages
- `/kchat reload` normally triggers `bluemap reload light`; run `/bluemap reload light` manually only if needed
- Refresh browser cache

### Login Fails

- Check HTTPS domain and cookie path
- Confirm link code expiration
- Check login lockout logs
- Verify `auth.password-login`
- Check administrator IP restrictions

### Web Chat Does Not Reach Game

- Set `chat.send-web-chat-to-game: true`
- Confirm players are online
- Check chat-format plugin conflicts
- For relay messages, confirm `server-relay.delivery.game: true`

### Game Chat Does Not Reach Web

- Set `chat.broadcast-ingame-chat-to-web: true`
- Check player permissions and event cancellation
- Check whether another chat plugin exclusively consumes the event

### Reply Click Does Not Work

- Enable `reply.game-click.enabled`
- For local game messages, enable `local-game-chat`
- Check chat-format plugin conflicts
- URL parts opening a link instead of replying is expected

### Emoji Token Is Shown as Text

- Confirm the KWC emoji file exists
- Check ImageEmojis-Bero shared folder and permission
- Enable `replaceInCommands`
- Run `/emojis reload` and `/emojis update`
- Confirm matching emoji files on every relay server

### Relay Returns 403

- Confirm both servers list each other in the same relay group
- Confirm the peer ID exactly matches the remote `server-id`
- Direct relay authenticates each request independently; confirm reciprocal same-group peer configuration and the same shared secret. For forwarding, the incoming configured peer and selected next-hop peer must both use HTTPS
- Reload both sides after changing relay configuration

### Relay Returns 401

- Compare the group IDs and group shared secrets on both servers
- Confirm both sides use the exact same group secret. For first setup, generate it from an empty value on one server and copy it to the others; non-empty manual secrets must be at least 32 characters
- Confirm the proxy does not modify signed relay headers/body
- Check server clock synchronization and replay/nonce diagnostics

### Discord Prefixes Are Duplicated

- Confirm every server runs the same fixed build
- Check for another plugin reposting relay messages
- Keep `game-relay-mode: "discordsrv"` when DiscordSRV already forwards game chat

### Web Push Does Not Work

- Confirm HTTPS
- Check notification permission
- Check Service Worker and Push API support
- On iOS, use an installed Home Screen web app
- Check VAPID subject and key files

## Settings / operation

The most relevant top-level configuration areas are:

- `http`
- `security`
- `notifications`
- `server-relay`
- `upload`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- Shared failures across presentations usually point to Core/shared frontend; one-host failures more often point to adapter/presentation geometry.
- Server authorization remains authoritative regardless of UI symptoms.

Troubleshooting follows the boundary where failure occurs: browser/presentation, HTTP/SSE, authentication/permissions, storage, Relay, or optional integration. Logs and status endpoints should be checked before changing data files manually.

## Troubleshooting

- For mobile keyboard issues record bottom/not-bottom state and whether the chat window was manually resized.
- For browser-only failures retry with a clean profile.

## Build stalls and diagnostic logs

If Forge appears stuck at `listLibraries`, inspect the per-invocation logs under `.build-cache/build-logs/`. This MCP step resolves/downloads libraries; its last line alone does not identify the failed dependency. Windows Gradle launches default to 1,200 seconds without output and 7,200 seconds total; heartbeat lines do not extend those limits. `KWC_BUILD_IDLE_TIMEOUT_SECONDS` and `KWC_BUILD_TIMEOUT_SECONDS` override them (0 disables that limit). Check free space on project/cache/temp drives; the default preflight minimum is 3 GiB, not a guarantee of sufficient space for all 48 builds. Retry one target with `kwc-platform-forge\build-target.bat 1.20.2 --fast` before the final clean matrix build.

---

← [Upgrades & Migration](15-upgrades-migration.md) · [Documentation home](README.md) · [Reference](17-reference.md) →
