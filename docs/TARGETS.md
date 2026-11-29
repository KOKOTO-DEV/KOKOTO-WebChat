# Minecraft 26.3 target status

KWC 5.4.0 configures the following exact targets. These are build declarations; compatibility must be verified by the final clean build and runtime tests.

## Active exact targets

- **Fabric 26.3**: Java 25, Gradle 9.6.0, Loom 1.17.21, Fabric Loader 0.19.5, Fabric API 0.160.6+26.3.
- **NeoForge 26.3**: Java 25, ModDevGradle 2.0.147 / Gradle 9.7.1, NeoForge 26.3.0.1-beta.
- **Forge 26.3**: Java 25, Forge 66.0.3, ForgeGradle 7 compatibility range, existing `compat26` source layer, Minecraft metadata range `[26.3,26.4)`.

Fabric reuses `compatV2 + compatModern`; NeoForge reuses `compatEvents + compatModern`; Forge reuses `compat26`. A clean exact-target compile/runtime smoke remains a release gate, and a loader-specific 26.3 compatibility layer must be introduced if that gate exposes a changed API.

All three 26.3 loader targets are included in their loader `build-all` list and in the Windows release matrix.

## Release matrix

Current deployable matrix:

- Bukkit/Paper/Spigot: 1 broad compatibility JAR, declared through Minecraft 26.3.
- Fabric: 17 exact targets through Minecraft 26.3.
- NeoForge: 13 exact targets through Minecraft 26.3.
- Forge: 17 exact targets through Minecraft 26.3.
- Total: **48 deployable JARs**.
