# dsh-notice

简体中文 | [English](README.en.md)

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)
![Platform: macOS](https://img.shields.io/badge/platform-macOS-lightgrey.svg)
![DeepSeek Harness](https://img.shields.io/badge/DSH-%5E0.4.0--alpha.1-4B6EF5)
![npm 0.3.1](https://img.shields.io/badge/npm-0.3.1-blue.svg)

**DeepSeek Harness 桌面版的 macOS 通知插件。** Agent 完成、向你提问、请求权限或运行失败时，系统通知中心横幅提醒你；点击横幅就能回到对应会话，不必一直盯着窗口。

![四类通知界面示意：已完成、等待回答、请求权限、运行失败（界面示意，不是实机截图；完整文字见下表）](assets/readme/notification-preview.zh.svg)

## 它帮你什么

- **四类关键提醒，各有独立开关**：最终完成、提问、请求权限、出错，不想听哪一类就关掉哪一类。
- **不会误报完成**：主会话和全部可观察的本地子智能体都结束后，再静默 2 秒才算“完成”，子任务还在跑时不会误报。
- **点横幅直达会话**：跳过去以后顺手关掉同一会话的旧通知；万一会话已归档或无法跳转，也只把窗口带到前台，不弹错误。
- **已经在看就不打扰**：DSH 窗口有焦点时不发通知；切回某个会话时，自动清掉那个会话的通知，别家的保留。
- **默认脱敏、立刻生效**：通知正文不含提示词、模型输出片段和完整命令；8 项设置保存即生效，无需重启，设置页还能一键发测试通知、查看授权状态。

## 通知长这样

默认标题取会话标题（取不到再退回项目目录名、最后是 `DeepSeek Harness`），正文形如「事件 · 项目目录名」。

| 事件 | 通知正文示例 |
|---|---|
| 最终完成 | `已完成 · 3 分 12 秒 · dsh-notice` |
| 提问 | `等待你回答 2 个问题 · dsh-notice` |
| 请求权限 | `请求权限：Bash · dsh-notice` |
| 出错 | `运行失败：E_TIMEOUT · dsh-notice` |

> 关闭 `redact` 后，请求权限和出错通知会多带一行不超过 80 字符的细节；完成通知不会。

## 安装与首次使用

要求：macOS、DeepSeek Harness 桌面版 0.4.x（`^0.4.0-alpha.1`，适配基线 `0.4.0-alpha.1`）、装进 `desktop` profile、`pnpm` 可用（`dsh plugin` 会转发给 `pnpm`）。必须用 App 自带的 CLI，全局 npm 的 `dsh` 可能更旧、不要混用。源码安装还需 Node.js `^24.22.3 || >=26.13.1`，并先用 `pnpm install` 与 `pnpm run build` 准备本地 checkout。旧版 DSH 0.2 / 0.3 不在本次支持范围；已发布的 npm `0.3.1` 面向旧版 DSH、不适配 DSH 0.4，配 DSH 0.4 时应从本源码分支构建使用。

**推荐：从源码安装**——拿到的是当前仓库代码：

```bash
git clone https://github.com/ECHOUniverse/dsh-notice.git
cd dsh-notice
pnpm install
pnpm run build

"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" \
  plugin --profile desktop add link:"$PWD"
```

源码改动后需重新运行 `pnpm run build` 并完全重启 App。已发布的 npm `0.3.1` 只适用于旧版 DSH，不要用它配 DSH 0.4；DSH 0.4 应按上面的源码方式（本源码分支构建）安装：

```bash
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" \
  plugin --profile desktop add @hanxu131/dsh-notice
```

1. **完全退出并重新打开** DeepSeek Harness（只关窗口不够，插件要重启后才加载）。
2. 打开「插件」页，进入 `@hanxu131/dsh-notice` 组合包页面，描述与 `notice` 行列表之间就是设置区。
3. 点「发送测试通知」，按提示到「系统设置 → 通知 → DeepSeek Harness」允许通知——第一条通知最容易被系统静默丢掉，这一步不能跳。
4. 核对：重启后插件页能看到它；也可看 `~/.dsh/profiles/desktop/package.json` 的 `dsh.profile.bundles` 和 `node_modules/@hanxu131/dsh-notice` 软链。注意桌面 profile 由 App 独占管理，`dsh --profile desktop --dump-config` 不可用。

## 配置

8 项设置保存后立即生效，不用重启插件或 App。设置页底部还有「发送测试通知」（绕过前台抑制）和「通知权限状态」。

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `notifyOnComplete` | boolean | `true` | agent 最终完成时通知（根会话与全部可观察本地子智能体都空闲且静默 2 秒） |
| `notifyOnQuestion` | boolean | `true` | agent 提问时通知 |
| `notifyOnApproval` | boolean | `true` | agent 请求权限时通知 |
| `notifyOnError` | boolean | `true` | agent 运行失败时通知 |
| `soundPolicy` | `smart` / `all` / `none` | `smart` | `smart`：完成静音、其余带系统提示音；`all`：全部带音；`none`：全部静音 |
| `redact` | boolean | `true` | 正文脱敏：不含提示词原文、模型输出片段与完整命令 |
| `showSessionTitle` | boolean | `true` | 用会话标题作通知标题；关闭时固定为 `DeepSeek Harness` |
| `replaceBySession` | boolean | `true` | 同一会话最多保留一条通知，新通知顶掉旧的 |

## 如何少打扰你

- **有焦点时不发**：DSH 窗口有焦点时不发送通知；点设置页的测试通知是例外，它会绕过这条规则。
- **回到会话自动收尾**：切回某个会话（或点它的通知）时，只清该会话的通知，其他会话的横幅原样保留；停留在首页、设置页时什么都不清。
- **子智能体不单独刷屏**：它们不发自己的通知，但会参与“最终完成”的等待；同一会话默认只留最新一条。
- **一次只提醒最高优先级的一件事**：同一会话同时有多个待处理交互时，只通知优先级最高的那一个。详见[全智能体完成规格](docs/all-agents-completion-spec.md)与 [ADR 0003](docs/adr/0003-pending-interactions-over-waterfall.md)。
- **点击行为**：点横幅会切到该通知所属会话并关闭它那一串通知；跳转失败时只把窗口带到前台。细节见 [M2 规格](docs/m2-spec.md)；通知为何走系统通道见 [M1 规格](docs/m1-spec.md) 与 [ADR 0001](docs/adr/0001-notification-channel.md)。

## 已知限制

- App 完全退出、或 Web UI 没打开时没有通知，也没有服务端兜底。
- 首条通知可能被系统静默丢弃：macOS 系统授权和浏览器侧权限不是一回事，授权未决定前先发一条测试通知确认。
- 在普通浏览器里跑 `dsh web` 时，通知发送者会显示为浏览器，而不是 DeepSeek Harness（需要桌面 App 的安全上下文）。
- 最终完成只等可观察的本地后代；外部或远程子智能体不在等待范围内。
- 窗口被隐藏或最小化时，点击通知不一定能恢复窗口；跳转也不会展开侧栏定位会话，过去后可能短暂看到加载态。
- App 退出后留在通知中心里的旧通知不会回调插件，重启后遗留通知也不会自动清除，需要手动划掉。
- 依赖上述 DSH 版本范围。

## 故障排查

| 情况 | 先试 |
|---|---|
| 完全收不到通知 | 确认 App 在运行；看设置页权限状态；点一次「发送测试通知」；仍无则去「系统设置 → 通知 → DeepSeek Harness」允许。窗口有焦点时本来就不会发。 |
| 第一条没出现 | 多半是系统授权还没决定，先发测试通知；页面权限显示已授权不等于系统层已授权。 |
| 发送者是浏览器 | 你是在普通浏览器里打开了 `dsh web`，改用桌面 App。 |
| 「插件」页看不到插件 | 完全退出并重启 App 后再看；必要时核对 profile 的 `package.json` 与 `node_modules` 软链。 |
| 点击通知不跳转 | 目标会话可能已归档、不存在或导航不可用，此时只会把窗口带到前台，不弹错误。 |

更多问题可到 [Issues](https://github.com/ECHOUniverse/dsh-notice/issues) 反馈。

## 更多文档

| 文档 | 内容 |
|---|---|
| [开发与贡献](docs/development.md) | 本地构建、测试、手写客户端约束与真机验收清单 |
| [CONTEXT.md](CONTEXT.md) | 术语与领域模型 |
| [M1 规格](docs/m1-spec.md) | 通知通道、四类触发与设置页 |
| [M2 规格](docs/m2-spec.md) | 点击通知跳转会话 |
| [全智能体完成规格](docs/all-agents-completion-spec.md) | 根会话 + 本地子智能体聚合完成判定 |
| [ADR 0001](docs/adr/0001-notification-channel.md) / [ADR 0002](docs/adr/0002-handwritten-client-bundle.md) / [ADR 0003](docs/adr/0003-pending-interactions-over-waterfall.md) | 通知通道、手写客户端、待处理交互观测的取舍 |

> 上述规格与 ADR 以中文撰写。

## License

[MITNC-1.0](LICENSE)
