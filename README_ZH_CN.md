# KOKOTO WebChat



![架构总览](docs/assets/architecture-5.3.0.svg)

[PNG](docs/assets/architecture-5.3.0.png) · [SVG](docs/assets/architecture-5.3.0.svg)

> 可视化手册、动态图、可编辑的图表源文件以及参考标准列表位于 `docs/assets/`、`docs/en/17-reference.md` 和 `docs/en/17-reference.md`。

## 5.3.2 发布版

5.3.2 在保持 Relay Protocol 2.2 与 config schema 5.3.0 不变的情况下，继续完善 5.3.1 的 Event/UI 行为。Poll 支持不会重复计数的单选/多选以及每位投票者的选择上限。Recruitment 使用管理员自定义角色名，省略人数时默认为1；默认禁止同时报名多个角色，也可按需允许，并可独立选择 single-confirm / multi-confirm 策略。Android/iOS 的公共聊天、DM、群聊附件以及管理员批量表情上传都会在顺序传输前 snapshot picker 文件；公共聊天继续使用兼容 `VisualViewport`、`innerHeight` 与 document viewport 不同步变化的可见区域处理；在智能手机/平板的 single-pane 模式中，DM 和群聊不再使用 detached body backdrop，也不再只是作为 `#kwc-root` 的同级 overlay，而是直接挂载为公共 composer 所在同一个 `.kwc-panel` 内的 overlay，因此 private composer 会被与公共聊天完全相同、已实际验证的可见 panel 边界裁切。map add-on 在输入结束后仍会准确恢复键盘弹出前的 frame geometry。公共聊天最小化后仍可拖动，但最小化坐标不会写入正常窗口位置；展开时恢复正常位置与滚动锚点，同时 resize hitbox 始终禁用。个人屏蔽会立即抑制公共/DM/群聊 typing 状态并保持公共历史布局稳定；Relay 用户也会按来源服务器 + UUID identity 应用相同的屏蔽策略。账号保存的表情收藏不会因普通 config/SSE refresh 或短暂读取失败而被清空。账号共享通知收件箱会明确区分未读/已读项目，仅打开收件箱或房间不会消费通知。默认启用 **查看目标消息后从通知收件箱删除该通知**：只有实际看到的目标消息对应通知会被删除；这个默认启用的选项显示在通知收件箱底部，而不是普通聊天设置中；关闭后，该项目会保留为 **已读**。DM/群聊历史浏览也使用与公共聊天相同的**跳到最新消息**按钮和统一的历史末端提示，从较早的搜索结果跳转后也能正确返回最新页面。DM/群聊清理预览计数被移除，但实际保留期、锁定、自动清理和排除策略继续保留。PC map add-on + PiP、PC Standalone + PiP、移动端 map add-on、移动端 Standalone 共用同一 canonical feature/config/state 路径；移动端 PiP 不属于 supported matrix。


## 5.3.0 版本

5.3.0 以 5.2.1 为基线，新增 DM/群聊完整已保存历史搜索与发送者本人删除、房间级群组角色/置顶/删除策略、可同时运行多个的先到先得/抽奖 Chat Event、用户资料与 Game/Web 在线状态及 Offline 隐私、个人屏蔽、按版主委派权限、扩展的内置 CAPTCHA、Web `@` 自动完成和图片元数据清除。Relay Protocol **2.2** 保持 protocol major 2 兼容，并通过 capability 支持 DM 删除、活动路由、远程资料查询，以及每个 peer 对 `public-chat` / `event` / `dm` / `profile` 的独立发送/接收策略。在 **Standalone 桌面模式**中，DM/群组列表与多个独立会话可作为独立窗口进行 drag/resize/maximize。8 个适配器/standalone 仍由相同的 frontend fragment 与 CSS 生成，公共聊天的 responsive 标题栏与最小化外框行为在适配器中也保持同步。



- **5.2.0 控制项：** `notifications.notify-reactions` 提供浏览器通知与 Web Push 共用的单个表情反应选项；`chat.conversation-archive.enabled: false` 会保留已有 archive 数据，同时彻底禁用保存对话 DOM/API/DB 启动；archive 下的三个 `max-*` 键可控制每账号 snapshot 数、每 snapshot 消息数和每账号总保存消息数。`chat.typing-indicator.open-chat.enabled`、`.dm.enabled`、`.group-chat.enabled` 是服务器级输入中提示策略，默认 OFF/ON/ON，也可在 Web Admin Settings 中调整。启用 `chat.typing-indicator.user-display-control`（默认 OFF）后，登录用户可按账号关闭 **输入中提示**；该个人设置只影响自己屏幕上的显示，不会停止发送自己的 typing 状态。`emoji.favorites.enabled`、`storage` 和 `max-per-account` 用于控制自定义表情收藏是否启用、采用浏览器或账号存储，以及最大保留数量。

## 5.2.0 版本

5.2.0 重点强化安全性、私聊使用体验与多服务器连续性。新增公共/DM/群聊消息 reaction、与既有 Relay 2.x 保持兼容的 capability revision **Relay Protocol 2.1**、事件驱动的公共/DM/群聊“正在输入…”，以及按账号保存的**对话存档** snapshot 与浏览器 PDF 导出。游客/公共历史访问控制、trusted proxy 处理、API leaf 精确路径和公开 config projection 也得到强化。公共聊天、DM 与群聊的最新消息自动跟随阈值统一为 **32px**；emoji/icon/attachment 面板造成的布局变化会保留当前 viewport，不会仅因布局变化立刻强制跳到底部。当前更新/下载地址只使用 KOKOTO WebChat 项目，BMWC 地址仅保留为历史迁移参考。

