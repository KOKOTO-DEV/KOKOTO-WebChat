# Building KOKOTO WebChat

## Requirements

- Windows PowerShell 5.1 for the complete release validator.
- JDK 17 for Bukkit/core and older targets; JDK 21 and 25 for applicable mod targets.
- Internet access on the first build for Gradle, Maven, JDK provisioning and dependencies.
- Node.js for frontend generation/checks. Python 3.12+ and `requirements-dev.txt` for source validation.
- A short Windows source path, such as `Z:\KWC`, and sufficient disk space on source/cache/temp drives. The 3 GiB preflight threshold is only a minimum check; a complete cold matrix build needs more space.

## Complete Windows release build

Run from the source root:

```powershell
.\validate-release-windows.bat --all --parallel
```

Targets: Bukkit 1, Fabric 17, NeoForge 13, Forge 17. Require `FINAL RELEASE BUILD PASS`, exactly 48 JARs under `release-5.4.0/`, and `SHA256SUMS.txt`. Each mod JAR must match the exact loader and Minecraft version. `--fast` is for incremental development and is not final release validation.

To isolate a target or platform:

```powershell
.\kwc-platform-forge\build-target.bat 1.20.2 --fast
.\validate-release-windows.bat --forge
```

The scripts locate or provision JDKs and download their pinned Gradle versions. Set `KWC_JAVA17_HOME`, `KWC_JAVA21_HOME`, or `KWC_JAVA25_HOME` to override JDK discovery. `KWC_AUTO_DOWNLOAD_JDK=0` disables automatic JDK provisioning.

## Logs and time limits

- Platform logs: `validation-logs/`; individual Gradle calls: `.build-cache/build-logs/`.
- Silent Gradle call: 1,200 seconds; total Gradle call: 7,200 seconds; platform worker: 21,600 seconds.
- Configure `KWC_BUILD_IDLE_TIMEOUT_SECONDS`, `KWC_BUILD_TIMEOUT_SECONDS` and `KWC_WORKER_TIMEOUT_SECONDS`; zero disables that specific process limit. Heartbeats do not extend idle time.
- A timeout returns 124 and remains a build failure. Inspect the first exception/download URL before retrying. Do not treat artifact collection alone as a clean release pass.
- `KWC_GRADLE_USER_HOME`, `KWC_BUILD_TEMP`, `KWC_BUILD_LOG_DIR` and `KWC_MIN_FREE_GB` control local cache/temp/log location and the space preflight.

## Maven / Unix development

With the target JDK selected, Bukkit/core can be built using Maven:

```sh
mvn -pl kwc-platform-bukkit -am package
```

For mod loaders, enter the module directory and use its target launcher, for example:

```sh
cd kwc-platform-forge
./build-target.sh 1.20.2
```

Unix launchers are development build entry points; the Windows process monitor and full final-release gate are specific to the Windows validator.

## Frontend and local Help

```sh
node tools/build-inner-bundle.js --write
node tools/build-inner-bundle.js --check
node tools/sync-local-help-docs.js --write
node tools/sync-local-help-docs.js --check
```

Edit `frontend/inner/` and canonical `docs/<locale>/` files. Keep generated `inner.js`, all 8 adapter/standalone bundles/CSS and classpath Help resources committed. This lets normal platform builds use the source archive without a separate Node build step.

See [validation](validation/README.md) and the [release checklist](distribution/RELEASE_CHECKLIST_5.4.0.md). Source checks do not certify all 48 loader runtimes.
