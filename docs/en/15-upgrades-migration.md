# Upgrades & Migration


## 5.4.0

5.4.0 upgrades config schema from 5.3.0 to 5.4.0 while retaining Relay Protocol 2.2. Back up the KWC data directory before replacing the 5.3.3 JAR. The previously staged 5.3.4 changes were not publicly released and are included here. Verify migration, web-only account behavior, profile UUIDs, and the saved-conversation/PDF modal on a staging server.

`release-version` is the current KWC product release display and is synchronized automatically. `config-version` is the independent configuration schema/migration marker.

[Documentation home](README.md)

## How to use

- Back up the KWC data directory before upgrading.
- Replace binaries, keep data/config, start the server, review migration logs, then test login/public/DM/group/uploads/notifications/Relay.
- KWC does not force browser reload on every version/config change.

### More detail

### Configuration Upgrade and Migration Fragment

KOKOTO WebChat preserves existing configured values by rebuilding an active-migration config from the current bundled `config.yml` and overlaying those values. Old comments/order/whitespace/indentation are discarded; current bundled comments and layout are authoritative.

The complete current reference is always written as:

```text
<KWC data dir>/config-reference-5.4.0.yml
```

It is an administrator-readable copy of the current default rendered in the same built-in language selected by `ui.language` (`en-US`, `ko-KR`, `ja-JP`, or `zh-CN`). Unsupported/custom UI languages use the English configuration presentation. The reference is never migration input. `/kchat reload` validates YAML before any live service is stopped; invalid YAML leaves the previous running configuration active.

When `config-version` is missing or differs from the current config schema version, KWC performs one migration pass on the real `config.yml`:

- The current bundled `config.yml` is copied as a fresh template.
- Existing configured values are overlaid onto that template; removed settings are not copied back.
- Old comments, ordering, whitespace, indentation, and duplicate textual copies are not carried forward.
- If the old version marker is not `*_auto_migration`, the original `config.yml` is backed up before a real version upgrade.
- Existing defaults that changed in the new version are **not** silently replaced; they stay review items.
- The real file is marked `config-version: "5.4.0_auto_migration"`.

KWC then writes:

```text
<KWC data dir>/config-migration-5.4.0.yml
```

This is a **review report**, not a copy/paste file for missing settings. It records the automatic insertion count, changed defaults that still need an operator decision, the exact final confirmation marker, and a semantic current-vs-reference setting diff. Difference blocks compare parsed YAML path/value pairs; comments, blank lines, indentation, quoting style, line positions, and key order are ignored. Each Difference block prints only that setting's YAML value block without duplicating its explanatory comments, while list/map values remain multi-line. Because missing settings and their bundled comments are already inserted into the real config, they no longer appear as a large reference-only block at the top of the diff.

Decision rules:

| Physical `config.yml` state | Behavior |
|---|---|
| `config-version` missing or older/different | Perform the migration, write `5.4.0_auto_migration`, and generate/update the migration report |
| `config-version: "5.4.0_auto_migration"` | Automatic migration enabled; rebuild from the latest same-version bundled `config.yml`, overlay current values, and refresh the migration report/diff |
| `config-version: "5.4.0"` | Automatic migration disabled for the current version; skip same-version migration/backfill and remove stale same-version migration guidance |

The marker controls migration behavior rather than review status:

```yaml
# Keep same-version automatic migration enabled, even after you have reviewed the config
config-version: "5.4.0_auto_migration"

# Disable same-version automatic migration
config-version: "5.4.0"
```

A later real plugin-version upgrade enters the new version's `_auto_migration` state again.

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

- `config-version`
- `migration fragment`
- `update-check`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- Config migration and stored-data migration are separate.
- Frontend assets are regenerated from source fragments and adapters may reinstall static files on startup/reload.

KWC migrates configuration/data forward while preserving operator choices when possible. Migration fragments document values that cannot be safely guessed. Runtime dependencies from legacy companion plugins are handled separately from data migration.

## Troubleshooting

- Old-looking frontend after upgrade: check proxy/browser cache and adapter asset replacement.
- Always compare with the config bundled in the exact build you run.

---

← [HTTPS & Web Hosting](14-https-hosting.md) · [Documentation home](README.md) · [Troubleshooting](16-troubleshooting.md) →