## 项目名称与下载地址

**BlueMapWebChat (BMWC) 从 5.0.0 起更名为 KOKOTO WebChat。** 现有 BMWC 4.x 数据仅保留为迁移输入。从 5.2.0 开始，运行时更新检查和当前发布链接只使用 KOKOTO WebChat 地址。

当前 KOKOTO WebChat 发布地址：

- Modrinth: `https://modrinth.com/plugin/kokoto-webchat`
- CurseForge: `https://www.curseforge.com/minecraft/bukkit-plugins/kokoto-webchat`
- GitHub: `https://github.com/KOKOTO-DEV/KOKOTO-WebChat`

从 5.2.0 开始，更新检查器只查询 canonical Modrinth `kokoto-webchat` 项目。旧 BMWC 项目地址不再作为实际更新来源或当前发布地址。

在 Bukkit/Paper/Spigot 上可使用 BlueMap、squaremap、Dynmap、Pl3xMap、LiveAtlas、uNmINeD、Minecraft Overviewer 或 standalone WebChat。Fabric 1.18.2～26.3、NeoForge 1.20.2～26.3 与 Forge 1.18.2～26.2 exact-target 构建共用 core/standalone frontend，并支持 squaremap、Dynmap、LiveAtlas、uNmINeD、Overviewer 文件系统适配器。Pl3xMap 文件系统适配器也支持 Fabric；BlueMapAPI 集成可用于受支持的 Fabric/NeoForge 目标以及 Forge 26.1.2/26.2。

## 主要功能

- 登录用户可在账号中保存多个视觉 UI 配置（默认 5 个，可由管理员调整），并支持在 KWC 服务器之间移动配置的严格 JSON 导入/导出
- 登录用户的关键词/通知类型按账号同步，而窗口状态和 Web Push endpoint 保持设备本地；只要同一账号任意 KWC 页面正在实际查看准确的 DM/群聊会话，就会在整个账号范围内抑制该会话的浏览器通知、账号共享通知收件箱写入和 Web Push
- 管理员专用 Discord 关键词提醒：KWC 负责匹配、mention 和去重，Web Admin 仅选择 DiscordSRV 的逻辑频道
- 可用于公共/群组及可选 DM 的 Unicode 内容过滤：block/mask/replace、N:1/1:N/N:N 替换、compact/interleave 规避检测
- UTF-8 `filter-lists/*.txt` 批量过滤词列表，可为每个列表选择拦截/过滤，并支持自定义 block/mask/replace 规则；Web Admin 可导入、编辑、启用/禁用和删除 TXT 列表
- Web Admin **Filter/Settings** 管理，以及游戏内 `/kchat filter` / `/kchat settings` 运维命令
- 自定义规则写法与 Block/Mask/Replace 示例: [`docs/zh-CN/17-reference.md`](docs/zh-CN/17-reference.md)
- 会话期限变更会按原始创建时间重算现有 USER/MODERATOR 或 ADMIN 会话，`0` 表示无限期
- `upload.filename-mode: original` 可为新上传保留安全的 Unicode 原文件名，同名文件自动编号且不覆盖
- BlueMap / squaremap / Dynmap / Pl3xMap / LiveAtlas / uNmINeD / Overviewer 内嵌聊天面板，或 standalone Web 聊天页面
- 游戏 ↔ Web 双向聊天
- 面向 group 隔离公共聊天和跨服务器私信/已读 receipt 的 Relay Protocol 2.2：在保留 Relay v2 信任/加密模型的基础上支持 reaction/typing 与 sender-authoritative DM delete capability，并提供逐请求 peer 认证、HKDF-SHA256/AES-256-GCM 逐跳认证加密、replay 防护与仅 HTTPS forwarding
- 可保存公共/DM/群聊范围的账号级对话存档 snapshot，管理员删除/锁定策略优先，并支持浏览器 PDF 导出
- 无 polling、无持久化、仅使用 5 秒窗口的事件驱动 DM/群聊“正在输入…”
- 登录用户的公共/DM/群聊消息 reaction：支持 Unicode/KWC 自定义表情；无 reaction 时仅为 `+` 按钮保留最小高度，出现实际 reaction 后才扩展为正常行；分类/搜索 picker 保持打开位置并可在任意分类操作后通过外部点击关闭；支持 reactor 名称 hover 列表，以及 **Admin > Emojis > Reaction icons** 的功能 ON/OFF、catalog 管理和搜索别名编辑。搜索别名仅用于 reaction picker 搜索。公共 reaction 按 origin authority 进行 Relay 同步，跨服务器 DM reaction 只发送到另一参与者服务器，群聊 reaction 保持本地
- Minecraft 点击回复(`/kchat reply`)与 Web 发送者点击 KWC DM(`/kchat dm`)
- 可选将游戏 `/w`/`/msg`/`/tell` 类私聊复制到双方 Web DM
- 访客聊天、数学验证码、冷却与每分钟限制
- 通过 `/kchat auth <code>` 绑定账号、Web 密码登录、本地管理员账号
- Web 管理/版主面板、删除消息、访客/IP 禁言、撤销会话
- 管理员自定义表情管理：创建、多文件上传、重命名、移动和删除表情文件夹/文件
- ImageEmojis-Bero 1.9.x token、游戏回复与服务器中继兼容
- 文件/剪贴板上传，图片/视频/音频/YouTube/Shorts 预览，以及可选的 TikTok 和 X/Twitter 嵌入
- DiscordSRV 转发，Discord CDN 媒体缓存
- 回复与跳转到原消息、游戏内回复预览、置顶消息、虚拟滚动、可拖动/缩放窗口、PIP
- UI 语言: en-US, ko-KR, ja-JP, zh-CN

