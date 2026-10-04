# File Uploads & Media

> **Feature location:** Composer → Attachment / Drag & drop

[Documentation home](README.md)

## How to use

- Attach files with the upload button, drag-and-drop or supported clipboard paste.
- Public, DM and group compose surfaces support multi-file selection subject to server limits.
- Images/video/audio can show previews when enabled.

### More detail

### File and Clipboard Uploads

```yaml
upload:
  enabled: true
  allow-guest-upload: false
  allow-user-upload: true
  allow-moderator-upload: true
  allow-admin-upload: true
  cooldown-seconds: 5
  max-uploads-per-minute: 4
  max-file-size-mb: 20
  max-total-size-mb: 0
  max-files-per-message: 3
  directory: "uploads"
  retention-days: 5
  clipboard-upload-enabled: true
  clipboard-upload-send-mode: "insert"
```

Default extensions:

- Images: PNG, JPG, JPEG, GIF, WEBP
- Video: MP4, WEBM
- Audio: MP3, M4A, OGG, WAV, FLAC

`max-total-size-mb: 0` means unlimited. When a positive total limit is used, old unreferenced uploads are cleaned first; the new upload is rejected if space is still insufficient. This quota cleanup is separate from age-based retention.

Clipboard modes:

- `insert`: insert the uploaded URL into the composer
- `send`: send immediately after upload

In **Standalone desktop multi-window mode**, each detached DM or group conversation window is also a direct drag-and-drop target. Dropping files on a child window activates that exact thread/room and inserts the uploaded URLs into that conversation; the parent DM/group list window remains a valid drop target as well. Embedded map-adapter presentation is not documented as a supported multi-window deployment mode.

With `filename-mode: original`, sanitized Unicode names are retained but runs of whitespace are converted to `-` (for example, `My Screenshot 01.png` becomes `My-Screenshot-01.png`). Clipboard uploads prefer the long filename reported by `clipboardData.files`. On Windows/Chromium, if an alternate clipboard entry reports a DOS 8.3 alias such as `202608~1.JPG`, KWC prefers the long name. If the browser exposes only the 8.3 alias, KWC uses a generated `clipboard-...` filename rather than storing the misleading alias as the original name.

See `09-file-uploads.md` for security guidance.

### Media and Link Previews

Uploaded media previews:

```yaml
upload:
  preview-images: true
  preview-videos: true
  preview-audio: true
```

YouTube:

```yaml
preview:
  youtube-embed-enabled: true
  youtube-click-to-load: true
  youtube-nocookie: true
  youtube-max-embeds-per-message: 1
```

YouTube Shorts use the normal YouTube preview path with a vertical layout. `ui.image-preview-max-per-message` and `ui.image-preview-max-height` limit the number and height of previews. Google Drive image previews can be enabled with `ui.google-drive-image-preview` and configured with `ui.google-drive-preview-mode`.

TikTok and X:

```yaml
preview:
  social-embeds:
    enabled: true
    click-to-load: true
    max-embeds-per-message: 2
    tiktok:
      enabled: false
    x:
      enabled: false
      theme: "auto"
      dnt: true
```

External embeds make browser requests to third-party services. Keep `click-to-load: true` on public servers unless automatic loading is explicitly acceptable.

Discord CDN cache:

```yaml
preview:
  external-media-cache-enabled: true
  cache-discord-cdn: true
  external-media-cache-retention-days: 5
```

This preserves previews for expiring Discord attachment URLs.

## Settings / operation

The most relevant top-level configuration areas are:

- `upload`
- `preview`
- `moderation`
- `content-filter`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- Uploads are managed server-side and messages store references to managed files.
- `upload.retention-days` is an age limit: ordinary message references do not extend it. Cleanup runs at startup, on upload, and periodically while the server remains online.
- When `pinned.preserve-uploads: true`, attachments referenced by public or group pinned-message snapshots are exempt from age cleanup.

Uploads pass server-side size/type/filename validation before storage. Public, DM, and Group attach metadata to the target message. Media previews are rendering conveniences and do not change upload authorization.

## Troubleshooting

- 404 media: check proxy paths and `upload.public-base-url`.
- Drag/drop only in one window: verify that compose surface owns the drop handler.

---

← [Reactions & Emoji](08-reactions-emojis.md) · [Documentation home](README.md) · [Events](10-events.md) →
