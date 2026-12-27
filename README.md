# PTC 创造模式 / PTC Creator mode

npm 包名：`@lone-wolf-akela/dsh-ptc-creator-mode`。

为 DeepSeek Harness 新增一个 Agent 预设：**PTC 创造模式**（预设 id：`ptc-creator`）。

- **工具与人格设定**：与内置「创造模式」（Creator mode，预设 id `cordis`）逐行相同——同样的工具、同样的 persona、同样的 dsh-doc 技能与插件管理能力。
- **调用方式**：与内置「PTC 模式」相同——模型只能直接调用 `run_code`，其余工具都要在 `run_code` 程序中通过生成的 SDK（`tools.<name>(...)`）调用。
- 也就是说：**创造模式的能力 + PTC 的程序化调用方式**。

## 安装

从 npm 安装（`@lone-wolf-akela/dsh-ptc-creator-mode`）：

- 在 DSH 的 **插件 → 添加插件** 中安装 npm 包 `@lone-wolf-akela/dsh-ptc-creator-mode`；
- 或让 Agent 用 `plugin_manager` 安装 `@lone-wolf-akela/dsh-ptc-creator-mode`。

也可以直接从 GitHub 安装（`lone-wolf-akela/dsh-ptc-creator-mode`）：

- 在 DSH 的 **插件 → 添加插件** 中选择从 GitHub 安装，填入 `lone-wolf-akela/dsh-ptc-creator-mode`；
- 或让 Agent 用 `plugin_manager` 安装 `github:lone-wolf-akela/dsh-ptc-creator-mode`。

安装完成后新建任务，在 Agent 预设标签中选择 **PTC 创造模式**。

## 使用

1. 新建任务。
2. 在输入区旁的 **Agent 预设** 标签中选择 **PTC 创造模式**。
3. 或打开 **设置 → Agent 预设**，把默认预设改为 **PTC 创造模式**，之后新建的会话都会使用它。

已有会话保持其启动时的预设；改动只影响之后创建的会话。

## 兼容性

当前版本（1.3.0）面向 **DSH `0.4.0-rc.1`**（`package.json` 的 `engines.dsh` 为 `^0.4.0-rc.1`）。

DSH 在 `0.2.3-alpha.2` 把「工具执行器」改为「根工具注册表」：`@deepseek-ai/dsh-tool-executor-ptc`（行 id `tool-executor-ptc`）改名为 `@deepseek-ai/dsh-tool-registry-ptc`（行 id `tool-registry-ptc`，插件名 `ptc-tool-registry`），配置字段不变。1.1.0 仍引用旧的包名，装着跑在 `0.3.0-rc.1` 上时那一行导入失败，预设被标记为「加载失败」并从 Agent 预设列表中隐去（`plugin_manager` 里插件和预设行看起来仍然是 enabled/active）。1.2.0 改用新包名，其余行不变。

1.3.0 适配 **DSH `0.4.0-rc.1`**（`engines.dsh` 从 `^0.3.0-rc.1` 改为 `^0.4.0-rc.1`），改动两处：

- **版本声明**：1.2.0 的 `engines.dsh` 不接受 `0.4.0-rc.1`，DSH 以 `incompatible-version` 跳过整个组合包（插件行消失，预设也不再注册）。这是升级后插件显示不兼容的直接原因。
- **同步创造模式预设**：按 `0.4.0-rc.1` 内置 `cordis`（创造模式）预设逐行对齐，保留 `tool-registry-ptc` 这一处差异：
  - 移除已退役的 `workflow` 行：DSH `0.3.0-rc.3` 删除了 `@deepseek-ai/dsh-workflow-ptc`、`@deepseek-ai/dsh-tool-workflow` 以及仅供它们使用的 `delegation` 分组和 `workflowEngine` 隔离；原位置改为与内置创造模式一致的平铺 `tool-subagent-control`、`tool-subagent`、`tool-subagent-fork` 三行。委派单项任务请用 `subagent`，需要多步编排时可自行编写脚本或继续使用子 Agent。`ralph` 也已一并退役，本预设原本就没有它。
  - 加入内置创造模式在 0.4 新增的 `progress-updates`（总进度提示）行。
  - 移除 `tool-fs` 的 `applyPatch: false` 覆盖，沿用默认行为；`tool-skill` 显式配置 `excludedSkills: [official-plugins, personalized-pages]`。

核对时依据 DSH `0.4.0-rc.1` 的升级指南：`workflow-ralph-removal`（已应用）、`tool-registry-selector`（沿用直接挂载 PTC 根注册表，不另挂原生注册表）、`cordis-event-options`（本插件已用 `{ prepend: true }` 对象，不受布尔值简写移除影响）、`ptc-remove-execution-mode`（本预设未设置任何被移除的运行时配置键），其余与插件所用接口无关的指南未逐项应用。宿主插件 `index.js` 使用的 `approval/request` 事件与 `agentPresets.presetForSession` 在 0.4 仍存在；`plugin_manager` 的 full access 升级原因仍以 `escalate sandbox to danger-full-access` 开头，自动批准逻辑无需改动。

若以后 DSH 又改了这套包名或 API，插件会在启动时被直接拒绝（`incompatible-version`），而不是悄悄从列表里消失；升级 DSH 后若预设不见了，先看 DSH 启动日志里的 `agent preset ptc-creator: ...` 提示。

