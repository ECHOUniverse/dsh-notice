# 开发与贡献

简体中文 | [English](development.en.md)

> 规格（`docs/m1-spec.md`、`docs/m2-spec.md`、`docs/all-agents-completion-spec.md`）与 ADR 以中文撰写。

## 本地开发

```bash
pnpm install
pnpm run build      # tsc（宿主半）+ 原样复制客户端半
pnpm test           # 先构建，再跑 node --test
pnpm run typecheck
```

| 路径 | 说明 |
|---|---|
| `src/index.ts` | 宿主半：只声明 8 项 volatile 配置 |
| `src/client.js` | 客户端半：会话事件聚合、发通知、渲染设置页（手写经典脚本） |
| `lib/` | 构建产物（git 忽略，不要提交） |
| `tests/` | node:test 单元测试 |
| `docs/` | 规格、ADR、研究记录 |

客户端半是手写的经典脚本（`window.__ModuleLoader__.load` 外壳），构建时原样复制为 `lib/client.js`，不经过打包器或转译器；原因见 [ADR 0002](adr/0002-handwritten-client-bundle.md)。请保持这一约束，不要引入打包器，也不要提交 `lib/` 或本机 profile 路径。

## 贡献

- 欢迎提交 Issue 与 PR：<https://github.com/ECHOUniverse/dsh-notice/issues>
- 改动前先跑 `pnpm run typecheck` 与 `pnpm test`。

## 真机验收清单

1. 重启 App 后，「插件」页能看到 `@hanxu131/dsh-notice`，bundle 没有激活失败。
2. 打开组合包页面，标题、开关、描述和 `notice` 行列表仍然保留，并且描述与行列表之间可见 8 个字段、测试按钮与权限状态行。
3. `notice` 行不再显示「配置」控件，也不能进入独立的行配置页面。
4. 修改任一字段 → `~/.dsh/profiles/desktop/cordis.patch.yml` 落盘，且不重启即时生效。
5. 点「发送测试通知」→ 出现发送者为 DeepSeek Harness 的横幅。
6. 窗口失焦时跑一个超过 10 秒的任务 → 收到「已完成」通知；窗口聚焦时同样任务 → 收不到。
7. `ask_user_question` 的询问 → 收到通知，问题卡片仍可正常回答。
8. 触发一次权限审批 → 收到通知，审批流程正常。
9. 制造一次运行失败 → 收到错误通知。
10. 同一会话连续两次通知 → 通知中心只保留最新一条。
11. 窗口失焦时收到通知，点击横幅 → 主视图切到该通知所属会话、窗口到前台、通知关闭；四类事件各试一次。
12. 隐藏窗口（红叉 / Cmd+H）后点击通知 → 记录实际表现。
13. 最小化窗口后点击通知 → 记录实际表现。
14. 让一个会话产生通知后归档它，再点击该通知 → 只把窗口带到前台，不取消归档，无错误弹窗。
15. 点设置页「发送测试通知」→ 只把窗口带到前台，不切换主视图。
16. 主会话先结束、本地子智能体仍在运行时 → 不产生完成通知；全部结束后只产生一条。
17. 本地子智能体在等待提问或审批时 → 不产生父会话的完成通知；子智能体自己的提问或审批不单独发通知。
18. 窗口失焦时让两个会话各产生一条通知，切回前台并停留在其中一个会话 → 该会话的通知被清、另一个保留；停留在首页/设置页时两者都保留。
19. 点击会话 A 的通知但跳转失败（已归档/导航不可用）→ 只清 A 的通知，当前显示的会话 B 不受影响。
