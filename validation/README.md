# Source validation

Tests are organized by feature. Their names no longer carry private release/checkpoint prefixes. Java/Node fixtures exercise shared logic without a Minecraft runtime; static contract checks are not equivalent to a server integration test.

## Source and documentation

```sh
python -m pip install -r requirements-dev.txt
node tools/build-inner-bundle.js --check
node tools/sync-local-help-docs.js --check
python validation/i18n-sanity-harness/i18n-sanity-harness.py
python tools/check-source-layout.py
python validation/release-audit.py
python validation/final-source-review.py
python validation/online-registration-harness.py
python validation/modrinth-matrix-harness.py
```

## Focused UI regressions

```sh
node validation/time-toggle-harness/check.cjs
node validation/emoji-replacement-harness/check.cjs
node validation/emoji-startup-performance-harness/check.js
node validation/push-server-isolation-harness/push-server-isolation.cjs
node validation/notification-scroll-harness/notification-scroll-harness.js
```

For core fixtures on Windows, use `validate-core-regression-harness.ps1`, `validate-config-migration-harness.ps1`, `validate-adapter-harness.ps1` and `validate-archive-runtime-harness.ps1` with `-ProjectRoot` set to the source root. Other feature directories contain dedicated Node/Python/Java harnesses; check their main entry point and fixture requirements before execution.

## Build process fixtures (Windows PowerShell 5.1)

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/test-build-process-windows.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/test-build-entrypoints-windows.ps1
```

These create disposable fake build processes and a fake Gradle distribution under `.build-cache/`. They check stdout/stderr handling, native exit codes, timeout/child cleanup, argument quoting and bootstrap locking without downloading game dependencies.

## Offline publishing tests

```sh
python tools/test-modrinth-5.4.0-payload.py
python validation/modrinth-publisher-harness.py
python validation/modrinth-draft-review-harness.py
```

These tests mock network access. Actual uploads and game/server/mobile acceptance are separate operations. Follow the [release checklist](../distribution/RELEASE_CHECKLIST_5.4.0.md) before publication.

## Optional mobile-layout browser regression

With Node.js 22+ and Chromium installed, run `node validation/emoji-scroll-harness/browser.cjs`. Set `KWC_CHROME` to the executable when it is not in the default location. This uses an isolated headless profile under `.build-cache/` and Chromium mobile emulation; it does not replace real Android/iOS acceptance.
