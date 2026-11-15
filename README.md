# PTC 创造模式 / PTC Creator mode

为 DeepSeek Harness 新增一个 Agent 预设：**PTC 创造模式**（预设 id：`ptc-creator`）。

- **工具与人格设定**：与内置「创造模式」（Creator mode，预设 id `cordis`）逐行相同——同样的工具、同样的 persona、同样的 dsh-doc 技能与插件管理能力。
- **调用方式**：与内置「PTC 模式」相同——模型只能直接调用 `run_code`，其余工具都要在 `run_code` 程序中通过生成的 SDK（`tools.<name>(...)`）调用。
- 也就是说：**创造模式的能力 + PTC 的程序化调用方式**。

## 安装

从 GitHub 安装（`lone-wolf-akela/dsh-ptc-creator-mode`）：

- 在 DSH 的 **插件 → 添加插件** 中选择从 GitHub 安装，填入 `lone-wolf-akela/dsh-ptc-creator-mode`；
- 或让 Agent 用 `plugin_manager` 安装 `github:lone-wolf-akela/dsh-ptc-creator-mode`。

安装完成后新建任务，在 Agent 预设标签中选择 **PTC 创造模式**。

## 使用

1. 新建任务。
2. 在输入区旁的 **Agent 预设** 标签中选择 **PTC 创造模式**。
3. 或打开 **设置 → Agent 预设**，把默认预设改为 **PTC 创造模式**，之后新建的会话都会使用它。

已有会话保持其启动时的预设；改动只影响之后创建的会话。

## 模型看到什么

- 系统提示中的人格说明与创造模式相同（“You are a coding agent powered by the {{model}} model. You help the user customize DeepSeek Harness itself.”）。
- 工具目录里只有 `run_code` 一个可直接调用的工具；创造模式的全部工具以生成的 TypeScript SDK 形式出现在程序中，例如：

```ts
return await tools.pwsh({ command: 'Get-ChildItem', description: 'List files' })
```

- 创造模式的计划模式、上下文压缩、子 Agent、`skill`、`present`、插件管理、`cordis_inspect`、工作流等工具，均通过该 SDK 调用。

## 说明与限制

- 本包只新增预设声明，不包含运行时插件代码；预设的每一行都复用发行版自带的 `@deepseek-ai/*` 包。
- 与内置 PTC 预设不同，本预设保留创造模式的工作流工具（`workflow`）和插件管理工具，因为它们属于创造模式的工具集；它们同样只能在 `run_code` 中调用。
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
