# KOKOTO WebChat — Fabric exact-target matrix

KWC 5.3.0 Fabric is built as 17 exact Minecraft targets from 1.18.2 through 26.3.
The shared KWC core/UI and loader-neutral map adapters are reused; only Minecraft/Fabric API boundaries are split into compatibility source families.

Windows: `build-all.bat` or `build-target.bat <minecraft-version>`; add `--fast` to either command to skip `clean` and reuse the Gradle build cache during iteration.
Linux/macOS: `./build-all.sh` or `./build-target.sh <minecraft-version>`

JDK selection: 17 for 1.18.2–1.20.4, 21 for 1.20.6–1.21.11, 25 for 26.1.2–26.3.
Set `KWC_JAVA17_HOME`, `KWC_JAVA21_HOME`, or `KWC_JAVA25_HOME` to override automatic discovery.

1.18.2 uses a minimal server chat mixin because Fabric ServerMessageEvents is a 1.19+ API.
Minecraft 1.21.5+ uses the newer typed ClickEvent/HoverEvent model; earlier targets use the classic chat-event model.

Build tooling: pre-26.x targets use Fabric's current `net.fabricmc.fabric-loom-remap` compatibility plugin; 26.x uses `net.fabricmc.fabric-loom`. The 26.3 target uses Gradle 9.6.0; earlier exact targets keep their pinned bootstrap while still compiling target bytecode with the JDK selected above.

## Minecraft 26.3

The 26.3 exact target is active with Fabric Loader `0.19.5`, Fabric API `0.160.6+26.3`, Loom `1.17.21`, Gradle `9.6.0`, and Java 25. It is included in `build-all` and the 47-artifact release validator.