## 配套插件集成

- [**ImageEmojis-Bero**](https://github.com/KOKOTO-DEV/ImageEmojis-Bero) — Bukkit/Paper 系列可共用 `plugins/KOKOTO-WebChat/emojis`，Web/history/relay 保留 canonical token，游戏侧由 ImageEmojis 显示 glyph。`serverIp` + `webServerPort` 的资源包 HTTP 服务必须能被 Minecraft 客户端访问。详见 [`docs/zh-CN/08-reactions-emojis.md`](docs/zh-CN/08-reactions-emojis.md)；常规运维参考 [上游 ImageEmojis](https://github.com/MrQuackDuck/ImageEmojis)。
- [**SimpleNicks-Bero**](https://github.com/KOKOTO-DEV/SimpleNicks-Bero) — 使用 `player-display.mode: "display-name"` 显示 Bukkit display name，同时保留真实 linked username/UUID identity。详见 [`docs/zh-CN/07-profiles-presence-blocking.md`](docs/zh-CN/07-profiles-presence-blocking.md)；常规运维参考 [上游 SimpleNicks](https://github.com/Simplexity-Development/SimpleNicks)。

## 构建

### Bukkit / Paper / Spigot

```bash
mvn clean package
```

```text
kwc-platform-bukkit/target/KOKOTO-WebChat-5.3.2-Bukkit-1.18-26.3.jar
```

### Fabric exact-target

Fabric 按 Minecraft 版本构建 17 个 exact-target JAR，脚本会按 target 选择 JDK 17/21/25。

```bat
kwc-platform-fabric\build-all.bat
```

Targets：`1.18.2`, `1.19.2`, `1.19.4`, `1.20.1`, `1.20.2`, `1.20.4`, `1.20.6`, `1.21.1`, `1.21.3`, `1.21.4`, `1.21.5`, `1.21.8`, `1.21.10`, `1.21.11`, `26.1.2`, `26.2`, `26.3`。产物位于 `kwc-platform-fabric/targets/<Minecraft>/build/libs/KOKOTO-WebChat-5.3.2-Fabric-<Minecraft>.jar`。

### NeoForge exact-target

NeoForge 构建 13 个 exact-target JAR。1.20.2～1.20.6 使用 NeoGradle userdev，1.21.1 及后续 target 使用 ModDevGradle，并按 target 选择 JDK 17/21/25。

```bat
kwc-platform-neoforge\build-all.bat
```

Targets：`1.20.2`, `1.20.4`, `1.20.6`, `1.21.1`, `1.21.3`, `1.21.4`, `1.21.5`, `1.21.8`, `1.21.10`, `1.21.11`, `26.1.2`, `26.2`, `26.3`。产物位于 `kwc-platform-neoforge/targets/<Minecraft>/build/libs/KOKOTO-WebChat-5.3.2-NeoForge-<Minecraft>.jar`。

### Forge exact-target

Forge 不使用单个宽版本 JAR，而是构建 16 个按 Minecraft 版本区分的 exact-target JAR。

```bat
kwc-platform-forge\build-all.bat
```

脚本会为每个目标选择 JDK 17/21/25，并在对应 target 的 `build/libs/` 下生成 `KOKOTO-WebChat-5.3.2-Forge-<Minecraft>.jar`。

### Windows 最终发布验证

> **发布构建/验证工作流包含在 source 包中。** `validate-release-windows.bat` 及其所需的 PowerShell helper 会随 source 一起提供。单独的 `KWC-5.3.2-validation-tools.zip` 只包含开发专用的浏览器回归测试工具，普通构建和发布构建都不需要它。

在源码根目录运行 `validate-release-windows.bat`，会依次构建 Bukkit、17 个 Fabric target、13 个 NeoForge target 和 16 个 Forge target。只有输出 `FINAL RELEASE BUILD PASS`、在 `release-5.3.2/` 收集到准确 47 个可发布 JAR，并生成 `SHA256SUMS.txt` 后，才判定实际构建也完成最终验证。

Windows 下进行重复构建时，同一脚本支持平台选择、增量缓存、平台并行构建和实时进度：

```bat
validate-release-windows.bat --bukkit
validate-release-windows.bat --bukkit --fast
validate-release-windows.bat --fabric --fast
validate-release-windows.bat --neoforge --fast
validate-release-windows.bat --forge --fast
validate-release-windows.bat --parallel
```

平台选项可以组合使用。`--bukkit` 只构建 Bukkit/Paper 产物及其所需的 Maven reactor 依赖模块。`--fast` 会跳过 `clean`，复用已有 Maven/Gradle 输出与 dependency cache，并启用 Gradle build cache。`--parallel` 保持所选 clean/fast 模式不变；如果选择了 Bukkit，会先构建 Bukkit，Bukkit 通过后分别打开 Fabric、NeoForge、Forge 的实时构建窗口并并行运行，因此 `validate-release-windows.bat --parallel` 仍是 clean 的 47-target 最终验证，成功时会输出 `FINAL RELEASE BUILD PASS`。主控制台会持续显示经过时间、总体完成 target 数、各平台完成数和当前 Minecraft target，各工作窗口显示实际构建日志，完整日志保留在 `validation-logs/`。部分构建或 `--fast` 构建写入 `build-5.3.2/`，不视为最终发布验证。源码根目录的 `mvn clean package` 仍然只是 Bukkit Maven 构建。
如果 Loader worker 因可明确识别的 Gradle cache/workspace 损坏或 cache 锁定错误而失败（例如无法读取 `caches/<Gradle>/transforms/.../metadata.bin`），验证 runner 不会自动删除可能仍被锁定的主 cache，而会改用 `.build-cache/gradle-recovery/` 下的全新隔离 cache 对该平台仅重试一次。源码编译错误以及普通 dependency/build 失败不会自动重试。即使恢复构建成功，原 cache 也保持不变，可在资源管理器、杀毒软件或其他进程释放文件锁后再手动清理。


## 安装

1. Bukkit/Paper/Spigot JAR 放入 `plugins/`；Fabric/NeoForge/Forge JAR 放入 `mods/`。
2. 启动一次服务器，生成 `<KWC data dir>/config.yml`。`<KWC data dir>` 在 Bukkit 系为 `plugins/KOKOTO-WebChat`，在 Fabric/NeoForge/Forge 为 `config/KOKOTO-WebChat`。
3. 新生成的 config 顶层默认为 `enabled: false`；在检查设置并选择启用前，只会生成配置；/kchat reload 仍可使用。
4. 检查存储方式、保留期限、上传、预览、认证和对外公开设置后，再改为 `enabled: true`。
5. 如果要嵌入 BlueMap，请设置 `adapters.bluemap.enabled: true`。在 Bukkit 系中，除非手动管理 BlueMap Web 文件，否则 `auto-install` 和 `auto-patch-webapp-conf` 保持为 `true`。Fabric/NeoForge 26.1.2/26.2/26.3 与 Forge 26.1.2/26.2 在存在 BlueMap mod 时通过 BlueMapAPI 注册；26 之前的 Forge target 不提供 BlueMap 集成。
6. squaremap 设置 `adapters.squaremap.enabled: true`，Dynmap 设置 `adapters.dynmap.enabled: true`。Dynmap 会读取 `configuration.txt` 的 `webpath`，管理 KWC 专用资源和 `index.html` 标记区块。
7. 在 Bukkit/Paper 系或 Fabric 上使用 Pl3xMap 时设置 `adapters.pl3xmap.enabled: true`。KWC 会读取 Pl3xMap `config.yml` 中的 `settings.web-directory.path`，管理专用资源和 `index.html` 标记区块。当前 Pl3xMap 26.2 不提供 NeoForge 构建。
8. 使用 LiveAtlas 时，在 Bukkit/Fabric/NeoForge/Forge 上设置 `adapters.liveatlas.enabled: true`。KWC 只修改已有 LiveAtlas `index.html` 的 Web 根目录；若由外部 Caddy/nginx 从独立目录提供，请在 `web-root` 指定服务器可访问的共享/挂载路径。同一个实际 Web 根目录不要同时启用 LiveAtlas 和后端专用 KWC adapter。
9. 使用 uNmINeD 静态 Web 导出时，设置 `adapters.unmined.enabled: true`。uNmINeD 不是服务器插件，因此通常应在 `web-root` 指定导出目录。KWC 只会在确认当前 `index.html` 或旧版 `unmined.index.html` 包含 uNmINeD 标记后进行修改。
10. 使用 Minecraft Overviewer 静态 Web 地图时，设置 `adapters.overviewer.enabled: true`，通常在 `web-root` 指定 Overviewer 生成的 `outputdir`。KWC 只会修改带有 Overviewer 专用 generator/资源标记的 `index.html`，不会修改普通 Leaflet 页面。
11. 如果只使用 standalone，设置 `frontend.standalone.enabled: true`，并关闭所有地图 adapter。
12. 重启服务器或执行 `/kchat reload`。BlueMap 会自动请求 `bluemap reload light`，squaremap/Dynmap/Pl3xMap/LiveAtlas/uNmINeD/Overviewer 则由 KWC 直接重新检查网页文件。如果地图/站点生成器之后重新生成网页文件，再执行一次 `/kchat reload`。


现有已解析的管理员设置值会被完整保留；migration 时的注释和布局则从 `ui.language` 选择的内置展示模板重建。`en-US` 使用 `config.yml`，`ko-KR`、`ja-JP`、`zh-CN` 使用各自的本地化模板；不受支持或自定义的 UI 语言使用英文 config 展示。`<KWC data dir>/config-reference-5.3.0.yml` 是使用相同内置语言生成的管理员可读当前默认配置，绝不会作为 migration 输入。固定的旧版本 config 会在真实版本 migration 前备份。migration 后写入 `config-version: "5.3.0_auto_migration"`；只要该 marker 保留，startup/reload 都会从当前选定模板重建并覆盖保留的已解析值，使新增设置和当前注释/布局保持同步。精确的 `config-version: "5.3.0"` 会停止普通的 same-version 自动设置重建，但修改 `ui.language` 时仍可只重建注释/布局展示语言，并保持所有已解析值不变。`config-migration-5.3.0.yml` 的 Difference 比较已解析 YAML path/value 的语义，不比较注释、空白、引号、行位置或 key 顺序。旧版本生成的 reference/migration/upgrade 文件会自动删除。内置 UTF-8 初始过滤词列表 `filter-lists/ko-KR.txt`、`en-US.txt`、`ja-JP.txt`、`zh-CN.txt` 会在 starter-list 初始化标记不存在时仅初始化一次，因此早于该功能创建的数据目录也会获得这些文件。已有或已禁用的列表文件不会被覆盖；初始化完成后由管理员删除的初始列表也不会在重启时重新生成。

### 5.0.0 KOKOTO WebChat 架构与名称迁移

从 5.0.0 开始，正式项目标识统一为 KOKOTO WebChat。Maven 模块为 `kwc-core`、`kwc-standalone-frontend`、`kwc-adapter-bluemap`、`kwc-adapter-squaremap`、`kwc-adapter-dynmap`、`kwc-adapter-pl3xmap`、`kwc-adapter-liveatlas`、`kwc-adapter-unmined`、`kwc-adapter-overviewer`、`kwc-platform-bukkit`，Java package 为 `dev.kokoto.webchat`。所有平台的正式游戏命令为 `/kchat`（短别名 `/kchat`），权限使用 `kwc.*`，数据目录为 `<KWC data dir>`，反向代理示例使用 `/chat`。

旧 BlueMapWebChat 4.x 只作为迁移输入。只有当 `plugins/KOKOTO-WebChat` 中不存在任何已有数据文件时，才会导入 `plugins/BlueMapWebChat` 的运行数据，并把 `web-addon.*` 转换为 `adapters.bluemap.*`、`standalone-web.*` 转换为 `frontend.standalone.*`。如果 KWC 数据已经存在，即使手动删除 `.legacy-import-complete` 也不会再次合并 BMWC 数据。删除原 `plugins/BlueMapWebChat` 目录后，临时 `.legacy-import-complete` 标记也会自动删除。不再提供 `/bmchat`、`/bluemapchat`、`/bmc`、`/kwc` 命令别名。旧 `bluemapwebchat.*` 权限仍可由权限兼容层处理，但新配置和文档使用 `kwc.*`。

> **BMWC HTTPS 迁移：** BMWC 标准的 `/bmwc/api`、`/bmwc/chat` 公开布局会迁移到 KWC 的 `/chat` 布局。标准 BMWC API URL 设置会规范化为空的自动值，但 Caddy/nginx 文件不会自动修改，必须手动改为 `/chat` 前缀剥离方式。


KOKOTO WebChat 5.2.0 已迁移到 Relay Protocol v2，使用显式 `groups -> peers`、group 级 shared secret、无需预先 handshake 的逐请求 peer 认证、HKDF-SHA256 方向性 key 与 AES-256-GCM hop-by-hop payload protection。Relay v1/BMWC endpoint 不再互操作，并返回 HTTP 426。详见 `docs/zh-CN/13-relay-multi-server.md`。

## 4.7.0 表情批量上传与兼容范围

4.7.0 还加入可配置的 `:token:` 消息替换。默认 alias 只提供英文，管理员可改成或追加任意语言。支持换行、空行、缩进动作和可打印 custom 替换；未知令牌保持原样以兼容现有表情。

4.7.0 中，管理员表情上传改为使用与普通聊天文件上传相同的文件选择流程。点击 Upload 打开隐藏的 multiple file input；选择文件后立即把选择内容复制为普通数组，清空 native input，并直接开始顺序上传，不再有第二个确认上传步骤。仍保留进度显示和实际传输中的取消；单文件限制、总容量限制、重名处理、审计日志和 PNG sidecar 生成继续使用现有服务器上传路径。

Bukkit/Spigot API 基线从 1.21 下调到 1.18，同时继续使用 Java 17。本版本采用的保守 Minecraft 支持范围为 **1.18 ～ 26.2**。Paper 专用 `AsyncChatEvent` 仍通过 reflection 检测，并保留 Bukkit legacy chat event 作为 fallback。

## 4.6.3 管理员群聊审计

4.6.3 新增了可选的只读管理员群聊正文审计。当前 5.3.0 中，私信与群聊正文审计相互独立：私信使用 `direct-message.admin-audit.enabled`，群聊使用 `group-chat.admin-audit.enabled`，两者都只允许 `private-chat-super-admins` 中明确列出的账号访问。审计视图只读，不会发送、回复、删除消息、更新已读状态或加入房间；每次分页读取都会写入审计日志。

```yaml
private-chat-super-admins:
  - "ExactMinecraftNameOrUUID"

group-chat:
  admin-audit:
    enabled: true
```

4.6.3 还修复了私信/群聊实时刷新时视频和音频从头重新播放的问题。私聊消息列表现在与普通聊天一样按 stable key 保留现有消息，只更新新消息以及投递/已读元数据，因此已加载的媒体 DOM 会持续保持连接。

详情见 `docs/zh-CN/15-upgrades-migration.md`。

### 4.6.2 私信与群聊投递状态和重试

跨服务器私信在目标服务器确认消息已实际写入之前保持 `pending`；确认后才变为 `delivered`。路由、传输或超时失败会变为可重试的 `failed`，重试继续使用同一个 relay ID，因此即使只是 HTTP 响应丢失，也不会在接收端重复保存消息。Web 私信和群聊同样使用 client message ID，使浏览器在结果不确定时可以安全重试。没有服务器限定的私信名称只解析当前服务器玩家。私信与群聊的每一条消息都会在时间旁边显示已读状态。一对一私信在接收者阅读前显示 `未读`，阅读后显示 `✓`；群聊继续显示未读接收者人数，人数降至 0 时显示 `✓`。发送状态也使用短文本：处理中显示 `发送中`，失败时显示 `失败 · 重试`。

建议所有交换跨服务器私信的服务器使用 KOKOTO WebChat 4.6.2 或更高版本。详见 `docs/zh-CN/15-upgrades-migration.md`。

## standalone URL

```text
http://<server-host>:8899/
```

## HTTPS / Caddy 推荐配置

公开服务器建议将 BlueMap 和 KOKOTO WebChat 保持为内部 HTTP 服务，并通过 HTTPS 反向代理对外提供。

```yaml
http:
  host: "127.0.0.1"
  port: 8899
  path-prefix: "/api"
  public-prefix: "/chat"
  cors-origin: "https://map.example.com"

frontend:
  standalone:
    enabled: true
    path: "/"
    api-base-url: ""

adapters:
  bluemap:
    enabled: true
    api-base-url: ""

upload:
  # 推荐留空。上传 URL 会自动跟随 /chat/api。
  # 独立公开 URL override 示例: "/chat/api/uploads"
  public-base-url: ""
  # 0 = 不限制。正数会限制 upload.directory 的总文件容量。
  max-total-size-mb: 0

emoji:
  # 推荐留空。表情 URL 会自动跟随 /chat/api。
  # 独立公开 URL override 示例: "/chat/api/emojis"
  public-base-url: ""
  max-total-size-mb: 64
  show-storage-usage: true
  show-storage-limit: true
```

更多内容见 `docs/zh-CN/14-https-hosting.md`。

## 常用设置

- `ui.language`: `en-US`, `ko-KR`, `ja-JP`, `zh-CN`
- `ui.theme`: `system`, `dark`, `light`, `high-contrast`
- `player-display.mode`: `name`, `display-name`, `custom-name`
- `player-display.strip-colors`: 为 `false` 时，实际聊天发送者名称会渲染 Minecraft legacy 颜色代码。system/event 消息始终会去除颜色代码。
- `commands.enabled`: Web 命令面板
- `commands.allow-all`: 允许任意控制台命令
- `commands.run-from-chat-input`: 允许从普通输入框执行 `/command`
- `ui.picture-in-picture.enabled`: 控制 PIP 按钮和 PIP 执行

## 自定义表情与游戏侧表情插件

KOKOTO WebChat 会把自定义表情文件保存到 `<KWC data dir>/emojis`。子文件夹会作为表情包处理。从 5.1.0 起，表情包目录名与表情文件名 stem 使用同一套 token-safe 规范化规则：空格/不可用字符会被删除，已有不规范名称会在启动时统一重命名，冲突时追加数字 suffix。最终磁盘路径与 `:pack/name:` token 完全一致。

自定义表情 picker 会始终把浏览器本地最近使用的 24 个表情放在最前面的 **最近** 虚拟文件夹中，其后显示浏览器本地 **收藏** 虚拟文件夹。鼠标移到表情 tile 上时会显示小型 `☆`/`★` 按钮，可在不插入表情的情况下添加/取消收藏。最近/收藏在公共聊天、DM、群聊和搜索结果中共用。点击最近左侧的放大镜后，会在当前公共/DM/群聊消息输入框上方覆盖显示浮动表情搜索框，可搜索 ID、名称、显示名、表情包以及全部 public alias。点击搜索框以外的位置或按 `Esc` 会关闭搜索，并返回之前选择的文件夹视图。消息始终插入原始 `:pack/name:` token，不使用 `:recent/...:` 这类会随最近顺序变化的 alias。

默认情况下，Web→游戏聊天会保留 `:default/wave:`、`:emoji:default/wave:` 这样的自定义表情 token。若 ImageEmojis 或其他游戏侧表情插件会在 Minecraft 聊天中渲染相同的 token 文本，请使用这个默认行为。

启用 `emoji.game-link.enabled` 后，`emoji.game-link.mode` 支持 `preserve`、`link` 和 `label`。

- `preserve`: 保持原始 token 文本不变。
- `link`: 发送配置的 token 文本，并附加一个短 KOKOTO WebChat 图片链接。
- `label`: 只发送配置的 token 文本。

`emoji.game-link.*` 只影响 Web→Minecraft 聊天。Discord 图片预览链接由单独设置控制：`discordsrv.append-web-emoji-links` 用于 Web→Discord 消息，`discordsrv.append-game-emoji-links` 会在可能的情况下编辑 DiscordSRV 的普通 Minecraft→Discord 转发消息，为 Game→Discord token 附加 URL。多个服务器共享同一 Discord 频道时，只有实际检测到本地游戏聊天的来源服务器会编辑该 DiscordSRV 消息，其他服务器不会重复添加服务器名或表情链接；接收中继的 peer 也不会把消息重新发送到 Discord。如果 DiscordSRV 负责普通 Minecraft 聊天转发，请将 `discordsrv.game-relay-mode` 设为 `discordsrv`。若要由 KWC 直接发送，请使用 `kwc`，并关闭 DiscordSRV 的普通游戏聊天转发以避免重复发布。

KOKOTO WebChat 会在 Web 历史和服务器中继 payload 中保留规范的表情 token。启用 ImageEmojis 或 ImageEmojis-Bero 时，KWC 会通过 reflection 读取其公开的 runtime 表情 repository，并在构建可点击的 Minecraft component 时使用接收服务器当前的 token→glyph 映射。无需硬依赖或解析资源包；无法解析的 token 仍会回退到原有的游戏侧渲染路径。

上传 GIF/JPG/JPEG/WEBP 表情时，KOKOTO WebChat 还会在同一文件夹创建 PNG sidecar，以兼容只读取 PNG 文件的游戏侧表情插件。

```text
<KWC data dir>/emojis/default/wave.gif
<KWC data dir>/emojis/default/wave.png
```

Web UI 会继续使用原始文件，因此 GIF 动画会保留。如果游戏侧表情插件监视同一个表情目录，它可以使用 PNG sidecar。添加或更改表情后，请运行该插件的 reload 命令。

ImageEmojis-Bero 1.9.x 的共用目录、权限、命令转换、服务器中继及故障排除参见 [`docs/zh-CN/08-reactions-emojis.md`](docs/zh-CN/08-reactions-emojis.md)。

## YouTube Shorts、TikTok 和 X/Twitter 预览

YouTube Shorts URL 由普通 YouTube 预览处理，使用竖屏播放器并循环播放，默认启用。TikTok 和 X/Twitter 作为可选 social embed 提供，因为会从用户浏览器加载第三方内容，所以默认关闭。TikTok 使用官方 `player/v1` iframe，并在聊天面板中隐藏较长的描述/音乐信息，以避免内部滚动条；完整信息可通过原始 TikTok 链接打开。

```yaml
preview:
  youtube-embed-enabled: true
  social-embeds:
    enabled: true
    click-to-load: true
    max-embeds-per-message: 2
    tiktok:
      enabled: false
    x:
      enabled: false
```

只有在允许用户浏览器发起第三方 embed 请求的服务器上，才建议启用 TikTok 或 X/Twitter。公开服务器建议保持 `click-to-load: true`，让第三方内容只在用户打开预览后加载。

## 命令

```text
/kchat dm <player> <message>
/kchat reply <messageId> <message>
/kchat auth <code>
/kchat password <newPassword>
/kchat reload
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
/kchat guest mute <guest|ip> <value> [minutes] [reason]
/kchat guest unmute <guest|ip> <value>
/kchat guest list
/kchat sessions
/kchat revoke <username>
```

## 权限

```text
kwc.auth
kwc.webchat
kwc.dm
kwc.reply
kwc.group
kwc.admin
kwc.update.notify
```

## 文档

- **按功能组织的文档入口：** [`docs/zh-CN/README.md`](docs/zh-CN/README.md) — 每个功能先说明使用方法，再按需要继续查看配置/运维与内部工作方式。
- **英文 Wiki：** https://github.com/KOKOTO-DEV/KOKOTO-WebChat/wiki — 使用同样的功能优先结构。
- **游戏内：** `/kchat docs [en|ko|ja|zh]` 打开多语言文档；`/kchat wiki [en|ko|ja|zh]` 默认打开英文 Wiki，指定非英语时打开对应语言文档。

- `docs/zh-CN/README.md` - 所有功能的完整用户与运维手册
- `docs/zh-CN/17-reference.md`
- `docs/zh-CN/13-relay-multi-server.md` - Relay Protocol v2 公共聊天、跨服务器私信/已读 receipt、信任与 forwarding 规则
- `docs/zh-CN/15-upgrades-migration.md` - 截至 5.3.2 的统一升级与迁移指南
- `docs/zh-CN/14-https-hosting.md`
- `docs/zh-CN/17-reference.md`
- `docs/zh-CN/16-troubleshooting.md`
- `docs/zh-CN/09-file-uploads.md`
- `docs/zh-CN/17-reference.md`
- `docs/zh-CN/12-standalone-adapters.md`
- `docs/zh-CN/11-moderation-permissions.md`

字体说明：已安装字体需要输入 CSS font-family 名称。聊天设置中的检测按钮可在不请求本地字体权限的情况下，估算当前浏览器是否可使用该名称。


URL 设置说明：`http.path-prefix` 是 KWC 内部 API 路径，`http.public-prefix` 是外部反向代理前缀。默认情况下，外部 `/chat` 转发到内部 `/`，外部 `/chat/api` 转发到内部 `/api`。只有需要独立公开 API URL 时才设置 adapter/standalone 的 `api-base-url`。

## SQLite 历史搜索

使用 SQLite 历史存储时，可以通过聊天面板右上角的浮动区域的放大镜按钮搜索消息内容和发送者。搜索选项也可指定日期/时间范围、发送者、来源以及是否包含系统/事件消息。搜索结果会显示在可滚动列表中，并遵循聊天主题和字体设置。点击搜索结果会使用现有的周边历史加载跳转到对应消息。带有 i18n 键的系统/事件消息会尽可能按当前选择的 Web UI 语言搜索和显示。仅用 `search.result-limit` 同时控制 Web UI 结果数量和 `/history/search` API 限制，没有单独的内部最大值。10000 或 100000 这类非常大的值也会被接受，但可能导致搜索变慢、响应体变大，并显著增加 CPU、内存和数据库负载。


## 聊天记录保留期

新生成的 config 顶层默认为 `enabled: false`，因此在检查保留期限和清理相关设置并改为 `enabled: true` 前，不会执行自动清理任务。请按服务器策略确认聊天记录、上传文件和外部媒体缓存的保留期限后再启用。

## 1:1 私信会话线程

启用 `direct-message.enabled` 后，可以使用 1:1 会话线程式消息箱。目标包括已有 UUID/名称记录的已关联或曾加入玩家，以及中继消息中带有玩家 UUID 的其他服务器发送者。收到的显示名和真实 Minecraft 名会加入 Web DM 的新会话对象搜索，因此无需单独添加 DM 按钮即可通过普通搜索开始会话。没有玩家 UUID 的访客和 Discord 发送者不会被加入。A→B 与 B→A 会使用同一个线程，存储按 UUID 进行，UI 会尽可能显示为 `显示名 (真实账号名)`。

DM 使用独立于公开聊天历史的专用存储。`direct-message.storage: auto` 会在公开聊天使用 `jsonl` 存储时让 DM 也使用 JSONL，其他情况下使用 SQLite。也可以显式设置为 `sqlite` 或 `jsonl`，并分别使用 `direct-message.sqlite-file` 或 `direct-message.jsonl-file`。`direct-message.retention-days: 0` 表示无保留期限；其他值会显示在 DM 窗口标题旁作为保留期限，超过该天数的 DM 原文会被物理删除。`direct-message.max-messages-per-thread: 0` 表示不按线程消息数清理。`direct-message.confirm-delete` 控制 Web UI 在删除自己发送的 DM、并使其从双方会话中移除之前是否显示确认框。接收者不能隐藏或删除收到的 DM。由于私信会保存在服务器上，此功能默认关闭，建议先确定服务器保留策略后再启用。


启用 `direct-message.capture-game-whispers` 后，游戏 `/w`、`/msg`、`/tell` 等会复制到相同 Web DM 会话。点击同服游戏发送者名称会建议 `/w <真实名称> `；Web 发送者会建议 `/kchat dm <真实名称> `；其他服务器的游戏发送者会建议 `/kchat dm <真实名称>@<server-id> `。在 `/w`、`/msg`、`/tell`、`/whisper`、`/m`、`/pm`、`/message`、`/t` 中使用 `名称@server-id` 目标时，也会通过同一跨服务器 KWC DM relay 发送。

## 群组聊天室

启用 `group-chat.enabled` 后即可使用群组聊天室。用户可以创建房间、选择公开/私密、设置可选房间密码、邀请已知玩家、接受或拒绝邀请、退出房间、从自己的列表隐藏/恢复房间、修改房间设置、踢出/封禁/解除封禁成员、转移房主，并可通过 Web UI 与游戏侧 `/kchat group` 命令收发消息。公开房间会显示在房间列表中；私密房间仅限邀请加入。房间密码不会明文保存，而是使用 PBKDF2 哈希保存。

每个房间都有成员加入/离开通知选项。启用后，实际加入/接受邀请会保存为加入事件，自愿离开/踢出/封禁导致的成员移除会保存为离开事件，并显示在 Web、历史记录和在线游戏成员的聊天中。关闭群聊窗口、切换房间或隐藏房间不视为离开，成员事件也不能作为 Reply 目标。

群组聊天使用独立的 SQLite 存储（`group-chat.sqlite-file`，默认 `group-messages.db`）。`group-chat.retention-days: 0` 表示无时间限制；正数会显示在群组聊天标题旁，并在超过该天数后物理删除旧群组消息。`group-chat.max-messages-per-room: 0` 表示不按数量清理。现有 SQLite DB 若缺少 5.1.0 所需的可选列，会原地升级。


### 私信/群组聊天元数据超级管理员

在 `config.yml` 的 `private-chat-super-admins` 中填写准确 UUID 或 Minecraft 名后，可查看用于管理/容量检查的私信与群聊元数据。默认视图显示标题/参与者、消息数、大致存储大小、保留状态、锁定、自动删除排除状态以及保留的元数据管理操作。启用 `direct-message.admin-audit.enabled: true` 后，同一明确列出的账号可以只读查看私信正文；`group-chat.admin-audit.enabled: true` 则独立控制群聊正文审计。普通 ADMIN/MODERATOR 角色不会自动获得审计权限，每次审计分页读取都会写入审计日志。

会影响管理状态的操作默认会按日期追加到 `<KWC data dir>/audit` 下的文本审计日志中。审计日志供服务器运营者查看，不会显示在 Web UI 中。


注意：`frontend.standalone.app-name` / `frontend.standalone.app-short-name` 可更改移动端主屏幕 Web App 名称，`web-push.notification-title` 可更改默认推送标题。`web-push.notification-title` 留空时使用 `frontend.standalone.app-name`。Android/桌面浏览器在 HTTPS 与 Push API 可用时，可从 BlueMap addon 或 standalone 页面启用推送。iOS/iPadOS 请使用已添加到主屏幕并作为 Web App 打开的页面，而不是普通浏览器标签页。


- Pl3xMap integration: `docs/en/12-standalone-adapters.md`

- uNmINeD integration: `docs/en/12-standalone-adapters.md`

## Overviewer

- Overviewer 集成: `docs/en/12-standalone-adapters.md`

## Forge

Forge 对 Minecraft 1.18.2～26.2 使用按 Minecraft 版本区分的 exact-target 服务端 JAR，而不是单个宽版本 JAR。源码分为 `src/common`、`compat118`、`compatClassic`、`compatModern`、`compat26`。详细目标见 `kwc-platform-forge/README.md`。BlueMapAPI 直接集成仅包含在 Forge 26.1.2/26.2 中。 全部目标请使用 `kwc-platform-forge/build-all.bat`（Windows）或 `build-all.sh`；脚本会按 exact target 自动选择 JDK 17/21/25，不能让旧版 ForgeGradle 直接使用系统 Java 25。

## 生成式 AI 使用说明

本项目在开发过程中使用生成式 AI 作为辅助工具，用于代码审查、实现与补丁编写辅助、文档编写和多语言翻译。项目需求、架构与设计决策、源码整合、测试、兼容性验证、发布验证和最终批准均由人工维护者主导并审核。AI 辅助产生的内容只有在人工审查和验证后才会纳入项目。详情请参阅 `AI_USAGE.md`。

> Relay 2.2 增加 targeted event（`game`）路由。relay 事件链接会打开/参加来源服务器上的对应事件，不会替换成本地事件。

## 第三方资源

KWC Web UI 的部分图标使用 **Font Awesome Free 6.7.2** SVG。归属与许可信息请参阅 `THIRD_PARTY_NOTICES.md`。
