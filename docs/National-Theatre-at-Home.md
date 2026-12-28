# National Theatre at Home 使用说明

本文说明本 fork 如何在 Apple TV 上为 National Theatre at Home 提供字幕，以及预译中文外挂字幕如何匹配。安装地址见 [README](../README.md)。

National Theatre at Home 在 Apple TV 上通过 VHX + Vimeo HLS 播放。模块拦截 `player.vimeo.com` 与 `*.vimeocdn.com`，并处理：

- master playlist：`/v2/playlist/drm/.../playlist.m3u8`
- 字幕 playlist：`/v2/playlist/sub/.../media.m3u8`
- 明文 WebVTT：`/v2/texttrack/sub/....vtt`

视频 DRM 分片不会被匹配或改写。官方字幕、翻译字幕仍走原有 Manifest / Composite / Translate 处理。

## 在 Apple TV 上显示中文

1. 安装本 fork 模块，并完成 HTTPS 解密。
2. 打开 `https://dualsubs.github.io/preferences/`。
3. External 面板保持字幕来源为 `URL`。
4. 播放 National Theatre at Home 剧目，在字幕选项中选择 `[外挂字幕]`。

Vimeo 主播放列表会注入 `[外挂字幕]`，即使 Universal 里已保存的启用类型仍只有官方字幕和翻译字幕。其他平台仍只按已保存的启用类型生成选项。

选择 `[外挂字幕]` 后：

- 若当前 WebVTT 唯一匹配一部已收录剧目，脚本会拉取对应的中文单语文件，并直接替换画面字幕。
- 若没有唯一匹配，脚本改用外部源 API 面板中的字幕 URL，并按原有外挂字幕逻辑与当前字幕合成。

已收录剧目由脚本自动选择中文文件。脚本从下面的地址读取：

`https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/<文件名>`

## 已收录剧目

当前 `main` 的目录和 `subtitles/ntah/` 中各有 13 部剧，文件与目录项一一对应。

| 剧目 | 文件 |
| --- | --- |
| War Horse / 战马 | `war-horse.zh.vtt` |
| The Authenticator | `the-authenticator.zh.vtt` |
| Vanya | `vanya.zh.vtt` |
| All of Us | `all-of-us.zh.vtt` |
| A Streetcar Named Desire / 欲望号街车 | `a-streetcar-named-desire.zh.vtt` |
| Life of Pi / 少年派的奇幻漂流 | `life-of-pi.zh.vtt` |
| The Fifth Step / 戒酒五步曲 | `the-fifth-step.zh.vtt` |
| The Audience / 觐见 | `the-audience.zh.vtt` |
| Hex | `hex.zh.vtt` |
| 长靴皇后 | `changxue-huanghou.zh.vtt` |
| GOOD / 好人赫德 | `good.zh.vtt` |
| Les Liaisons Dangereuses / 危险关系 | `les-liaisons-dangereuses.zh.vtt` |
| Waitress: The Musical / 女招待 | `waitress-the-musical.zh.vtt` |

托管文件是中文单语 WebVTT。匹配成功后画面只显示这份中文字幕。

### 真机记录

仓库里的后续 PR 记录了这些 Apple TV 结果：

- 选择 `[外挂字幕]` 后，戒酒五步曲、万尼亚、觐见、战马、All of Us、欲望号街车曾显示中文。
- 在改用内部开始时间匹配之前，长靴皇后仍显示英文。

PR #6 合并、匹配改为内部开始时间之后，用户按要求更新模块，并在 Apple TV 上用 `[外挂字幕]` 播放长靴皇后，随后回复「可行」。这表示长靴皇后当时已显示外挂中文字幕。

Hex、少年派的奇幻漂流、The Authenticator 目前没有真机确认记录。好人赫德、危险关系、女招待收录后，也还没有真机确认记录。这三部目前只经过仓库内的匹配与替换测试。

## 匹配方式

播放请求和字幕包提供的是数字 id，匹配改用时间轴识别剧目。多部剧共用同一段开场国家剧院广告，开场 cue 的开始时间也彼此接近。当前匹配读取正在播放的 WebVTT，使用开始时间达到 3 分钟及之后的 cue。目录里每部剧保存一组内部 cue 开始时间：从对应中文文件中，取开场 3 分钟之后每隔 8 条 cue 的开始时间。

匹配时：

1. 按时间顺序，把播放字幕的内部开始时间与目录开始时间比较，单条容差 1 秒。
2. 若直接比较未达到该剧目录开始时间的 85%，再尝试不超过 15 秒的整体时间平移。
3. 只有恰好一部剧达到 85% 命中时才替换。零部或多部同时命中时，保持未匹配行为。

因此，播放轨缺少部分首尾 cue、插入额外 cue、或只改结束时间时，仍可能匹配到同一部剧。只保留共用开场广告时，匹配结果为空。

## 新增一部剧

运行中的匹配目录写在 `src/function/matchNtahSubtitle.mjs` 的 `TITLES` 里，并且会打进 Composite 脚本。新增剧目需要同时放入中文文件，并在代码目录中登记，步骤如下：

1. 将中文单语 WebVTT 放到 `subtitles/ntah/`，文件名与目录项中的 `file` 一致。
2. 在 `TITLES` 中增加一项：`id`、`title`、`file`，以及 `startsMs`。
3. `startsMs` 按现有目录的同一规则生成：读取该中文文件，跳过开始时间早于 3 分钟的 cue，再每隔 8 条取一条开始时间，单位为毫秒。
4. 更新 `tests/ntah-external.test.mjs` 中的剧目列表，确认新文件能唯一匹配自身。
5. 重新构建 Composite 脚本和正式 `release/` 产物。Shadowrocket 与 Stash 若要重新拉取脚本，还需要更新脚本 URL 上的缓存参数。
6. 合并到 `main` 之后，脚本才会从 `main/subtitles/ntah/` 读取新文件。

目录项里的 `title` 用于返回结果和日志。实际识别比较的是内部 cue 开始时间。

## 安装与版本

日常安装使用 `main` 分支 `release/` 目录中的模块，地址见 [README](../README.md)。

[`v1.8.4-beta.1`](https://github.com/jlau58/Universal/releases/tag/v1.8.4-beta.1) 是保留下来的预发布快照，对应长靴皇后改用内部开始时间匹配之后的版本。它指向当时的 `main`，早于后来收录的好人赫德、危险关系和女招待。该快照继续留在仓库中；安装请继续使用 `main/release`。
