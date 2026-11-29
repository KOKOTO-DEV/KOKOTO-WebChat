# Installation & First Start

[Documentation home](README.md)

## How to use

- Install the build that matches your Minecraft loader/platform, then start the server once to generate KWC files.
- Review `config.yml`, choose Standalone and/or map adapters, then set `enabled: true` after network/auth settings are ready.
- Open the web page and link/login to the KWC account.

### More detail

### Overview

KOKOTO WebChat connects Minecraft server chat to a browser-based chat interface. Version 5.4.0 provides Bukkit/Paper/Spigot plus exact-target Fabric 1.18.2–26.3, NeoForge 1.20.2–26.3, and Forge 1.18.2–26.3 builds.

Supported deployment and feature areas:

- Chat panel embedded in BlueMap
- Standalone chat page without BlueMap
- Embedded and standalone modes at the same time
- Bidirectional game and public web chat
- Persistent direct-message threads and group rooms
- DiscordSRV integration
- Public-chat relay between multiple Minecraft servers

The default HTTP port is `8899`; the internal API prefix is `/api`. With the default reverse proxy prefix `/chat`, the public API is `/chat/api` and the public standalone path is `/chat`.

### Requirements and Recommended Environment

Required:

- One supported server platform: Bukkit/Paper/Spigot **1.18–26.3**, Fabric exact targets **1.18.2–26.3**, NeoForge exact targets **1.20.2–26.3**, or a documented Forge exact target **1.18.2–26.3**
- A Java runtime supported by that Minecraft/server target. The Bukkit artifact is compiled for Java 17. Fabric/NeoForge/Forge exact-target helpers select JDK 17, 21, or 25 according to the Minecraft target; 26.x targets use Java 25.
- Permission to install the platform JAR in `plugins/` (Bukkit family) or `mods/` (Fabric/NeoForge/Forge)

KOKOTO WebChat 5.4.0 declares `api-version: '1.18'` and compiles against `spigot-api:1.18.2-R0.1-SNAPSHOT`. Minecraft 1.17 and older are not claimed by this release.

Optional integrations:

- BlueMap for an embedded map chat panel
- DiscordSRV for Discord integration
- ImageEmojis-Bero 1.9.x for in-game rendering of KWC emoji tokens
- Caddy or Nginx for a public HTTPS deployment

For public servers, do not expose port `8899` directly to the Internet. Bind KOKOTO WebChat to `127.0.0.1:8899` and publish it through an HTTPS reverse proxy.

### Installation and First Enable

1. Put the matching JAR in `plugins/` for Bukkit/Paper/Spigot, or in `mods/` for Fabric/NeoForge/Forge.
2. Start the server once.
3. Confirm `<KWC data dir>/config.yml` was created. `<KWC data dir>` is `plugins/KOKOTO-WebChat` on Bukkit-family servers and `config/KOKOTO-WebChat` on Fabric/NeoForge/Forge.
4. A newly generated configuration uses `enabled: false`.
5. Review URLs, storage, retention, authentication, and upload limits.
6. Enable the features you need and set `enabled: true`.
7. Restart the server or run `/kchat reload`.

Safe initial state:

```yaml
config-version: "5.4.0"
release-version: "5.4.0"
enabled: false
```

While disabled, the web service, chat forwarding, and cleanup tasks do not start. Administrators can still use `/kchat reload`.

## Settings / operation

The most relevant top-level configuration areas are:

- `enabled`
- `update-check`
- `http`
- `frontend`
- `adapters`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- KWC Core owns chat/auth/storage policy; platform modules bridge Minecraft APIs and adapters publish the shared browser client.
- Standalone and every map adapter use the same API/state model.

KWC separates loader/platform code, a loader-neutral core, generated WebChat frontend, optional map adapters, and Standalone hosting. Browser chat uses HTTP APIs plus SSE; optional Relay signs peer traffic between servers.

## Troubleshooting

- Startup failure: check Java/MC/loader target, port conflicts and config parse errors.
- Page loads but chat fails: check API base URL, HTTPS/CORS and `/api/config`.

---

[Documentation home](README.md) · [Public Chat](02-public-chat.md) →

### Web-only signup in 5.4.0

Online registration is **disabled by default**. To allow people without Minecraft accounts to register, enable authentication and password login plus `auth.online-registration: true` in `config.yml`, then reload the plugin and open the logged-out Web login dialog. Use HTTPS on public servers. Registration IDs are 3–16 ASCII letters/digits/underscores (first character may be any allowed character; case-insensitive duplicates are rejected). For web-only login, use `web:<username>`; the prefix distinguishes it from the Minecraft/administrator local username namespace. Password length is configurable with `auth.registration-password-min-length` (default 12, allowed 8–128) and `auth.registration-password-max-length` (default 128, allowed configured minimum–256). Existing passwords remain valid for login.

Web login normally requires `web:<username>`. Set `auth.web-login-without-prefix: true` (default `false`) to allow `username` when no Minecraft/local account uses that name. If names overlap, the unprefixed name continues to identify the Minecraft/local account; use `web:<username>` for the Web account. Explicit `web:<username>` always works.

Web-only accounts get independent profile identities and default/custom avatars; joining Minecraft creates a **different** UUID-scoped identity. **Same name does not link accounts**, and two-way account linking or DM/group history merging is not part of 5.4.0. Back up `accounts.yml` before upgrading, because an existing web account with no UUID will receive a stable web identity on load.

