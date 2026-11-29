# 升级与迁移


## 5.4.0

5.4.0 将配置架构从 5.3.0 升级至 5.4.0，Relay Protocol 2.2 保持不变。请先备份 5.3.3 正式版的全部 KWC 数据。此前未发布的 5.3.4 变更并入 5.4.0。上线前请在测试服检查配置迁移、纯 Web 账号、个人资料 UUID 以及保存会话的 PDF 界面。

`release-version` 是当前 KWC 产品发行版本显示值，会自动同步为当前版本。`config-version` 是独立的配置架构/迁移标记。

[文档首页](README.md)

## 使用方法

- 升级前备份 KWC 数据目录。
- 替换二进制并保留 data/config，启动后检查迁移日志并测试登录/公共聊天/DM/群聊/上传/通知/Relay。
- KWC 不会在每次版本/config 变化时强制浏览器刷新。

### 详细用法

### 配置迁移

现有配置值会被保留，但迁移处理不会继承旧配置文件的文本排版。KWC 以当前内置 `config.yml` 生成新模板，再覆盖现有管理员值；旧注释、顺序、空白和缩进会被丢弃，改用最新内置注释与布局。

当前版本的完整 reference 始终写入：

```text
<KWC data dir>/config-reference-5.4.0.yml
```

它是当前默认设置的管理员可读参考文件，展示语言与 `ui.language` 选择的内置语言（`en-US`、`ko-KR`、`ja-JP`、`zh-CN`）一致；不受支持或自定义的 UI 语言使用英文展示。reference 文件不会作为迁移输入。`/kchat reload` 会在替换正在运行的服务之前验证 YAML；无效 YAML 会保留此前正在运行的配置。

当 `config-version` 缺失或与当前 config 架构版本不同时，KWC 会对实际 `config.yml` 执行一次迁移：

- 使用最新内置 `config.yml` 作为新文件模板。
- 把现有管理员设置值覆盖到该模板上。
- 不继承旧注释、顺序、空白和缩进。
- 如果旧版本标记不是 `*_auto_migration`，真正进行版本升级前会完整备份原 `config.yml`。
- 已存在设置的内置默认值若在新版本发生变化，不会静默覆盖，而是保留为审核项目。
- 实际文件会标记为 `config-version: "5.4.0_auto_migration"`。

随后生成：

```text
<KWC data dir>/config-migration-5.4.0.yml
```

它不再是让管理员复制缺失设置的 fragment，而是**审核报告**。其中记录自动插入数量、仍需管理员判断的默认值变化、最终确认用的精确版本标记，以及 current-vs-reference 的**设置值语义差异**。Difference 只比较已解析的 YAML path/value；注释、空行、缩进、引号格式、行位置和键顺序都会被忽略。每个 Difference 块只显示该设置的实际 YAML 值块，不重复复制说明注释，list/map 仍保持多行结构。由于缺失设置和注释已经放进真实 config 的正确位置，不会再作为大块 reference-only 内容堆在 diff 顶部。

判定规则：

| 真实 `config.yml` 状态 | 行为 |
|---|---|
| `config-version` 缺失或为旧/其他版本 | 执行迁移，写入 `5.4.0_auto_migration` 并生成迁移/审核报告 |
| `config-version: "5.4.0_auto_migration"` | 启用自动迁移；每次启动/reload 都从最新内置 `config.yml` 重建并覆盖当前值，然后刷新报告/差异 |
| `config-version: "5.4.0"` | 停止当前版本的自动迁移；跳过同版本迁移/补全，并删除旧迁移提示 |

该版本标记表示**是否启用自动迁移，而不是审核状态**。

```yaml
# 即使已经审核，也继续自动 migration
config-version: "5.4.0_auto_migration"

# 停止同版本自动 migration
config-version: "5.4.0"
```

以后真正升级到新的插件版本时，会再次进入该新版本的 `_auto_migration` 状态。

### Reload 与重启

通常可由 `/kchat reload` 应用：

- 大多数配置变更
- HTTP 服务与中继重建
- UI 默认值更新

必须重启：

- 更换 JAR
- Java 代码变化
- 插件加载顺序变化

`/kchat reload` 会自动请求 `bluemap reload light`。如果资源仍未更新或自动执行失败，请手动运行 `/bluemap reload light`。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `config-version`
- `migration fragment`
- `update-check`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 配置迁移和存储数据迁移相互独立。
- 前端资源从 source fragment 重新生成，适配器可在启动/重载时重新安装静态文件。

配置/数据会在可能时保留现有值向前迁移，无法安全推断的值通过 migration fragment 明确给出。

## 故障排除

- 升级后仍像旧前端：检查代理/浏览器缓存和适配器资源替换。
- 精确默认值以正在运行构建附带的 config 为准。

---

← [HTTPS 与 Web 托管](14-https-hosting.md) · [文档首页](README.md) · [故障排除](16-troubleshooting.md) →
