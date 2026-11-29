# Contributing

- Keep shared behavior in `kwc-core`; loader-specific integration belongs in the platform modules.
- Edit frontend fragments, then regenerate/check the eight deployment wrappers. See [BUILDING.md](BUILDING.md).
- Update en-US, ko-KR, ja-JP and zh-CN keys/placeholders together. Runtime languages live under `kwc-platform-bukkit/src/main/resources/lang/`.
- Maintain the four canonical documentation sets under `docs/`, then synchronize classpath Help with `tools/sync-local-help-docs.js`.
- Keep feature regressions in `validation/`; use descriptive test names. Historical product changes belong in `CHANGELOG.md`, not new checkpoint reports.
- Do not commit caches, downloaded JDKs, compiled outputs, local tokens, draft IDs, build logs or personal investigation reports.
- Release notes compare with the last published 5.3.3 release. Do not announce unimplemented identity linking or history merging.
- Validate your change and record actual test scope in the pull request. A source check or incremental build does not replace final release acceptance.

[Validation](validation/README.md) · [Release checklist](distribution/RELEASE_CHECKLIST_5.4.0.md) · [License](LICENSE).
