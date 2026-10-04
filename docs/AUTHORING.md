# KWC documentation authoring

The Korean manual under `docs/ko/` is the practical authoring source for user-facing feature text. After Korean content is finalized, translate the same page structure into `docs/en/`, `docs/ja/`, and `docs/zh-CN/`.

## Page mapping

Keep the same numbered filename across all four language folders. The English GitHub Wiki is a separate publishing mirror; use the matching feature page in `wiki/`.

## Real UI screenshots

Put actual current-build screenshots in `docs/assets/ui/` and reference them from localized docs with:

```md
![Notification settings](../assets/ui/notifications-settings.png)
```

For Wiki publishing, copy the same image into `wiki/assets/ui/` and use:

```md
![Notification settings](assets/ui/notifications-settings.png)
```

Offline Help copies the `docs/assets/ui/` image set through `tools/sync-local-help-docs.js --write`. PNG, SVG and WebP are supported; external remote Markdown images are intentionally not loaded by local Help.

## Recommended feature-page order

1. Feature location
2. Real UI screenshot when useful
3. Normal user workflow
4. Detailed behavior and options
5. Administrator/configuration notes
6. Troubleshooting or limitations

Do not duplicate generated configuration references by hand unless the explanation adds user-facing context.

## Release documentation parity

For a release, keep `docs/ko/` as the practical authoring source, then update the same numbered page in `docs/en/`, `docs/ja/`, and `docs/zh-CN/`. Preserve commands, configuration keys, filenames, URLs, relative image paths, and numeric compatibility ranges exactly. Do not copy old mock/example-UI notices forward; add screenshots only when a real current-build image exists under `docs/assets/ui/`.

Before packaging, run `node tools/sync-local-help-docs.js --write` so bundled offline Help matches the four Docs trees, then run the documentation parity checks in the release validation set.
