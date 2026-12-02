<div align="center">

> **Pi-Desktop-Plus 分支：** 应用 ID 为 `cn.sakura.pi-desktop`，数据隔离在
> `~/.pi-desktop-plus`，发布源为 `SakuraLoveSmile/PI-Desktop`。不会自动导入原版数据。
> Plus 安装包尚未完成发布验收。

<img src="docs/image/readme/logo.png" alt="Pi-Desktop-Plus" width="108" />

# Pi-Desktop-Plus

### 可拆卸的 AI Agent 桌面工作台

**把项目、Agent、模型、插件和工作流，装进一个长期可用的桌面环境。**

本地优先 · 模型自由 · 插件驱动 · macOS / Windows / Linux

<br />

[![Stars](https://img.shields.io/github/stars/SakuraLoveSmile/PI-Desktop?style=flat\&label=stars)](https://github.com/SakuraLoveSmile/PI-Desktop/stargazers)
[![CI](https://github.com/SakuraLoveSmile/PI-Desktop/actions/workflows/ci.yml/badge.svg)](https://github.com/SakuraLoveSmile/PI-Desktop/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/SakuraLoveSmile/PI-Desktop)](LICENSE)
[![Reddit](https://img.shields.io/badge/Reddit-r%2FAIUO-FF4500?logo=reddit\&logoColor=white)](https://www.reddit.com/r/AIUO/)
[![QQ 群：点击加入 PI-Desktop 开发者交流群](https://img.shields.io/badge/QQ-%E5%8A%A0%E5%85%A5%E5%BC%80%E5%8F%91%E8%80%85%E4%BA%A4%E6%B5%81%E7%BE%A4-12B7F5?logo=tencentqq&logoColor=white)](https://qm.qq.com/q/iWP8i0XxIc)

<br />

**[本地开发](#开发者)** ·
[上游文档](https://pi-docs.aiuo.net/) ·
[插件开发](docs/plugin-development.md) ·
[界面预览](docs/guide/screenshots.md) ·
[English](README.md)

<br />

<img src="docs/image/readme/home.webp" alt="Pi-Desktop-Plus" width="94%" />

<br />

**你的项目留在本地 · 你的模型由你选择 · 你的工作台由你组装**

</div>

---

## 为什么是 Pi-Desktop-Plus？

终端 Agent 擅长执行，IDE Agent 擅长嵌入编辑器。

Pi-Desktop-Plus 想做得更进一步：

> **给 AI Agent 一个独立、长期、可扩展的桌面工作空间。**

<table>
<tr>

<td width="25%" valign="top">

### 独立工作台

不依附某个 IDE 或 Terminal。

Project、Session、Review、Preview 与 Agent 都有自己的空间。

</td>

<td width="25%" valign="top">

### 插件驱动

插件扩展的不只是 Agent。

面板、视图、Widget、Tool、MCP、主题与后台服务都可以插件化。

</td>

<td width="25%" valign="top">

### Agent 编排

一个 Agent 不够，就拆开做。

Subagent 与 Worker Session 可以承担独立任务并行工作。

</td>

<td width="25%" valign="top">

### 模型自由

云端、本地、自建网关、Compatible API。

模型随时换，工作流不用换。

</td>

</tr>
</table>

<div align="center">

**它不是某个模型的壳，也不是某个 IDE 的插件。**

### 它是承载 Agent 工作流的桌面平台。

</div>

> [!NOTE]
> **Pi-Desktop-Plus 目前仍处于 Early Preview。** 已可用于真实开发工作流，部分 API、插件接口与桌面能力仍在持续演进。

> **当前发布线：0.15.x（Early Preview）。**

0.15.31 的专家团工作台集中显示成员、任务和进度。输入区可以展开 Goal 的步骤，也能看到 Magpie 当前的推理强度。Goal 结束后会清除对应的“正在处理…”提示，在包含许多表格的长对话中打开侧边栏也更流畅。

0.15.30 重构了上下文洞察：上下文占用、构成、请求趋势和本次请求放在一起，请求统一由一条请求栏选择。总览只保留一张用量图与最近 12 周热力图，两者都只读用量历史，会话改为可排序、可搜索的表格。

0.15.29 将同一项目中打开的文件夹归到一行侧栏。即使原目录已由另一个仓库使用，也可以在「设置 → 项目归档」找回历史对话。

0.15.24 统一了输入框周围控件的样式：下方的“+”菜单、智能体菜单和模型菜单共用一种外观，
上方的项目、位置和分支菜单使用同一种行样式并会写明菜单不可用的原因，用量读数移入输入框
上方的条，发送和停止按钮改为圆形。

0.15.23 打磨了两处细节：通知铃铛上的未读标记改为铃铛右上角的圆点并随字号缩放，
活动面板里目标下方的进度条和报告徽章下移了一点，目标行的悬停高亮不再碰到它们。

0.15.22 把对话旁的活动面板重构为可拖动排序的一组分区，新增列出会话中本地服务器的“服务器”分区，
并支持从回复中复制或下载图片；对话标题栏的操作也不再与侧边面板开关重叠。

0.15.21 把输入框下方的读数条重构为三组居中读数：会话轮数与步数旁是最新的每秒 token 数，会话累计 token 与缓存命中率，
以及保留已用/剩余标签和百分比的环形上下文计量；上下文弹层新增分段占用条和系统提示词、工具定义、对话消息三行图例。

0.15.20 让外壳读作连续的整体：记录不再为每条消息下方的悬停操作预留隐形条，输入框的工作区条成为同一张卡的头部带，
设置把每节的行收进带安静分隔线的同一张卡片，首页的开始使用清单改为柔和实底底板而非一圈轮廓。

0.15.19 打磨了界面：团队面板的状态标签和任务详情卡、聊天里的目标报告卡片以及插件主题卡片，
现在按设计显示字重、强调色和边框；浅色主题下的次要说明文字更易阅读，并新增一条 lint 守卫，防止设计令牌再次失配。

0.15.18 让目标报告更容易一眼看清：首屏只显示“结果”和“下一步”，摘要、执行记录、证据与限制收进默认折叠的“完整报告”，
时长改为实际工作时间，而不是从开始到结束的跨度。

0.15.17 让外部调度台查看目标受阻原因、补充材料后继续同一目标，或明确接受当前结果；
接受现状会保留未通过项，记录为用户确认结束，不会冒充验证通过。

0.15.14 让未签名 macOS 版本可以在应用内就地更新：开启自动更新后，应用会从 GitHub 下载新版本，
校验 SHA-512 与大小，并在你点击“重启以更新”时完成安装，同时保留一份旧版本备份。默认仍为手动更新，
本版本的首次安装仍需手动下载。Developer ID 签名的版本仍自动应用内更新；
Windows 与 Linux 的更新行为不变。个人使用的 Apple Silicon 版本仍未经公证，
需要手动下载和安装。目标验证会先备份，再将本地档案升级为 Plus P10；
降级到旧版前需要恢复升级前档案。

---

## 插件不是附加功能，而是工作台的一部分

Pi-Desktop-Plus 的 Core 负责提供稳定底座。

**真正属于你的工作流，由插件组合出来。**

<table>
<tr>

<td width="33%" valign="top">

### Agent

扩展 Agent 能力

**Agent Tools**
**Skills**
**Completion**
**pi Extensions**

</td>

<td width="33%" valign="top">

### Workspace

扩展整个桌面

**Commands**
**Panels**
**Work Panel Views**
**Floating Widgets**
**Themes**

</td>

<td width="33%" valign="top">

### Platform

扩展运行平台

**MCP Servers**
**Resident Services**
**Plugin Message Bus**

</td>

</tr>
</table>

插件不必只是“给 Agent 多加一个 Tool”。

它可以是一整个产品：

```text
Voice Agent
├── Floating Widget
├── Speech Service
├── Agent Tool
└── Commands

GitHub Workspace
├── Work Panel
├── MCP Server
├── Agent Tools
└── Background Service

Session Analytics
├── Dashboard
├── Commands
└── Workspace View
```

### 插件能做什么？

| 能力                  | 用途                  |
| ------------------- | ------------------- |
| **Command**         | 向全局命令系统添加操作         |
| **Panel**           | 创建独立插件界面            |
| **Floating Widget** | 创建语音球、状态窗、计时器等悬浮界面  |
| **Work Panel View** | 向右侧工作区加入新视图         |
| **Agent Tool**      | 注册 Agent 可调用工具      |
| **Completion**      | 调用用户已经配置的模型         |
| **Skill**           | 为 Agent 提供可复用能力与工作流 |
| **Theme**           | 修改工作台视觉             |
| **MCP Server**      | 接入本地或远程 MCP         |
| **Service**         | 运行常驻后台任务            |
| **Message Bus**     | 在插件之间传递消息           |

插件可以通过 `.piplug` 分发，也可以从插件市场安装。

<div align="center">

### [开发一个插件 →](docs/plugin-development.md)

</div>

---

## 一个底座，组装不同的工作流

```text
                         Pi-Desktop-Plus
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
        Agent            Workspace           Platform
          │                  │                  │
     Agent Tools           Panels              MCP
       Skills             Widgets            Services
     Subagents             Views            Message Bus
   pi Extensions          Themes
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
                       Your Workflow
```

Pi-Desktop-Plus 可以只是一个 Coding Agent。

也可以被组装成：

**AI 开发工作台 · Voice Agent · DevOps Console · GitHub Workspace · 数据分析助手 · 多 Agent 调度中心 · 自动化平台**

> **Core 提供底座，插件决定它最终长什么样。**

---

## 三种工作方式

<table>
<tr>

<td width="33%" valign="top">

### Agent

**你给任务，它直接做。**

读代码、改文件、跑命令、测试、持续迭代。

适合日常开发。

</td>

<td width="33%" valign="top">

### Plan

**它先给方案，你确认后再执行。**

先研究项目，再生成实施计划。

适合重构与高风险修改。

</td>

<td width="33%" valign="top">

### Goal

**你定义结果，它决定路径。**

锁定目标与验收条件，其余交给 Agent。

适合复杂与长期任务。

</td>

</tr>
</table>

高权限操作始终经过 Pi-Desktop-Plus 的 Permission Layer。

---

## 一个 Agent 不够，就拆开做

复杂任务不应该全部挤在一个 Context 里。

Pi-Desktop-Plus 提供两层任务拆分能力。

### Subagents

把独立工作交给后台 Agent：

**代码调查 · 独立实现 · 测试分析 · Research · Review**

每个 Subagent 拥有独立 Context，完成后将结果返回主 Agent。

### Session Orchestrator

需要更完整、更长期的并行任务时，可以继续拆成多个 Worker Session。

```text
Main Session
│
├── Worker A
│   └── Frontend
│
├── Worker B
│   └── Backend
│
├── Worker C
│   └── Tests
│
└── Worker D
    └── Review
```

Worker 是完整的 Pi-Desktop-Plus Session：

**独立 Context · 独立运行 · 可直接查看 · 可持续接受任务 · 保留完整 Transcript**

<table>
<tr>

<td width="50%">

<img src="docs/image/readme/session-orchestrator-overview.png" alt="Session Orchestrator" />

<p align="center"><sub>一个 Session 编排多个 Worker</sub></p>

</td>

<td width="50%">

<img src="docs/image/readme/session-orchestrator-worker.png" alt="Worker Session" />

<p align="center"><sub>每个 Worker 都是完整、可查看的 Session</sub></p>

</td>

</tr>
</table>

<div align="center">

**从「一个 Agent 帮我写代码」，走向「多个 Agent 分工完成任务」。**

</div>

---

## 为持续工作而设计

Pi-Desktop-Plus 围绕：

<div align="center">

### Project → Session → Agent → Work

</div>

而不是围绕一次性聊天窗口设计。

支持：

* 多 Project / 多 Session
* Pin / Archive / Branch / Search
* Agent 运行时继续 Queue Prompt
* 使用 `@` 引用项目文件
* Slash Commands
* Diff Review
* Command Output
* Work Panel
* Streaming Checkpoint
* 异常后尽可能恢复任务现场

**Session 可以跨多次启动持续工作。**

---

## 看见 Agent 在做什么

<table>
<tr>

<td width="50%">

<img src="docs/image/readme/chat_en.png" alt="Pi-Desktop-Plus Session" />

<p align="center"><sub>长期 Session，而不是一次性对话</sub></p>

</td>

<td width="50%">

<img src="docs/image/readme/model_en.png" alt="Pi-Desktop-Plus Model" />

<p align="center"><sub>在 Session 中直接切换模型与推理等级</sub></p>

</td>

</tr>

<tr>

<td width="50%">

<img src="docs/image/readme/plugins_en.png" alt="Pi-Desktop-Plus Plugins" />

<p align="center"><sub>插件市场：扩展 Agent，也扩展整个桌面</sub></p>

</td>

<td width="50%">

<img src="docs/image/readme/addmodel_en.png" alt="Pi-Desktop-Plus Providers" />

<p align="center"><sub>连接 Provider、Gateway 或本地模型</sub></p>

</td>

</tr>
</table>

<div align="center">

**[查看更多界面 →](docs/guide/screenshots.md)**

</div>

---

## 模型可以换，工作流不用换

Pi-Desktop-Plus 不把 Agent 工作流绑定到某一家模型厂商。

支持：

**OpenAI · Anthropic · OpenAI Compatible API · 自建 Gateway · Ollama · LM Studio · Local Model**

每个模型都可以独立配置：

**Provider · Model ID · Context Window · 最大输出 · Reasoning / Thinking · Temperature · OAuth · API Key · Endpoint**

不同 Session 可以使用不同模型。

同一个 Session 也可以随时切换。

```text
Planning     → Model A
Coding       → Model B
Review       → Model C
Private Task → Local Model
```

> **模型是可以替换的组件，而不是工作流本身。**

---

## 已经在用其他 Coding Agent？

已有工作不需要从零开始。

Pi-Desktop-Plus 可以导入本地 Session：

**Claude Code · Codex · OpenCode · Pi**

---

## Local-first

Pi-Desktop-Plus 不要求你把开发环境搬到我们的云端。

| 数据                   | 默认行为               |
| -------------------- | ------------------ |
| Project              | 本地                 |
| Session              | 本地                 |
| Settings             | 本地                 |
| Logs                 | 本地                 |
| API Credentials      | OS Keychain        |
| Pi-Desktop-Plus Telemetry | 无                  |
| Model Request        | 直接发送到你配置的 Provider |

**无需 Pi-Desktop-Plus 账号。**

**无需经过 Pi-Desktop-Plus 云端 Relay。**

使用远程模型时，请求所需 Context 会直接发送给对应 Provider。

---

## 权限属于你

Agent 可以读取文件、修改代码、运行命令、调用 Tool、使用扩展和委派任务。

高权限操作仍然经过 Permission Layer：

```text
Agent
  ↓
Tool Request
  ↓
Permission Layer
  ↓
Allow / Ask / Deny
  ↓
Execution
```

**你决定每个 Session 拥有多少自主权。**

---

## 开始使用

<table>
<tr>

<td width="25%" valign="top">

### 01

**下载**

安装 Pi-Desktop-Plus

</td>

<td width="25%" valign="top">

### 02

**连接模型**

配置 Provider

</td>

<td width="25%" valign="top">

### 03

**打开项目**

选择本地 Repository

</td>

<td width="25%" valign="top">

### 04

**开始工作**

Agent / Plan / Goal

</td>

</tr>
</table>

<div align="center">

### [本地开发 Pi-Desktop-Plus →](#开发者)

**macOS · Windows · Linux**

</div>

### 安装包

| Platform | Architecture  | Package                                 |
| -------- | ------------- | --------------------------------------- |
| macOS    | Apple Silicon | `.dmg` / `.zip`                         |
当前分支的发布流程仅提供 macOS Apple Silicon 安装包。个人使用的发布明确允许
未签名、未经公证的构建，需手动下载、安装和更新；其他源码支持的平台暂无此流程发布的工件。

<details>
<summary><strong>Linux Compatibility</strong></summary>

<br />

Linux 软件包（x64 与 arm64）需要 **glibc 2.35+**。

常见支持版本：

* Ubuntu 22.04+
* Debian 12+
* Fedora 36+

检查当前版本：

```bash
ldd --version
```

</details>

---

## Built on Pi

Pi-Desktop-Plus 构建在 [pi](https://github.com/badlogic/pi-mono) 生态之上。

Agent Runtime 使用：

* `pi-ai`
* `pi-agent-core`
* `pi-coding-agent`

> **Pi 提供 Agent Engine，Pi-Desktop-Plus 在其上构建 Desktop Workspace、Session、权限、插件与 Agent 编排。**

---

## 开发者

Pi-Desktop-Plus 也可以作为开发者构建 Agent 产品的宿主平台。

你可以开发：

**Plugin · MCP Server · Skill · Agent Tool · pi Extension · Theme · Panel · Floating Widget · Background Service**

### 插件快速开始

内置模板：

* `panel-basic`
* `agent-tool-basic`
* `skill-pack`
* `full-demo`

创建完成后即可作为 Development Plugin 加载。

**[Plugin Development Guide →](docs/plugin-development.md)**

### 从源码运行

<details>
<summary><strong>Development Setup</strong></summary>

<br />

#### Requirements

* Node.js `>=22.19`
* pnpm `>=10`
* Stable Rust Toolchain

#### Start

```bash
git clone https://github.com/SakuraLoveSmile/PI-Desktop.git
cd Pi-Desktop-Plus

pnpm install

cargo build -p host-core
pnpm build:js

pnpm dev
```

#### Validate

```bash
pnpm typecheck
pnpm lint
pnpm test
```

</details>

### 云端安装包构建与发布

保留 `pnpm dev` 和常规源码编译，用于本地开发。安装包和 Release 包（包括
`pack --dir` 解包产物）仅在 GitHub 托管的 Actions runner 中构建。

```bash
gh workflow run release.yml --ref main -f sign_macos=false
```

该命令只生成经过验证的 Actions 候选工件，不发布 GitHub Release 或更新源。
正式发布先通过 PR 合并版本准备，再对干净的 main 合并提交打标签并通过云端检查。
macOS 默认要求签名和公证；仓库明确启用个人使用的未签名发布时除外。
操作步骤见[发布手册](docs/spec/06-delivery/06-release-runbook.md)。

### 文档

[Documentation](https://pi-docs.aiuo.net/) ·
[Architecture](docs/spec/02-architecture/01-architecture.md) ·
[Specification](docs/spec/README.md) ·
[Plugin Development](docs/plugin-development.md) ·
[E2E Test Plan](docs/spec/06-delivery/04-e2e-test-plan.md) ·
[Release Runbook](docs/spec/06-delivery/06-release-runbook.md) ·
[AGENTS.md](AGENTS.md)

---

## Contributing

欢迎：

**Issues · Pull Requests · Plugins · Skills · MCP Integrations · Documentation · Translations**

对于相对独立的新能力，优先考虑一个问题：

> **它是否更适合作为一个 Plugin？**

让 Core 保持克制，让生态持续生长。

**[提交 Issue](https://github.com/SakuraLoveSmile/PI-Desktop/issues/new/choose)** ·
[查看 Issues](https://github.com/SakuraLoveSmile/PI-Desktop/issues) ·
[开发插件](docs/plugin-development.md)

---

## 项目趋势

<div align="center">

<a href="https://trendshift.io/repositories/178787?utm_source=repository-badge&amp;utm_medium=badge&amp;utm_campaign=badge-repository-178787">
<img src="https://trendshift.io/api/badge/repositories/178787" alt="Pi-Desktop-Plus on Trendshift" width="230" height="51" />
</a>

</div>

---

## 友情链接

[Linux.Do](https://linux.do/) — 新的理想型社区

---

## Model Acknowledgements

> **Not by a lone genius, but by a token-powered construction crew.**

Pi-Desktop-Plus 的开发过程中使用了来自多个 Provider 的模型。

累计模型使用量已超过 **27 Billion Tokens**。

感谢参与构建 Pi-Desktop-Plus 的每一位贡献者，以及陪我们一起写下这些代码的模型。

---

## License

Pi-Desktop-Plus 使用 **GNU Lesser General Public License v3.0**。

详见 [LICENSE](LICENSE)。

---

<div align="center">

<img src="docs/image/readme/logo.png" alt="Pi-Desktop-Plus" width="72" />

## Pi-Desktop-Plus

### Build your own Agent workspace.

**你的模型 · 你的 Agent · 你的插件 · 你的工作台**

<br />

**[本地开发](#开发者)** ·
[Documentation](https://pi-docs.aiuo.net/) ·
[Build a Plugin](docs/plugin-development.md)

<br /><br />

<sub>Local-first · Model-agnostic · Plugin-powered</sub>

</div>

### 专家团运行上限

在「设置 → 专家团 → 用户级」调整团队运行上限。默认启用：6 小时提醒
收尾，10 小时暂停。墙钟从当前任务实际开始执行时计起；暂停、重启和专家
邮件不会清零。完成且空闲的团队不会被告警唤醒。

到达硬上限后，团队停止接收新执行，当前工具批次自然结束；后台进程仍运行。
正在执行的 Goal 转为中断，团队面板会区分「安全收尾中」和「已暂停」。先
延长或关闭限额，再点击「恢复团队」继续原周期；新建会话可开始独立周期。
限额设置不会变更工具权限、Shell 配额或超时。