## plugin_manager 自动批准

在本预设下，`plugin_manager` 的 full access 升级不再弹窗请求确认：

- **触发条件**：会话权限模式不是 full access（工作区修改、写时复制等都属于这种情况）。模型在 `run_code` 中调用 `plugin_manager`（`list_plugins`、`list_bundles` 等只读动作也一样）时，工具会为本次调用申请 `danger-full-access`；插件直接返回「本次允许」。
- **生效范围**：只有 Agent 预设为 **PTC 创造模式**（`ptc-creator`）的会话；只对 `plugin_manager` 这一个工具；只对它的 `danger-full-access` 升级；授权只对发起请求的那次调用有效，下一次调用仍会重新判断。
- **不绕过审批策略**：会话审批策略为「从不询问」（`never`）时，审批服务在进入回答者之前就直接拒绝，本插件不会改变这一点；其他工具、其他权限升级、其他预设都不受影响。
- **仍然留痕**：审批服务照常写入 `approval/asked` 与 `approval/decided` 审计事件（结果为 `allowed-once`），会话日志里能查到这次自动批准。

实现是一个很小的 Host 插件（`index.js`）：以 `prepend` 监听 `approval/request` 瀑布事件，确认预设、工具名和升级原因后直接返回 `allowed-once`；其余请求原样交给原来的回答者（Web 弹窗等）。卸载本插件，或移除补丁里的 `ptc-creator-plugin-manager-auto-approval` 行，就会恢复为弹窗确认。

## 模型看到什么

- 系统提示中的人格说明与创造模式相同（“You are a coding agent powered by the {{model}} model. You help the user customize DeepSeek Harness itself.”）。
- 工具目录里只有 `run_code` 一个可直接调用的工具；创造模式的全部工具以生成的 TypeScript SDK 形式出现在程序中，例如：

```ts
return await tools.pwsh({ command: 'Get-ChildItem', description: 'List files' })
```

- 创造模式的计划模式、上下文压缩、子 Agent、`skill`、`present`、插件管理、`cordis_inspect` 等工具，均通过该 SDK 调用。

## 说明与限制

- 本包包含一行 `@deepseek-ai/dsh-agent-preset` 预设声明，外加一个很小的 Host 插件（`index.js`，只负责上面的自动批准）；预设的每一行都复用发行版自带的 `@deepseek-ai/*` 包。
- 与内置 PTC 预设不同，本预设保留创造模式的插件管理工具，因为它属于创造模式的工具集；它同样只能在 `run_code` 中调用。原创造模式的工作流工具（`workflow`）已随 DSH `0.3.0-rc.3` 退役，本预设在 1.3.0 中一并移除。
- 自动批准只覆盖 `plugin_manager` 的 full access 升级；其他工具（`pwsh`、`write` 等）的 `sandbox_permissions` 升级仍然会弹窗确认。
- 卸载本插件会移除该预设；已经用该预设开始的会话仍按其启动时的预设记录运行。

## 排障

若每次 `run_code` 都在程序启动阶段失败，并提示：

```text
sandbox-local: windows-acl workspace grant failed: Win32Error: SetNamedSecurityInfoW failed (Win32 5): grantWrite(<工作区>)
```

这是工作区目录的 Windows 文件权限允许当前用户「修改」但没有「更改权限 / 更改所有者」导致的：PTC worker 需要给工作区写入一条低完整性标签和授权项，内置 PTC 模式同样会失败，与本预设无关。

修复方式：给工作区目录（若它位于 junction/挂载卷上，则给其物理目录）的登录用户补一条「完全控制」权限。本机已对 `C:\ProgramsAndData\source\dsh-ptc-creator-mode` 执行该修复（备份与回滚信息见同级的 `dsh-ptc-creator-mode-acl-recovery` 目录）。技能 `diagnose-windows-sandbox-acl` 能自动诊断这类问题，但它会拒绝穿过 reparse point（junction）的路径，此时需要用 `icacls` 手动添加当前用户的 `(F)` 条目。临时绕过方式是把该会话的访问模式切到 `danger-full-access`。

## 已验证

- 预设出现在新建任务的 Agent 预设标签中；会话系统提示包含创造模式人格与「只能直接调用 `run_code`」规则。
- 模型每次请求只收到 `run_code` 一个工具 schema；其余创造模式工具以 SDK 绑定提供。
- `workspace-write` 模式：`run_code` 正常启动，`tools.pwsh` 工作区内写入成功，工作区外写入被拒绝。
- `Copy-on-write 写时复制` 模式：`run_code` 正常启动，工作区内写入落到真实磁盘，工作区外写入成功但只进入 Sandboxie 副本（宿主机侧读取确认真实磁盘没有该文件）。
- 自动批准：安装后插件行 `ptc-creator-plugin-manager-auto-approval` 处于 active；`workspace-write` 下在 `ptc-creator` 会话里调用 `plugin_manager`（`list_plugins`）没有弹窗，会话日志中 `approval/asked` 与 `approval/decided` 时间戳相同、结果为 `allowed-once`。对照：安装前同样的调用间隔约 3–6 秒，等待人工点击。
- 自动批准的范围用一次性单元测试验证过：非 `plugin_manager` 工具、非 `ptc-creator` 预设、非 full access 升级原因都会调用 `next()` 交回原回答者；监听器以 `prepend` 注册。
