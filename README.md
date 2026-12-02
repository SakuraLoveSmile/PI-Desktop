<div align="center">

> **Pi-Desktop-Plus fork:** independent application ID `cn.sakura.pi-desktop`,
> isolated data under `~/.pi-desktop-plus`, and releases from
> `SakuraLoveSmile/PI-Desktop`. Upstream PI-Desktop profiles are not imported.
> Plus binaries have not yet passed release qualification.

<img src="docs/image/readme/logo.png" alt="Pi-Desktop-Plus" width="108" />

# Pi-Desktop-Plus

### A modular desktop workspace for AI agents

**Bring projects, agents, models, plugins, and workflows into one persistent desktop environment.**

Local-first · Model-agnostic · Plugin-powered · macOS / Windows / Linux

<br />

[![Stars](https://img.shields.io/github/stars/SakuraLoveSmile/PI-Desktop?style=flat\&label=stars)](https://github.com/SakuraLoveSmile/PI-Desktop/stargazers)
[![CI](https://github.com/SakuraLoveSmile/PI-Desktop/actions/workflows/ci.yml/badge.svg)](https://github.com/SakuraLoveSmile/PI-Desktop/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/SakuraLoveSmile/PI-Desktop)](LICENSE)
[![Reddit](https://img.shields.io/badge/Reddit-r%2FAIUO-FF4500?logo=reddit\&logoColor=white)](https://www.reddit.com/r/AIUO/)

<br />

**[Develop locally](#for-developers)** ·
[Upstream documentation](https://pi-docs.aiuo.net/) ·
[Build a Plugin](docs/plugin-development.md) ·
[Screenshots](docs/guide/screenshots.md) ·
[简体中文](README.zh-CN.md)

<br />

<img src="docs/image/readme/home.webp" alt="Pi-Desktop-Plus" width="94%" />

<br />

**Your projects stay local · Your models stay replaceable · Your workspace stays yours**

</div>

> **Current release line: 0.15.x (Early Preview).**

Version 0.15.31 brings members, tasks and progress together in the Expert Team workbench. The composer shows Goal steps and Magpie’s current reasoning level. A finished Goal clears its activity indicator, and the sidebar opens more smoothly in long conversations with many tables.

Version 0.15.30 rebuilds context insights around what the context holds: the space in use, its composition, the request trend and the current request sit together, and one request bar picks the request. The overview keeps one usage chart and a 12-week heatmap built from usage history, with sessions in a sortable, searchable table.

Version 0.15.29 groups the open folders of a project in one sidebar row. Older conversations are available in Settings → Project archive, including when their original folder now belongs to another repository.

Version 0.15.24 gives the controls around the input box one look: the + menu, the agent
menu and the model menu share one style, the project, location and branch menus above the
box use one row layout and say why a menu cannot be used, the usage read-out moved into
the strip above the box, and Send and Stop are round buttons.

Version 0.15.23 refines two small things: the unread badge on the notification bell is
now a dot on the bell's upper-right corner that follows your font size, and the progress
bar and report badge under a Goal in the activity panel sit a little lower, so the row's
hover highlight no longer touches them.

Version 0.15.22 rebuilds the activity panel beside the conversation as a stack of
sections you can drag into your own order, adds a Servers section for the local
servers running in the session, and lets you copy or download images from replies.
The conversation title bar's actions also stay clear of the side-panel toggle.

Version 0.15.21 rebuilds the composer's read-out strip as three centered groups:
session rounds and steps beside the latest tokens-per-second, cumulative session
tokens with the cache-hit rate, and a ring context meter with its Used/Remaining
label and percentage. The context popover gains a segmented occupancy bar and a
three-row legend for the system prompt, tool definitions and conversation messages.

Version 0.15.20 makes the shell read as one continuous surface: the transcript
no longer reserves an invisible band under every message for hover actions, the
composer's workspace strip becomes the header band of a single card, Settings
groups each section's rows into one card with quiet dividers, and the home start
checklist is a soft filled plate instead of an outline.

Version 0.15.19 polishes the interface: the Team panel's status labels and task
detail cards, the Goal report card in chat and the plugin theme cards now render
the weights, accent colours and borders they were designed with, quiet text in
the light theme is easier to read, and a new lint guard keeps the design tokens
from drifting again.

Version 0.15.18 makes the Goal report easier to read at a glance: it opens on the
Result and the Next steps, keeps the summary, execution record, evidence and
limitations in one collapsed Full report, and shows active working time instead
of the span from start to finish.

Version 0.15.17 lets external controllers inspect blocked Goal reasons, continue
the same Goal with supplemental material, or explicitly accept its current
unverified result while retaining unmet checks.

Version 0.15.14 lets unsigned macOS builds update in place: with automatic
updates turned on, the app downloads the release from GitHub, checks its
SHA-512 and size, and installs it when you click Restart to update, keeping one
backup of the previous app. Manual stays the default, and the first install of
this version is still a manual download. Developer ID-signed builds keep
automatic in-app updates; Windows and Linux delivery is unchanged. Personal-use Apple
Silicon builds remain unnotarized and require manual download and installation.
Goal verification upgrades local profiles to Plus schema P10 behind a migration
backup; older builds require restoring the pre-upgrade profile before
downgrading.

---

## Why Pi-Desktop-Plus?

Terminal agents are great at execution. IDE agents are great at living inside an editor.

Pi-Desktop-Plus goes one step further:

> **Give AI agents a persistent, independent, and extensible desktop workspace of their own.**

<table>
<tr>

<td width="25%" valign="top">

### Independent Workspace

No dependency on a specific IDE or terminal.

Projects, sessions, reviews, previews, and agents all live in their own workspace.

</td>

<td width="25%" valign="top">

### Plugin-Powered

Plugins extend more than the agent.

Add panels, views, widgets, tools, MCP servers, themes, and background services.

</td>

<td width="25%" valign="top">

### Agent Orchestration

One agent is not always enough.

Delegate to Subagents or coordinate full Worker Sessions in parallel.

</td>

<td width="25%" valign="top">

### Model Freedom

Cloud models, local models, custom gateways, compatible APIs.

Switch models without rebuilding your workflow.

</td>

</tr>
</table>

<div align="center">

**It is not a wrapper around one model. It is not another IDE extension.**

### It is a desktop platform for agent workflows.

</div>

---

## Plugins are part of the workspace, not an afterthought

Pi-Desktop-Plus keeps the Core focused.

**Your actual workflow is assembled through extensions.**

<table>
<tr>

<td width="33%" valign="top">

### Agent

Extend what the agent can do

**Agent Tools**
**Skills**
**Completion**
**pi Extensions**

</td>

<td width="33%" valign="top">

### Workspace

Extend the desktop itself

**Commands**
**Panels**
**Work Panel Views**
**Floating Widgets**
**Themes**

</td>

<td width="33%" valign="top">

### Platform

Extend the runtime

**MCP Servers**
**Resident Services**
**Plugin Message Bus**

</td>

</tr>
</table>

A plugin does not have to be “just another tool.”

It can be an entire product:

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

### What can a plugin add?

| Capability          | What it enables                                                |
| ------------------- | -------------------------------------------------------------- |
| **Command**         | Add actions to the global command system                       |
| **Panel**           | Open a standalone plugin interface                             |
| **Floating Widget** | Build voice orbs, status lights, timers, and other floating UI |
| **Work Panel View** | Add new views to the right-side workspace                      |
| **Agent Tool**      | Register tools callable by the agent                           |
| **Completion**      | Use the models already configured by the user                  |
| **Skill**           | Add reusable agent capabilities and workflows                  |
| **Theme**           | Customize workspace appearance                                 |
| **MCP Server**      | Connect local or remote MCP servers                            |
| **Service**         | Run persistent background work                                 |
| **Message Bus**     | Let plugins communicate with each other                        |

Plugins can be distributed as `.piplug` packages or installed through the marketplace.

<div align="center">

### [Build your first plugin →](docs/plugin-development.md)

</div>

---

## One foundation, many workflows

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

Pi-Desktop-Plus can simply be your coding agent.

Or you can turn it into:

**AI Development Workspace · Voice Agent · DevOps Console · GitHub Workspace · Data Assistant · Multi-Agent Control Center · Automation Platform**

> **The Core provides the foundation. Plugins decide what your workspace becomes.**

---

## Three ways to work

<table>
<tr>

<td width="33%" valign="top">

### Agent

**Give it a task. Let it work.**

Read code, edit files, run commands, test, and iterate.

Best for day-to-day development.

</td>

<td width="33%" valign="top">

### Plan

**Review the approach before execution.**

The agent studies the project first and produces an implementation plan.

Best for refactors and high-risk changes.

</td>

<td width="33%" valign="top">

### Goal

**Define the outcome. Let the agent choose the path.**

Lock the objective and acceptance criteria, then let the agent drive execution.

Best for complex and long-running tasks.

</td>

</tr>
</table>

Privileged operations still pass through Pi-Desktop-Plus's permission layer.

---

## When one agent is not enough

Complex work should not be forced into one context window.

Pi-Desktop-Plus provides two levels of delegation.

### Subagents

Delegate independent work to background agents:

**Code exploration · Implementation · Test analysis · Research · Review**

Each Subagent gets its own context and reports the result back to the parent agent.

### Session Orchestrator

For longer-lived work, delegate to full Worker Sessions.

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

Workers are full Pi-Desktop-Plus sessions:

**Independent context · Independent execution · Directly inspectable · Reusable · Full transcript**

<table>
<tr>

<td width="50%">

<img src="docs/image/readme/session-orchestrator-overview.png" alt="Session Orchestrator" />

<p align="center"><sub>Coordinate multiple Worker Sessions from one parent Session</sub></p>

</td>

<td width="50%">

<img src="docs/image/readme/session-orchestrator-worker.png" alt="Worker Session" />

<p align="center"><sub>Each Worker remains a full, inspectable Session</sub></p>

</td>

</tr>
</table>

<div align="center">

**Move from “one agent helps me code” to “multiple agents divide and complete the work.”**

</div>

---

## Built for work that lasts

Pi-Desktop-Plus is organized around:

<div align="center">

### Project → Session → Agent → Work

</div>

—not around disposable chat threads.

You can:

* Manage multiple projects and sessions
* Pin, archive, branch, and search sessions
* Queue prompts while an agent is already running
* Reference project files with `@`
* Use slash commands
* Review diffs
* Inspect command output
* Work with the right-side Work Panel
* Keep streaming checkpoints
* Recover interrupted work whenever possible

**A Session can continue across multiple app launches.**

---

## See what the agent is doing

<table>
<tr>

<td width="50%">

<img src="docs/image/readme/chat_en.png" alt="Pi-Desktop-Plus Session" />

<p align="center"><sub>Persistent Sessions instead of disposable chats</sub></p>

</td>

<td width="50%">

<img src="docs/image/readme/model_en.png" alt="Pi-Desktop-Plus Model" />

<p align="center"><sub>Switch models and reasoning levels inside the Session</sub></p>

</td>

</tr>

<tr>

<td width="50%">

<img src="docs/image/readme/plugins_en.png" alt="Pi-Desktop-Plus Plugins" />

<p align="center"><sub>A plugin marketplace that extends both the agent and the desktop</sub></p>

</td>

<td width="50%">

<img src="docs/image/readme/addmodel_en.png" alt="Pi-Desktop-Plus Providers" />

<p align="center"><sub>Connect your own provider, gateway, or local model</sub></p>

</td>

</tr>
</table>

<div align="center">

**[Explore more screenshots →](docs/guide/screenshots.md)**

</div>

---

## Swap the model, keep the workflow

Pi-Desktop-Plus does not tie your workflow to a single model vendor.

Use:

**OpenAI · Anthropic · OpenAI-Compatible APIs · Custom Gateways · Ollama · LM Studio · Local Models**

Configure each model independently:

**Provider · Model ID · Context Window · Output Limit · Reasoning / Thinking · Temperature · OAuth · API Key · Endpoint**

Different Sessions can use different models.

The same Session can switch models at any time.

```text
Planning     → Model A
Coding       → Model B
Review       → Model C
Private Task → Local Model
```

> **The model is a replaceable component of the workflow — not the workflow itself.**

---

## Already using another coding agent?

Keep your existing work.

Pi-Desktop-Plus can import local sessions from:

**Claude Code · Codex · OpenCode · Pi**

---

## Local-first

Pi-Desktop-Plus does not require you to move your development environment into our cloud.

| Data                 | Default behavior                          |
| -------------------- | ----------------------------------------- |
| Projects             | Local                                     |
| Sessions             | Local                                     |
| Settings             | Local                                     |
| Logs                 | Local                                     |
| API credentials      | OS Keychain                               |
| Pi-Desktop-Plus telemetry | None                                      |
| Model requests       | Sent directly to your configured provider |

**No mandatory Pi-Desktop-Plus account.**

**No mandatory Pi-Desktop-Plus relay.**

When using a remote model, the context required for the request is sent directly to that provider.

---

## You control the permissions

Agents can read files, edit code, run commands, call tools, use extensions, and delegate work.

Privileged operations still pass through the permission layer:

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

**You decide how much autonomy each Session gets.**

---

## Get started

<table>
<tr>

<td width="25%" valign="top">

### 01

**Download**

Install Pi-Desktop-Plus

</td>

<td width="25%" valign="top">

### 02

**Connect a model**

Configure a Provider

</td>

<td width="25%" valign="top">

### 03

**Open a project**

Choose a local repository

</td>

<td width="25%" valign="top">

### 04

**Start working**

Agent / Plan / Goal

</td>

</tr>
</table>

<div align="center">

### [Develop Pi-Desktop-Plus locally →](#for-developers)

**macOS · Windows · Linux**

</div>

### Packages

| Platform | Architecture  | Package                                 |
| -------- | ------------- | --------------------------------------- |
| macOS    | Apple Silicon | `.dmg` / `.zip`                         |
The current fork release workflow publishes macOS Apple Silicon packages only.
Personal-use releases explicitly allow unsigned, non-notarized builds and require
manual download, installation and updates. Other source-supported platforms do
not currently have published assets from this workflow.

<details>
<summary><strong>Linux Compatibility</strong></summary>

<br />

Linux packages require **glibc 2.35+**.

Common supported distributions include:

* Ubuntu 22.04+
* Debian 12+
* Fedora 36+

Check your current version with:

```bash
ldd --version
```

</details>

---

## Built on Pi

Pi-Desktop-Plus is built on the [pi](https://github.com/badlogic/pi-mono) ecosystem.

The Agent Runtime uses:

* `pi-ai`
* `pi-agent-core`
* `pi-coding-agent`

> **Pi provides the Agent Engine. Pi-Desktop-Plus builds the persistent desktop workspace, sessions, permissions, plugins, and agent orchestration around it.**

---

## For Developers

Pi-Desktop-Plus can also serve as a host platform for building agent products.

You can build:

**Plugins · MCP Servers · Skills · Agent Tools · pi Extensions · Themes · Panels · Floating Widgets · Background Services**

### Plugin quick start

Built-in templates include:

* `panel-basic`
* `agent-tool-basic`
* `skill-pack`
* `full-demo`

Plugins can be created and loaded directly as Development Plugins.

**[Plugin Development Guide →](docs/plugin-development.md)**

### Run from source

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

### Cloud installer builds and releases

Local development with `pnpm dev` and ordinary source compilation remains
supported. Installers and release packages, including unpacked `pack --dir`
output, are built only on GitHub-hosted Actions runners.

```bash
gh workflow run release.yml --ref main -f sign_macos=false
```

This creates a verified candidate bundle in Actions artifacts without publishing
a GitHub Release or updater feed. Formal releases use a version-preparation PR,
a tag on its clean merged main commit, and mandatory cloud verification. macOS
signing/notarization is required unless the repository explicitly enables the
personal-use unsigned lane. See the [Release Runbook](docs/spec/06-delivery/06-release-runbook.md).

### Documentation

[Documentation](https://pi-docs.aiuo.net/) ·
[Architecture](docs/spec/02-architecture/01-architecture.md) ·
[Specification](docs/spec/README.md) ·
[Plugin Development](docs/plugin-development.md) ·
[E2E Test Plan](docs/spec/06-delivery/04-e2e-test-plan.md) ·
[Release Runbook](docs/spec/06-delivery/06-release-runbook.md) ·
[AGENTS.md](AGENTS.md)

---

## Contributing

Contributions are welcome:

**Issues · Pull Requests · Plugins · Skills · MCP Integrations · Documentation · Translations**

For standalone capabilities, consider one question first:

> **Would this be better as a Plugin?**

Keep the Core focused. Let the ecosystem grow.

**[Report an Issue](https://github.com/SakuraLoveSmile/PI-Desktop/issues/new/choose)** ·
[Open Issues](https://github.com/SakuraLoveSmile/PI-Desktop/issues) ·
[Build a Plugin](docs/plugin-development.md)

---

## Project Trend

<div align="center">

<a href="https://trendshift.io/repositories/178787?utm_source=repository-badge&amp;utm_medium=badge&amp;utm_campaign=badge-repository-178787">
<img src="https://trendshift.io/api/badge/repositories/178787" alt="Pi-Desktop-Plus on Trendshift" width="230" height="51" />
</a>

</div>

---

## Friends

[Linux.Do](https://linux.do/) — A new ideal community

---

## Model Acknowledgements

> **Not by a lone genius, but by a token-powered construction crew.**

Pi-Desktop-Plus has been built with the help of models from multiple providers.

More than **27 billion tokens** have been used across development, refactoring, review, design, and debugging.

Thanks to every human contributor — and every model that helped us build it.

---

## License

Pi-Desktop-Plus is licensed under the **GNU Lesser General Public License v3.0**.

See [LICENSE](LICENSE) for details.

---

<div align="center">

<img src="docs/image/readme/logo.png" alt="Pi-Desktop-Plus" width="72" />

## Pi-Desktop-Plus

### Build your own Agent workspace.

**Your models · Your agents · Your plugins · Your workspace**

<br />

**[Develop locally](#for-developers)** ·
[Documentation](https://pi-docs.aiuo.net/) ·
[Build a Plugin](docs/plugin-development.md)

<br /><br />

<sub>Local-first · Model-agnostic · Plugin-powered</sub>

</div>
