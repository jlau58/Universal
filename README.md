# 🍿️ DualSubs: 🔣 Universal

本仓库是 [DualSubs/Universal](https://github.com/DualSubs/Universal) 的 fork。它保留上游的流媒体双语字幕能力，并增加 Apple TV 上 **National Theatre at Home** 的字幕处理，包括已收录剧目的预译中文外挂字幕。

阅读顺序：

1. 本页：本 fork 增加了什么、如何安装、如何看 National Theatre at Home 中文字幕
2. [National Theatre at Home 使用说明](docs/National-Theatre-at-Home.md)：剧目清单、匹配方式、新增剧目
3. [开发与构建](docs/Development.md)：本地构建、设置生成、测试
4. 上游使用说明：[DualSubs Universal 指南](https://DualSubs.github.io/guide/universal)

## 本 fork 增加了什么

- 正式模块和脚本从本仓库 `main` 分支的 `release/` 目录加载。
- 拦截 National Theatre at Home 使用的 Vimeo HLS 字幕请求：`*.vimeocdn.com` 上的 master playlist、字幕 playlist 与明文 WebVTT。视频 DRM 分片不会被改写。
- 正式设置提供「外挂字幕」选项，以及 External 面板和外部源 API 面板。
- National Theatre at Home 的 Vimeo 播放列表会注入 `[外挂字幕]`。已保存的启用类型即使仍只有官方字幕和翻译字幕，也会出现该选项。
- 已收录剧目在选择 `[外挂字幕]` 后，会按当前 WebVTT 自动匹配 `subtitles/ntah/` 中的中文单语文件，并直接替换画面字幕。

上游 DualSubs 仍支持的能力包括：官方双语字幕、翻译双语字幕、外挂字幕合成，以及对应的偏好面板。YouTube、Netflix、Spotify 仍由各自模块提供。TV 完整支持仍需配合「 iRingo: 📺 TV」。

## 安装

请使用下面这些本 fork 地址安装。

| 客户端 | 安装地址 |
| --- | --- |
| Surge | `https://raw.githubusercontent.com/jlau58/Universal/main/release/DualSubs.Universal.sgmodule` |
| Shadowrocket | `https://raw.githubusercontent.com/jlau58/Universal/main/release/DualSubs.Universal.srmodule` |
| Loon | `https://raw.githubusercontent.com/jlau58/Universal/main/release/DualSubs.Universal.plugin` |
| Quantumult X | `https://raw.githubusercontent.com/jlau58/Universal/main/release/DualSubs.Universal.snippet` |
| Stash | `https://raw.githubusercontent.com/jlau58/Universal/main/release/DualSubs.Universal.stoverride` |
| Egern | `https://raw.githubusercontent.com/jlau58/Universal/main/release/DualSubs.Universal.yaml` |

这些地址跟随 `main` 上当前的 `release/` 产物。仓库里保留了预发布快照 [`v1.8.4-beta.1`](https://github.com/jlau58/Universal/releases/tag/v1.8.4-beta.1)，用于保存长靴皇后匹配修复之后的版本记录；日常安装继续使用上表中的 `main/release` 地址。

安装后请：

1. 启用 HTTPS 解密 / MitM，并信任对应证书。模块需要改写字幕相关的 HTTPS 响应。
2. 若仍装着上游 DualSubs Universal，先停用，避免它继续回答 `https://dualsubs.github.io/api/Universal`。
3. Shadowrocket 与 Stash 的脚本地址带有缓存参数。更新模块后，确认脚本 URL 已带当前参数（目前为 `?v=ntah-20261227a`），客户端才会重新拉取脚本。

## National Theatre at Home 快速使用

1. 安装并更新本 fork 模块。
2. 打开设置页 `https://dualsubs.github.io/preferences/`。插件参数 `Storage` 默认使用 `PersistentStore`，优先读取面板或 BoxJS 保存的配置。
3. 在 External 面板确认字幕来源为 `URL`。已收录剧目会自动选择对应中文文件。
4. 在 Apple TV 播放 National Theatre at Home 时，选择 `[外挂字幕]`。
5. 若该剧已收录且内部开始时间序列只对上一部剧，画面会显示对应的中文单语字幕。

当前 `main` 收录 13 部剧。完整清单、匹配规则和新增剧目步骤见 [National Theatre at Home 使用说明](docs/National-Theatre-at-Home.md)。

未匹配的剧目，以及其他平台的外挂字幕，仍使用外部源 API 面板中填写的字幕 URL，并保持原有合成行为。

## 设置

设置入口为 `https://dualsubs.github.io/preferences/`。

本 fork 的正式设置包含：

- Universal：启用类型含「外挂字幕（合成器）」
- External：外部字幕来源
- 外部源 API：外挂字幕文件 URL

已安装模块若保留了旧的 `Argument` 值，需手动把储存类型切回持久化存储，面板保存的配置才会生效。

上游偏好面板的其余说明仍见 [DualSubs Universal 指南](https://DualSubs.github.io/guide/universal)。本仓库如何生成这些面板，见 [开发与构建](docs/Development.md)。

## 开发

构建、测试和设置生成步骤见 [开发与构建](docs/Development.md)。协作规范见 [AGENTS.md](AGENTS.md)。
