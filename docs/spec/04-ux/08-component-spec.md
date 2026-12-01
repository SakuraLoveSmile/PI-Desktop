# 08. Component Spec

> Layout and IA reference: [01-ui-ia.md](01-ui-ia.md)  
> Design tokens and foundations: [07-ui-design-system.md](07-ui-design-system.md)  
> Interaction behavior: [09-interaction-patterns.md](09-interaction-patterns.md)


> Shell layout is Codex-aligned: left thread sidebar (240–520px, default 275px), main transcript, floating bottom composer with runtime mode/permission/model controls, and a compact action-only top bar. Prefer neutral charcoal surfaces over blue-slate chrome.
>
> **Precedence rule**: where a metric or copy string below disagrees with a
> Codex parity decision in [decisions-log §D](../08-meta/decisions-log.md)
> (D034+), the decision log wins — it tracks the live gold captures. Known
> updated values: sidebar 240–520px (default 275px), toolbar 46px (not 44px),
> composer placeholder per D094/D066, home empty stack and bottom composer per
> D111/D204/D206,
> Projects index table per D066/D133, settings full-page shell per D063 with the
> compact eight-destination directory from D090/D133/D166, and retained path-keyed
> project groups per D093 (which preserves D088's Temporary/exact-path boundary
> while restoring scoped project and conversation organization actions), and
> product branding/icon contract per D094/D160.

## 1. AppShell

### 1.1 Purpose

Outer frame that positions Topbar, Sidebar, MainChat, and WorkPanel. Owns resize logic, responsive collapse, and theme class.

### 1.2 Anatomy

```text
+------------------+------------------------------+------------------+
| Sidebar          | MainChat                     | WorkPanel        |
| (240–520px / 48px) | (flex-1)                   | (≥244px / dynamic|
|                  |                              |  hidden)         |
+------------------+------------------------------+------------------+
| Titlebar row: 46px, traffic lights at {x:16,y:16} (D034/D070)      |
+--------------------------------------------------------------------+
```

### 1.3 States

| State | Behavior |
|---|---|
| Default | Sidebar expanded, work panel hidden |
| Narrow (<640px) | Sidebar auto-collapses to icon rail |
| Work panel open in a fixed client area | Work panel keeps its committed width while MainChat keeps its 450px hard floor; the expanded sidebar yields first when the budget is exhausted |
| Preview (maximize) | MainChat is unmounted and the work panel fills the client area beside the sidebar; a window-level chrome row keeps shell actions and native window controls available |
| Fullscreen | Topbar remains; sidebar toggle and artifact-driven panel stay available |

### 1.4 Interactions

- Sidebar toggle: keyboard shortcut + icon button in the expanded
  sidebar header; the button moves to the main titlebar while collapsed. The
  collapse and expand use a mounted-then-animated dock transition (entrance
  `sidebar-in`, exit `sidebar-out` keyframes) that mirrors the work-panel dock:
  the aside stays in the tree through the exit keyframe, then unmounts
  (`is-exiting` flag + `animationend` guard, with a timeout fallback).
  Entrance requires an explicit `is-entering` phase from a collapsed-to-expanded
  change on the presented main shell. Initial mounting and return from Settings
  restore the full retained layout directly. Entering Settings cancels either
  pending phase, including during rapid navigation; no hidden shell is kept
  mounted solely to suppress animation.
- Sidebar width: the expanded column is user-resizable from 240px to 520px
  (default 275px) via the right-edge handle. Dragging below 160px collapses
  the sidebar and preserves the preferred expanded width (ADR 0141 / ADR 0290).
- Work panel collapse: the sole control is the viewport-fixed toggle in the
  window's top-right corner, available on every non-Settings route whether the
  panel is open or closed. It does not sit in the work-panel content header.
  Opening and collapsing change only the shell's internal flex allocation; the
  native window bounds stay unchanged.
- Work panel preview: the header maximize action temporarily unmounts MainChat
  and expands the panel across the client area beside the sidebar. A window-level
  46px chrome row keeps New Task/sidebar and native window controls, with
  pointer passthrough and no drag/no-drag rectangle outside its controls.
  The panel header alone owns dragging in the preview pane; its border box
  excludes the shell action lane in both sidebar states on every platform.
  On macOS, collapsed-sidebar preview reserves 88px in windowed mode and 8px
  in fullscreen through the shared `--ds-window-lead-inset` token — the
  traffic-light cluster's right edge (76px, from `@pi-desktop/shared`) plus a
  12px gap. The main process uses that same shared geometry.
- Work panel resize: its inner left-edge handle changes the committed panel
  width in the renderer, so dragging left gives the panel more internal space
  and dragging right returns space to MainChat (§5.4)
- Window resize: native edges and corners on all platforms resize the fixed
  application window; Windows keeps Electron's frameless hit test without its
  painted thick-frame rim;
  they never resize or reserve the work panel. Responsive layout follows
  [07-ui-design-system.md](07-ui-design-system.md) §10.1

### 1.5 Accessibility

- Landmark roles: `<nav>` for sidebar, `<main>` for chat, `<aside>` for work panel, `<header>` for topbar
- Tab sequence: topbar → sidebar → main chat → work panel → composer

### 1.6 MVP constraints

- Sidebar width is user-resizable from 240px to 520px (default 275px) and
  remains independent from the collapsed icon-rail state; the work panel remains adjustable from its own divider
- The main pane renders one active transcript and one selected workspace while
  the sidebar may retain several project tabs/groups
- Sidebar and work-panel dock transitions animate their flex allocation as well
  as opacity/transform feedback, so MainChat reflows over the motion duration
  rather than jumping before the first painted frame.
- `AppShell` owns low-frequency shell/navigation state only. Streamed
  `messages`, active-turn rendering, inline chat errors, and active permission
  projection are subscribed inside a memoized `ChatSurface`, so a token update
  cannot rerender Sidebar, WorkPanel, window chrome, global dialogs, or toasts.
- Session selection exposes the destination row immediately, coalesces hover/
  focus prefetches, and keeps at most five recently visited transcripts in
  renderer memory. Transcript IO and required workspace alignment may run in
  parallel; navigation generations ensure that only the newest selection can
  project session, workspace, messages, and work-panel context.
- `ChatSurface` mounts one `SessionPane` per retained session, keyed by session
  id and bounded to three panes (the visible one plus the two most recent). Each
  pane owns its transcript DOM, scroll position, and mounted-row window for its
  lifetime, so a switch is a visibility swap rather than a rebuild. Inactive panes
  stay mounted but are hidden with `visibility: hidden` +
  `content-visibility: hidden` — never `display: none`, which would destroy the
  layout box and its scroll offset — and are `aria-hidden` and non-interactive.
  Evicting a pane makes its session behave like a cold open on the next visit.
- A pane renders the store's live `messages` while its session is the active one
  and its retained snapshot otherwise, so no pane can show another session's rows.
  While a session is running, or still holds live rows the durable page has
  not caught up to, its renderer-owned live cache is the lower-water mark for
  revalidation: a durable `session.get` result may add newer completed rows
  but must not erase an in-flight or not-yet-flushed assistant/tool tail, and
  must keep live rows that the bounded page dropped in chronological order so
  the newest turn stays in the mounted trailing window (D317, D324). Deleting
  a session releases its pane, snapshot, and live cache.
- While a destination with no retained pane is resolving, `ChatSurface` keeps the
  visible pane on its own session, exposes `aria-busy`, and shows a 2px progress
  track; the destination pane is revealed only once it has committed. A warm
  destination is revealed with no busy affordance at all. Nothing is dimmed and no
  skeleton-to-transcript animation is inserted (ADR 0137).
- Settings, Plugins, and Scheduled are route-level lazy modules.
  Chat and shell chrome stay in the initial renderer bundle; first entry to a
  secondary destination shows a compact localized status indicator until its
  local chunk resolves.
- No status bar (deferred)

### 1.7 Platform application chrome

| Platform | Top-level chrome | Application menu |
|---|---|---|
| macOS | Native inset traffic lights at `{x:16,y:16}`; expanded sidebar Collapse control at right, with no logo/title; work-panel toggle is viewport-fixed at the window's top-right | System menu: PI-Desktop, File, Edit, View, Window, Help |
| Windows | Frameless 46px titlebar; sidebar actions at left; work-panel toggle then minimize/maximize/close stay viewport-fixed at the window's top-right | None inside the window |
| Linux | Frameless 46px titlebar; sidebar actions at left; work-panel toggle then minimize/maximize/close stay viewport-fixed at the window's top-right | None inside the window |

- macOS enables the native Electron `vibrancy: "sidebar"` source-list material
  with `visualEffectState: "followWindow"` and a transparent window backing
  (D348). `nativeTheme.themeSource` follows the app theme preference (`system` /
  `light` / `dark` / plugin base) so the material's light or dark plate matches
  the renderer. Vibrancy is re-applied only when that source changes; a missing
  plugin theme falls back to `system`. Main and settings navigation share the
  `.sidebar-surface` material, alongside any rendered `.sidebar-rail`; the
  settings shell ancestry is transparent but its content pane and titlebar stay
  opaque. The renderer adds a thin theme tint
  (`--ds-sidebar-glass-tint`, 40% dark / 55% light) plus a top/bottom sheen.
  The dock carries no seam or hairline: the glass meets the opaque main pane
  flush, so the only edge cue is the tint's natural change against the pane.
  The material carries the blur, so the tint must stay thin — the sheen is what
  keeps the surface reading as glass rather than a painted panel.
  `.main-pane`, `.main-titlebar`, and `.conversation-topbar` remain opaque
  `bg-primary` surfaces, so vibrancy does not spread across the whole window.
  Windows/Linux retain their existing opaque background and frameless behavior.
- The macOS system menu exposes New Task, Open Project, Settings, Command
  Palette, Sidebar, standard editing, zoom/fullscreen, window, Help, Logs, and
  Check for Updates actions. Windows/Linux expose equivalent product actions
  through in-app controls and keyboard shortcuts, with update checks in
  Settings -> Info.
- When Settings -> Info -> Developer mode is enabled, the macOS View menu
  additionally exposes the native developer-tools role. All platforms expose
  F12, and Windows/Linux also expose Ctrl+Shift+I; the commands and Settings
  Open console action are unavailable while the mode is disabled.
- Window buttons have localized tooltips and accessible names. The maximize
  glyph reflects the initial native state plus later maximize/unmaximize
  events. Each Windows/Linux button is an explicit non-drag pointer target so
  the surrounding titlebar drag region cannot consume minimize, maximize,
  restore, or close clicks. Their shared 112×46px control band is opaque
  `bg-primary`, preventing destination content from bleeding through the
  reserved titlebar surface. The band uses the same 1px `border-subtle` rule
  on its leading and bottom edges as the adjacent titlebar, completing one
  continuous chrome separator rather than introducing a stronger box seam.
- Minimize uses the platform's normal window model: Windows/Linux renderer and
  native-menu actions call native minimize and keep the taskbar entry, while
  the macOS traffic light/Window menu role remains tray-resident. Clicking a
  focused Windows taskbar button also uses native minimize; a second click
  restores/focuses the same window, while clicking a covered window brings it
  to the front. Tray activation restores and focuses tray-hidden windows; Quit
  remains explicit and, except for automated probes, confirms with a native
  warning before shutdown (D363). On macOS the tray uses a transparent monochrome template
  of the PI mark rather than the rounded application tile, so it remains
  readable in the menu bar.
- Windows/Linux do not render File/Edit/View/Window/Help in the titlebar and
  do not reserve left-side space for an application menubar. F10 and
  Shift+F10 remain available to focused content.
- macOS native commands that create or reload a window wait for the renderer's menu
  subscription acknowledgement instead of relying on a timing delay.
- Plugin panel windows use the same strict 46px drag-band metric on every
  platform. All three use a frameless window with one minimal fixed top-right
  capsule containing minimize, maximize/restore, and close. The capsule stays
  inside the 46px band; the band is not clickable outside the capsule, and
  development panels show a localized reminder. The host renders no title;
  the plugin owns its title, toolbar, and all other visible content. The
  transparent band supports light/dark page appearance and reduced motion,
  stays isolated from plugin styles in a closed Shadow DOM, and exposes
  `--pi-plugin-titlebar-height: 46px` for fixed/sticky plugin content.
  Plugin-owned toolbars may opt into `-webkit-app-region: drag` while their
  interactive controls use `no-drag`.

---

### Native tray session menu

The Main-owned native menu contains Open, non-empty Running/Unread/Pinned
sections, and Quit. Each section has a disabled localized heading, single-line
session rows up to the share allocated to that group, and View more only when
it overflows that share. Session rows are globally deduplicated before
truncation. View more expands session navigation;
session rows enter their original conversation. The menu follows active locale
changes and never marks a result read merely by opening. macOS single-click
opens the attached menu; Open and double-click restore/focus the window.
See [ADR tray-session-shortcuts](/adr/tray-session-shortcuts).

## 2. Topbar

### 2.1 Purpose

Global controls bar: task title and window actions. Project scope remains
available in the title tooltip. The active session's Agent/Plan/Goal control and
model selection belong to the Composer. (Settings is reached from the command
palette / application menu, not the top bar.)

### 2.2 Anatomy

```text
[☰ Sidebar] [Task title]                          [＋ New] [🔍 Search]
```

(Icons described functionally; actual render uses Lucide SVGs. The `[☰ Sidebar]`
toggle renders **only when the sidebar is collapsed**; when the sidebar is
expanded it owns that control, so the top bar does not duplicate it. The
`[🔍 Search]` control is the chrome search entry; the expanded sidebar header
does not duplicate it. Keyboard shortcuts and the application menu remain
available.)

The conversation-topbar New task and Search tooltips append the effective,
platform-formatted shortcut. A custom binding replaces the default; an
explicitly unbound shortcut is omitted. The accessible name remains the
localized action label.

The conversation top bar renders for the chat route only; Scheduled, Plugins,
and Settings keep the frameless drag band. It owns the task title and
window actions only. Project scope remains in the title tooltip instead of adding
another visible label. The Composer owns the Agent/Plan/Goal control and the
combined model × reasoning selection (§11).

### 2.3 Layout

- Height: `--ds-toolbar-height` (46px; Codex toolbar rhythm, D034; supersedes
  the old 44px)
- Background: bg-primary for the conversation bar and every route-owned
  frameless drag band
- Border: border-subtle bottom on every route-owned titlebar surface
- The 46px frameless band uses `-webkit-app-region: drag` with `no-drag` on
  interactive controls. macOS reserves the left 88px for traffic lights when
  the sidebar is collapsed. Windows/Linux reserve the right 120px for native
  window controls (112px of hit targets plus an 8px visual buffer). The
  conversation titlebar follows the pane edges and keeps at least 8px
  between its action group and the viewport-fixed work-panel
  toggle, including during dock animations and on narrow windows. The open
  panel header ends its box before the native control band so its tab strip and
  `+` stay clear of the window controls.
  In preview mode the header's left border box starts after the shell actions
  plus an 8px gap, including expanded-sidebar New Task, on every platform.
  The left inset is 8px except collapsed-sidebar windowed macOS (88px through
  the shared lead-inset token). Fullscreen retains the action lane.
  Header-height background paint fills the excluded lane without an opaque
  overlay hiding tabs or panel actions.
  Resource close actions stay in their tabs so a second header `×` does not echo
  the native Windows close control (D357).
- Title cluster (task title) flexes to the remaining width after toolbar
  reservations (sidebar lead-in, action icons, work-panel toggle, and
  platform window controls). The visible title uses CSS ellipsis only when
  that width overflows; the full title remains in the native tooltip.
  The right cluster (action icons) is `flex: 0 0 auto`
  and is never squeezed by a long title. The conversation surface keeps a
  `min-width` so its content is not crushed on narrow windows.
- Project scope is available from the title tooltip but is not rendered as a
  second visible label.
- macOS fullscreen resets the left reserve to 8px (mirrors the sidebar header).
- Sticky: `z-sticky`
- Items: left-aligned controls, right-aligned actions
- Shell consistency: the chat topbar, non-chat drag band, Settings drag band,
  sidebar header, work-panel header, and native window-control band all use
  `--ds-toolbar-height`. Windows/Linux keep the same `--ds-window-controls-width`
  for the viewport-fixed control band, independent of work-panel width (D357).
  The panel header uses a margin to end its box before the band because the
  native drag rectangle is the border box. The control band continues the
  titlebar's `border-subtle` bottom rule and uses the same token for its
  leading divider.
- Every chrome icon control is one 28px square (`--ds-work-panel-toggle-size`)
  with one transparent seat: the topbar's dock toggle, the viewport-fixed
  work-panel toggle, the preview/route-band lane actions, and the work-panel
  header's `+` and maximize/restore controls. A control matches its siblings
  instead of rendering at a size or on a surface of its own, so the icon alone
  carries it until the semantic hover wash paints a surface. The panel header's
  lane reserve is derived from that same control size rather than from a
  literal, and the toggle's open state is its glyph swap plus the engaged ink —
  no control in this family paints a filled or raised "on" pill.
  With the sidebar collapsed, Plugins and Scheduled render their sidebar/New Task
  actions inside `.main-titlebar`, not the preview-only
  `.window-chrome-row`. Both containers must share the same geometry, rest,
  hover, and disabled rules; route actions must not duplicate those declarations.
- Band reservation is platform-independent (D269). The band is opaque and
  absolutely positioned, so scrolling route content passes underneath it on
  every platform, macOS included. Every route surface that starts its own
  content at the top edge reserves the band: the transcript
  (`.thread-content`) and the destination-page frame (`.page-frame`, shared by
  Plugins and Scheduled) both pad by `--ds-toolbar-height`.
  Destination pages scroll in a route-owned content container separate from the
  chat transcript scroller; Composer-specific occlusion and follow behavior must
  not fade or hide destination rows at the bottom of the page.
  Without that reservation a page header renders behind the band and its title
  row is clipped. The plugin detail sheet reserves it too (D296): the sheet is
  mounted on the viewport overlay host, so its fixed layer is independent of
  the route scroller and the titlebar band.

### 2.4 States

| Element | Default | Running | Error | No workspace |
|---|---|---|---|---|
| Task title | session title (or untitled), uses the available width, with an ellipsis only on overflow | same | same | same |
| New task / Search | icon buttons | same | same | same |
| Composer stop control | hidden | visible only when the running composer draft is empty | hidden | hidden |
| Project name | title tooltip only | same | same | omitted |

### 2.5 Accessibility

- Every control is keyboard-reachable with Tab
- Composer stop control has `aria-label="Stop generating"`
- The Composer renders no transcription or speech control; the host speech
  capability is reachable only from IPC and plugins (ADR 0291).
- The topbar does not render a separate running-state indicator; the Composer
  submit control and transcript working feedback remain the running-state cues.

### 2.6 MVP constraints

- No search field in topbar (deferred)
- Notification history is the bounded D117 inbox; scheduled reminders,
  durable permission-request history, and notification preferences remain out
  of scope. Interactive prompt notifications are native-only and do not enter
  the inbox.

---

## 3. Sidebar

### 3.1 Purpose

Scoped project and session navigation, management, and notification access. The
expanded sidebar shows a global `Pinned` section when pins exist, followed by
path-less history under `Sessions` and retained project tabs under `Projects`; the
collapsed state is an icon rail. Retained tabs are renderer presentation state,
not additional host workspaces.
The sidebar body is reserved for Pinned, Sessions, and Projects; the footer exposes the
Plugins and Scheduled destinations beside Settings. Scheduled uses a clock
action with a localized accessible name and active state. Projects is managed
through Settings → Project archive.

Section-level create and sort controls stay visually quiet at rest and reveal
when the owning Sessions or Projects toolbar is hovered or keyboard-focused.
Project-group `+` and overflow controls follow the same hover/focus treatment;
their hit areas remain in the layout so revealing them does not shift labels.

### 3.2 Anatomy

```text
Expanded (~275px, D034/D070):
+---------------------------+
| [lights]             [◧] |  macOS
| [π] PI-Desktop       [◧] |  Windows/Linux
| [✎] New task             |
| [⌕] Search               |
| [◷] Scheduled            |
| [⧉] Extensions           |
| [⌖] Context insights     |
| PINNED                   |
|   • Pinned task  project-A|
| SESSIONS         [msg+][↕]|
|   • Path-less session   ↕|
| PROJECTS            [dir+]|
| [v] project-A      [+] … |
|   • Project session      |
| project-B      [>] [+] … |
|                           |
| [⚙][bell]        [update]|
+---------------------------+

Collapsed (48px):
+----+
| ──  |
| ses |
| ses |
| ──  |
| [⚙][plug][☾][bell] |
+----+
```

Every list row shares one grid: a 28px pitch, 8px row padding, a 16px icon (or
status) column and an 8px gap. Section labels start at x=16, a row title at
x=40, a project row one 16px step in (56) and a team member two (72);
time-group headers and the load-more row start on their own rows' title column.
A project header keeps its pin or its folder (open for an expanded group,
closed for a folded one) in the icon column and swaps it for the disclosure
arrow while the header is hovered or the title is keyboard-focused. A session
row's quick-archive and menu controls float over its right end and reserve no
width until the row is hovered, keyboard-focused or its menu is open, so a
resting title owns the full column.

Above the list, five destination rows sit outside the scroller: New task and
Search run the two shell actions, and Scheduled, Extensions and Context insights
are the faces the footer used to carry. The footer below the list keeps Settings
and the notification inbox, and shows one pill only while an update is ready.

### 3.3 Typography

Primary left-rail chrome stays body-sized so destinations remain readable next
to the 14px chat body. Session and project/group titles use the adjacent compact
tier; weight, indentation, and disclosure icons preserve their hierarchy:

| Surface | Token | Notes |
|---|---|---|
| Footer action icons | `--text-base` (14px) | Settings, Extensions, notifications; left side of footer |
| Session / thread titles | `--text-md` (13px) | Compact list content |
| Project / group titles, empty copy | `--text-md` (13px) | Hierarchy comes from weight and indentation |
| Section labels (`PINNED`, `SESSIONS`, `PROJECTS`) | `--text-sm` (12px) | Uppercase secondary labels; global pin project context uses the same size |
| Footer profile name + profile menu items | `--text-base` (14px) | Identity cluster matches nav body |
| Footer status / version | `--text-sm` (12px) | Right-aligned build/version chip |

Do not render primary sidebar list content below `--text-md`. Keep row heights
(≈28–32px) so density stays WorkBuddy/Codex-like while primary actions remain
visually distinct from list content.

### 3.4 States

| State | Behavior |
|---|---|
| Expanded | Full session titles visible |
| Sidebar width | 240–520px (default 275px); drag below 160px collapses |
| Collapsed | Icon rail — hover shows tooltip with session title |
| Active session | The row's `--ds-bg-active` surface alone; a selected row draws no status glyph |
| Selecting session | Destination row receives the active treatment immediately while transcript/workspace resolution continues |
| Session in progress | Neutral 10px ring spinning in 0.8s; static under reduced motion. The warning dot is no longer used here |
| Session completed | Green check mark from the latest unread task notification when the row is not selected |
| Session failed | Red circled alert mark from the latest unread task notification when the row is not selected |
| Hover row | Project headers and all conversation rows share one full-row `--ds-bg-hover` surface, radius and transition; selected conversation fill takes precedence. A hovered or focused row adds 58px of right padding for its floating controls and hides its quiet trailing context; window blur restores the resting row |
| Current workspace | Project header shows the workspace dot, never a persistent selection fill; topbar follows that workspace; the workspace strip above the input card shows project, location, and branch (folded to the branch during a run) as the header band of the same card as the input shell (PI-UI-1117), and the input card itself exposes no workspace identity |
| Navigation selection | Only the selected conversation on the chat page uses `--ds-bg-active`, including pinned and standalone rows; folding its group never transfers selection to the header. No conversation or a non-chat page means no selected conversation row |
| Keyboard focus | The focused control keeps its visible outline; the project title stays transparent and independent action buttons retain their own hover feedback |
| Collapsed project | Header remains visible; unpinned child conversations are hidden; global pins remain visible |
| Archived row | Hidden by default; visible in the explicit archived view |
| No retained project | Compact Open project entry; standalone Sessions rows remain available |
| Empty group | Muted one-line empty state; group create action remains available |
| Default session title | New task/New chat (localized where applicable) until the first prompt |
| First prompt title | A normalized 48-character prompt fallback appears immediately; after the first turn, a successful background summary replaces it |
| Manual session title | User-defined title remains stable across refresh and renderer restart; automatic summary never overwrites it |
| Footer idle | Transparent 58px band; build and action controls remain visually quiet |
| Footer hover/focus | Only the targeted control receives the semantic hover/focus treatment |
| Profile menu open | Profile trigger is active; 280px menu opens 8px above the footer |

### 3.5 Interactions

- Click the project directory row (chevron, folder, label, or remaining
  disclosure hit area): activate its path when necessary, then toggle only
  that project's conversation group; retain the other project groups
- Click session: activate its bound project when necessary and switch the active
  session. A destination that still has a retained pane (warm switch) is revealed
  immediately with its own content and its own scroll position, so the first
  painted frame is already correct — no dim, no skeleton, no transcript remount.
  If that destination is still running or still holds a completed reply the
  durable page has not caught up to, the warm frame uses its latest
  renderer-owned live snapshot and later durable revalidation cannot roll the
  partial or just-finished reply back or move the newest user/assistant rows
  out of chronological order by appending a longer live history after the
  bounded durable page (D317, D324). A destination with no retained pane (cold switch) leaves
  the currently visible
  pane showing its own session until the destination commits; only a thin
  progress track marks the wait, and the composer stays non-interactive until the
  visible pane is the active session. No transcript is ever dimmed, and no stale
  transcript is relabeled with the destination session id. First activation of a
  session settles at its newest turn without flashing the transcript top; a
  revisited pane returns to the position the user left, and a pane still pinned
  re-anchors to the bottom (ADR 0137).
- Hovering a session row for 120ms or keyboard-focusing it starts one coalesced
  transcript prefetch. Selection reuses an in-flight or recent cached result,
  revalidates it in the background, and never waits for an older superseded
  session read before starting the latest read.
- On Windows/Linux, click the PI-Desktop brand to return the main pane to the
  chat home while preserving the active conversation and workspace; macOS
  intentionally omits this brand control from the sidebar header
- Click the footer Plugins icon immediately right of Settings to open the
  Extensions destination; while Plugins is active, click it again to go back
  one entry in the existing navigation history. If no previous entry exists,
  open chat instead. The pressed state reflects the current page and the
  localized label remains available on hover/focus.
- This shortcut reuses the existing Back action (also bound to `Cmd/Ctrl+[`),
  including its session selection and loading behavior. It does not skip
  Settings entries or track a separate return destination. Settings navigation
  is unchanged; its existing Back to app control opens chat. Both footer
  destination buttons report their active state to assistive technology.
- Reopening Plugins retains its Installed/Marketplace tab, both search inputs,
  and category filter in renderer memory. Detail/settings/permission dialogs,
  transient menus, and pending-operation UI are not retained. The page still
  unmounts normally, releasing listeners, and an operation already in flight
  still completes and reports through the normal toast channel; this is not a
  hidden live workbench or durable preference across application restart.
- Plugin detail, settings, permission-review, template, and install-progress
  surfaces are viewport-wide overlays. Their backdrops and surfaces mount on
  `#pi-desktop-overlays`, outside the route scroll container and sidebar
  stacking contexts, so an expanded sidebar cannot cover the surface or its
  close/cancel controls.
- The footer action group stays on the left and the build/version chip stays
  right-aligned; clicking the chip checks for updates or opens the available
  release in Settings
- Click Collapse sidebar at the right of the header row to collapse the sidebar.
  Global search opens from the sidebar's Search destination, the conversation
  topbar, shortcuts, and the application menu; the expanded sidebar header
  itself hosts no search control
- Drag the expanded sidebar's right edge to adjust its width. The main pane
  reflows continuously, the press position remains anchored, and the final
  width is saved on release. Focus the edge handle and use ArrowLeft/Right,
  Home, or End for keyboard resizing; Escape cancels an active pointer resize.
  Double-click the handle to restore the default 275px width, clamped by the
  live three-column budget so the reset never breaches the MainChat floor.
- Click the viewport-fixed work-panel toggle to reveal or hide the panel
  without deleting tabs; the work-panel header keeps its tab strip and fixed `+`
  menu, while each tab owns resource closing
- Click the `Projects` heading folder-plus action: open the Create project
  dialog. The dialog accepts an optional project name and one or more local
  folders, lists every selected folder with a remove action, and marks the
  first folder as Primary. The name field seeds from the picked source until
  the user types their own name: the first selected folder names a local pick
  and the repository name names a git checkout. Create falls back to the same
  derived name, so an empty name field never blocks creation. Creation makes
  one logical project group: the primary folder is activated and names the
  group, while every other selected folder is retained as a group root and is
  shown in Project archive details, not as an open project tab. Group chats,
  instructions, and memory use the same group identity. If a local selection
  contains exactly one root already owned by a durable group, Create reopens
  that group at its primary root instead of creating a duplicate group; this
  applies when the group was closed from the sidebar. A multi-folder selection
  that overlaps an existing group remains subject to host duplicate-root
  validation. A source selector
  offers This computer and Git repository: the git source swaps the folder
  list for a repository URL field plus a clone destination row and creates
  the project by cloning into the chosen folder first. The dialog follows
  the shell's neutral gray surfaces, with a 480px maximum width,
  `--radius-lg-plus` (18px) corners, and the shared `--ds-shadow-dialog`
  elevation. Its compact type hierarchy uses `--text-lg` for the title,
  `--text-base` for the name field, and `--text-sm-plus` or smaller for labels
  and metadata. The header and action row use the shared 18px dialog gutter,
  while distinct sections use a 16px gap and shared button/input metrics. One
  Create project title leads into an explicitly labeled filled name field and
  the workspace list with a softly filled Add folder action; the field does not
  repeat its label as placeholder text and uses the shared field well plus the
  accent-tinted focus ring, not an outline stroke. Edit project reuses the same
  surface, loads the host-owned group, allows the name and non-primary folders
  to be adjusted, keeps Primary first and non-removable, and rejects removal of
  a folder that still owns chats. Background session or run-status updates
  must preserve unsaved name and folder edits in the open editor. The source selector offers This computer and
  Git repository as equal filled tiles without strokes (D297); the active source
  uses a deeper tile, not a selected border. A repository URL reuses the clone
  rules of ADR 0247 and its checkout becomes the primary root of the same group.
  Repeated clicks on Add folder or the clone destination while a native folder
  picker is open are ignored; only one project folder picker can be active.
  The dialog does not add explanatory copy for durable memory or multi-selection.
  The surface has no outer stroke, section rules, footer divider, source-option
  stroke, field stroke, or dashed picker border. The action row stays fixed
  while the content scrolls; narrow
  windows retain a single column and reachable actions. Light and dark themes
  preserve readable filled surfaces and visible keyboard focus, and transitions
  respect reduced motion.
- Right-click the `Projects` heading or empty project-list chrome: open a
  single-item create menu that runs the same Create project dialog action
- Click project `+`: activate that project, then select its most recent empty
  session or create a durable empty session bound to its exact path
- Click the `Sessions` heading message-plus action: clear the workspace, then
  select the most recent empty temporary session or create a durable empty one
- Sessions and Projects heading actions reveal together when their toolbar is
  hovered or keyboard-focused; the controls remain keyboard-reachable while
  visually hidden at rest
- Right-click the `Sessions` heading or empty standalone-list chrome: open a
  single-item create menu that applies the same temporary-group reuse rule
- Project overflow: open folder, rename, pin/unpin, archive/restore, close
  retained tab. Project activation remains on the directory row rather than
  in its overflow menu. Rename edits the local display name only; open folder
  reveals the project directory in the system file manager for the selected
  project row.
- Conversation overflow: pin/unpin, archive/restore, Create branch, Copy
  conversation link, delete. Create branch is disabled while that conversation
  is running; success activates the independent child session and focuses the
  composer. Copy conversation link is offered to every reader (§20B). When
  developer mode is on, the menu also offers Copy conversation ID (clipboard)
  and Open session path (the session scratch directory in the system file
  manager).
- Pinned conversations appear once in a global section above Sessions and
  Projects, independent of date buckets, project collapse, retained tabs, and
  each project's ten-row history limit. Each pin shows its project display
  name (full path on hover), or Temporary space for a path-less conversation.
  The section is omitted when empty and never scrolls on its own: the sidebar
  has one scroll region, so every pin stays visible. Its rows reuse normal
  selection, status, hover, and overflow actions.
- Pinning moves the existing row into that section; unpinning returns it to
  normal project or temporary history, subject to existing folding and closed
  tab visibility. Keyboard focus follows the relocated row's overflow control,
  or returns to the Sessions sort control if the row becomes hidden. Archived
  conversations and pins in archived projects stay hidden until Show archived
  is enabled. Closing a project does not remove its global pins.
- The `Sessions` toolbar places the sort button before the message-plus New Chat
  control. The sort menu and every other body-level sidebar menu remain
  content-sized and open 4px to the right of their trigger or pointer. Their
  left edge never flips to the trigger's left side; the surface has a viewport
  width cap for narrow windows. The sort choices remain Recently updated,
  Created date, Oldest first, and Name; the chosen session sort orders global
  pins internally without date headers. Pinned projects still precede unpinned
  projects within the project sort.
  Project rows have no reorder grip. Pressing the project title and moving
  8px starts a pointer reorder and selects the persisted `manual` project order without changing the session sort.
- When a session hover card is revealed for the active project, the renderer
  re-reads the host workspace metadata before displaying the card so an
  externally changed Git branch is current. This refresh does not activate a
  project or change the selected conversation; if the read is unavailable, the
  last cached branch remains usable.
- Collaboration creator and created-session links in the hover card show a
  localized running indicator only while the referenced session has an active
  runtime; non-running related sessions remain title-only.
- Project groups use compact vertical spacing so adjacent directories and
  conversation rows read as one dense navigation list rather than detached
  cards. Directory `+` and overflow actions remain hidden until hover or
  keyboard focus, without changing the directory label's position.
- Sidebar toggle: expanded-header icon + keyboard shortcut; the
  collapsed main titlebar retains an Expand sidebar icon; the work-panel
  toggle stays viewport-fixed in the window's top-right corner on every
  non-Settings route
- Click a destination above the list: New task runs the topbar's New task,
  Search opens the global search, Scheduled and Context insights switch page,
  and Extensions toggles its own page with history (Back, or chat without it)
- Hover or keyboard-focus New task or Search: its shortcut hint appears; the
  three page destinations carry no hint
- Click the footer bell: open or close the durable notification inbox
- Click the footer update pill: open Settings › About at the update row. The
  pill exists only while an update is available or downloaded

### 3.6 Accessibility

- Projects and Sessions headings have localized names; each disclosure and
  create action has a scope-specific accessible name
- Under `lang=zh-CN`, section labels keep normal tracking and skip
  `text-transform: uppercase` so two-glyph labels are not letter-spaced apart
- Session groups use semantic `section` containers
- Active session: `aria-current="true"`
- Every visible session indicator has a localized accessible name and tooltip;
  color is reinforced by ring, dot, check, or alert geometry
- Project directory rows expose `aria-expanded` and `aria-controls`; menu
  check/radio items expose `aria-checked`
- Hover-hidden section and project actions remain in the tab order and reveal
  through `:focus-within`; keyboard focus never depends on pointer hover
- Each project title exposes `aria-grabbed` during a reorder drag and
  ArrowUp/ArrowDown keyboard reordering; there is no separate grip control
- Collapsed state: each icon has `aria-label` with session title
- Keyboard: arrow keys navigate session list
- Sidebar destinations expose `aria-current="page"` while their own page is
  shown, and each row is a real button with a localized name
- Footer Settings and notification controls expose localized accessible names
  and visible focus treatment; the update pill is a text button, not an icon
- The profile trigger exposes `aria-haspopup="menu"` and its expanded state;
  the menu has a stable accessible relationship to the trigger
- The notification trigger has a localized accessible name containing the
  unread count, exposes `aria-expanded`/`aria-controls`, and never relies on
  the badge color alone
- Profile and notification popovers portal to `document.body` with fixed
  positioning so the main chat pane cannot paint over them; the Settings font
  picker menu uses the same body-level floating layer and clamps to the
  viewport. The work-panel `+` action is not a floating layer: it creates a
  New launcher tab in the panel body;
  the font list is windowed (fixed row heights with absolute positioning,
  overscan buffer, and an exact-offset scroll-into-view, mirroring the
  virtual-scroller pattern DBX uses for its data grid) so only the visible
  slice of a long system list is ever in the DOM, and the menu reposition
  handler ignores scrolls inside the list, keeping the picker responsive when
  opened and scrolled


### 3.7 Brand and icon contract

- The visible shell name is `PI-Desktop`; Codex is not used as the renderer
  identity.
- A control with no label states `.icon-btn-square`, which pins both axes to
  `--ds-control-size` (28px). `.icon-btn` on its own takes its width from its
  glyph plus 8px of side padding — right for a label-driven pill, wrong for a
  control that carries no label — which is why the sidebar collapse control, the
  conversation topbar toggle, and the composer's add/enhance/undo controls all
  render the same 28px square target as the topbar and work-panel actions
  instead of a wider-than-tall pill.
- `BrandLogo` imports the renderer-sized marks derived from the canonical
  masters through Vite: `src/assets/brand/logo-light.png` for light mode and
  `src/assets/brand/logo-dark.png` for dark mode (192x192, covering the 64 px
  splash at 3x; ADR 0125). The component subscribes to
  `document.documentElement[data-theme]` via a `MutationObserver` and swaps the
  source at runtime for the sidebar and startup splash without a reload. The
  empty-home hero uses `HomeMascotLogo` as a 100px eight-frame GIF. Light and
  dark themes each have a dedicated GIF plus still PNG. CSS follows
  `document.documentElement[data-theme]` without a reload; anything other than
  `light` uses the dark artwork. The mascot loops a processed wave with a
  short idle hold on the first frame. Playback is native to the GIF and does
  not change on pointer hover; reduced motion swaps to the matching still
  first-frame PNG. The expanded/collapsed sidebar remains 20px/18px and the
  startup splash 64px.
  Home and thread-docked composer prompt rows do not render a leading brand
  icon.
- Project and Temporary session creation controls render the dedicated
  message-plus session icon. Generic
  `IconPlus` remains reserved for adding non-session entities.
- Icons are decorative when a localized text label or accessible name is
  present; click, keyboard, and focus behavior remain unchanged. Every
  icon-only action must also expose that localized purpose on hover and focus:
  use the native `title` together with `aria-label`, or the existing themed
  `data-tip` pattern when a custom tooltip is required.
- The expanded sidebar brand is a localized button with a 20px logo and the
  shell name on Windows/Linux; pointer or keyboard activation navigates to the
  chat home. macOS hides this brand and right-aligns Collapse sidebar in the
  same 46px row as the native traffic lights. Fullscreen keeps the brand hidden
  while reclaiming the native-chrome padding.

### 3.8 MVP constraints

- Global search opens from the conversation topbar, keyboard shortcuts, and
  the application menu; the expanded sidebar header does not host a search
  control
- Project drag/manual reorder is renderer-local and changes presentation only;
  it never moves an on-disk directory or changes the host-selected workspace
- Project tabs do not create another host workspace or a second main pane

### 3.9 Project group contract

Each retained project is one labeled `section` keyed by normalized full path.
The header owns project-level controls; the child list owns conversation-level
controls.

| Element | Contract |
|---|---|
| Group root | localized project name; hover and keyboard focus expose the full path in a portaled tooltip plus an accessible description without changing row geometry |
| Directory disclosure | single full-row target with `aria-expanded` / `aria-controls`; may activate an inactive project before toggling, but never archives |
| Project pin | presentation priority only; no host row deletion/move |
| Project reorder | press-and-move on the title (8px), or ArrowUp/ArrowDown on that title, writes contiguous normalized-path order to sidebar preferences; accent insertion line; no visible grip |
| Project archive | omitted from default view; restorable from archived view |
| Project close | removes retained tab only; durable project/sessions remain |
| Project delete | row-menu danger action behind a second confirmation that names the project and the number of its sessions; refused with a message while any of those sessions is running and leaves group membership unchanged; removes the durable project row, those sessions, their transcripts, and its project memory; never deletes the folder on disk; deleting a root of a multi-folder project group detaches it as part of deletion, promotes the first remaining root when the primary is deleted, and removes the group record when its last root is deleted. A path the host no longer knows is still removed from the list. Detaching a root with chats through Edit project preserves them under a standalone project |
| Project memory | row-menu editor reads and saves a compact list of titled or untitled memory cards for the exact project path; cards can be added, edited, and removed, the context is available in later chats, and it is never a higher-priority instruction |
| Session list | exact-path matches only; no basename grouping |
| Active group | exactly one group reflects the selected host workspace |
| Project icon slot | A pinned project shows its pin, any other shows the folder (open when the group is expanded, closed when it is folded); the disclosure arrow overlays the slot while the header is hovered or the title is keyboard-focused and points left when the group is folded |
| Folded activity hint | A folded group reports what it hides beside its actions: the neutral running ring while any child works, or the purple pending-approval dot while any child waits, with a localized accessible name. The hint hides while the header is hovered or focused so the row's own controls take its place, and returns when the window blurs. An expanded group never shows it |
| Task state | In-progress, completed, and failed indicators update by session without replacing the visible transcript; precedence is in-progress, selected, then terminal outcome, and the selected state paints the row surface instead of drawing a glyph |

### 3.10 Sidebar footer contract

The expanded sidebar ends with one quiet action bar: the two daily controls
that are not lists, plus one transient chip while an update is ready.

| Element | Contract |
|---|---|
| Footer band | transparent band with `padding: 7px 0 2px` and no top separator, set apart by `margin-top: auto`; it remains outside the scrolling list (D297) |
| Settings | `32px` square icon action with a localized accessible name, `aria-pressed` while Settings is shown, and the active surface while it is open |
| Notification shortcut | Separate `32px` square Bell target with unread badge, a dot on the bell's upper-right shoulder that follows the Appearance font scale and is set off by a cut-out in the bell rather than a ring, so it reads on the glass sidebar and on the hover tile; opens the durable inbox above and to the right of the footer |
| Update pill | Only while an update is `available` or `downloaded`: a `24px` pill with a `5px` accent dot and `v{{version}}` text in the primary ink; activating it opens Settings › About at the update row. No version text, no checking state and no manual check live in the footer — Settings › About owns them |

---

## 4. MainChat

### 4.1 Purpose

Primary chat area containing ChatTranscript and Composer. Scrollable, focused
reading surface of the workstation.

### 4.2 Anatomy

```text
+--------------------------------------+
| ChatTranscript (scrollable, flex-1)  |
|   MessageBubble (user/assistant)     |
|   ToolCallCard                       |
|   TurnOutcomeCard (one Continue)     |
|   InlineReviewCard · M App.tsx +8 −2 |
|   PermissionCard                     |
|   ...                                |
+--------------------------------------+
| Composer (docked in thread view;     |
| bottom-reserved on empty home, D204) |
+--------------------------------------+
```

### 4.3 Layout

- Background: bg-primary
- Max content width: 760px default, user-resizable (D439); assistant rows follow the band. User plates stay `min(82%, 600px)`.
- Each process, activity group, delegation card, and single tool row spans the
  conversation band. Its activity header is a full-width row with an
  ellipsizing label and trailing caret, never a content-sized chip, so it
  follows the dragged width instead of its own text. Content inside a
  delegation node and its dock process is width-aware and wraps long task,
  path, command, and answer text.
- The transcript keeps one stable scrollbar gutter on the trailing edge. It
  never reserves a matching left gutter, so the minimap and first message do
  not leave a decorative blank strip beside the session.
- A failed TurnOutcomeCard without a structured assistant error exposes one
  primary **Continue** action and no regenerate action. It appends the current
  locale's continuation prompt to the same session and starts a new turn,
  preserving the failed turn and completed work in the transcript. When the
  failed turn already has a structured assistant error, that inline error card
  owns the summary, details, and **Continue** action; the TurnOutcomeCard is not
  rendered, so the same failure is not presented twice. Continue remains
  available after a terminal parent error (including HTTP 429) even if leftover
  subagents were still running; those delegates are aborted and must not leave
  the session `AGENT_BUSY` (D352).
- Scroll behavior: auto-scroll to bottom on new message while pinned; the first
  upward manual movement pauses auto-scroll without a snap-back; send / retry /
  regenerate re-pins and positions the latest content during the layout phase,
  before the next painted frame, then keeps following streamed content
- Follow release is gesture-gated: only scroll events preceded by a user
  scroll input (wheel / trackpad / touch / scrollbar / keyboard) release
  follow. Layout clamps that fire after a follow `scrollTo` — the composer
  collapses when the draft clears, indicator rows mount or unmount — are
  re-baselined and never cancel follow, so a pinned send stays at the latest
  turn even when the bottom reserve changes mid-turn
- The tail runtime status owns one reserved lane. The transcript reserves the
  height of a single `Working…` / planning / run-activity row for the whole
  running turn, so the status appearing between two tool rows, or clearing when
  the model answers, cannot change the content height and move the rows the user
  is already reading. The lane stays reserved, empty, and invisible while a
  concrete row, a permission card, or the answer owns the tail; after the
  status clears the slot is still reserved, and an idle transcript renders no
  lane at all so its layout is unchanged
- Destination entry uses one short opacity/translate transition. Streaming
  updates occur inside the mounted surface and never replay this transition.
- A pane bounds its own first commit to the newest entries and mounts the
  remaining history on the next frame. Because the first commit belongs to one
  pane, it happens when that session is first opened, not on every switch back to
  it. Both commits must present the transcript at the same position, and the
  expansion re-anchors the bottom during its own layout phase; correcting a
  guessed height after paint is visible as the transcript jumping, so it is not
  permitted. A user who scrolls up during the bounded frame keeps that position,
  and the pane keeps it across later switches. When the first commit is bounded,
  an opaque skeleton veil covers the scroller from that same commit until the
  scroller geometry has held still for consecutive frames (600ms cap), then
  fades out; the composer stays visible and usable above it (D287).
- The transcript's bottom reserve is **height-aware**, not a fixed gap. The
  docked composer measures its real rendered height (it grows with multi-line
  drafts) and publishes it as the `--composer-dock-height` custom property on
  `:root`; `.thread-content` reserves `calc(var(--composer-dock-height) + 16px)`
  so the last message sits ~16px above the box and is never overlapped even as
  the draft grows. `.jump-latest-btn` and `.minimap-rail` anchor to the same
  variable so they stay just above the composer.

### Turn process and thinking display

Detailed projects each loaded assistant turn into one whole-process
disclosure containing reasoning, tools, hosted searches and intermediate assistant
text in transcript order. The trailing answer streams outside that disclosure;
later activity can reclassify provisional answer text into the process without
changing the stored message. Assistant errors and stopped trailing partial answers
also stay outside it. User/system messages and compaction boundaries are unchanged.

Compact instead preserves intermediate assistant progress and the final answer in
their original chronological positions, so later tools do not hide earlier progress.
Activity groups remain independently expandable with localized actions/counts.
Raw commands, JSON arguments, long technical descriptions and result chips stay
inside tool details by default; file preview targets remain available. Exact native
Team tools receive localized action labels without changing tool permissions or
classifying similarly named plugins as native tools. Search can reveal a target's
group/item; errors, denied actions and pending decisions remain reachable.

Within the process, an ordinary activity group represents one contiguous
tool/search/thinking segment between progress paragraphs. It renders a group header
in Detailed only when it has two or more visible items. Compact also gives a
single tool a collapsed group header, summarizing reads (including listings),
edits (including writes), commands, searches and other tool calls in first-seen
category order. Counts describe calls, not distinct files. Hosted search rounds
count as searches. Expanding a summary reveals the original item disclosures,
with payloads still independently folded. Compact prose uses the 16px scaled
type token, 1.6 line height and 12px inter-part spacing; summary text uses the
13px scaled token and wraps inside narrow bands. Existing band-width controls
remain authoritative. A Detailed singleton uses its item disclosure directly,
compact-hidden thinking never creates an empty wrapper, and
the existing Task topology remains the container for delegated work.

Detailed opens whole-process disclosures while a turn is active. When a turn
settles, an untouched process defaults closed; an explicit user choice remains
authoritative. The ordinary group owning the active execution segment starts
open, then closes on completion only if untouched; other completed groups start
closed. Compact starts ordinary groups and tool payloads closed and has no
whole-turn disclosure. Failed and denied tools retain visible issue/status labels.
Group headers summarize count, running state and issue count without treating a
failed child as a failed turn.

In Detailed, only the literal final item of the last activity group receives the
leaf auto-open default when it is an eligible tool-call or hosted-search row.
Failed and denied rows remain closed, and a final thinking item does not cause a
backward scan for an earlier tool. Compact keeps all tool/search payloads closed and
suppresses reasoning text and excerpts; only its active thinking indicator remains.

Whole process, group and item are independent controls. Closing an ancestor keeps
descendant choices and reopening restores them; opening a parent never expands all
children. User interaction with a child claims its ancestors without toggling them,
so completion cannot close around opened, focused or selected content. Choices use
stable turn/group/item identities and remain while the retained session pane lives,
including mode changes and row remounts; pane eviction, deletion or renderer restart
reapplies defaults rather than persisting disclosure state to messages or settings.

Search/navigation reveals the process and the activity group that own the named
message, and applies each reveal request once. Item-level targeting is not part
of this change. Compact reasoning stays hidden until
the user selects Detailed. Permission, question, plan/goal approval and other
pending action cards remain reachable outside a hidden process. See
[ADR turn-process-and-thinking-display](../../adr/turn-process-and-thinking-display.md).

### 4.4 States

| State | Behavior |
|---|---|
| Empty | Restrained hero + optional onboarding checklist in a scrollable content region, with a bottom-reserved home composer and no starter-card or contextual quick-action layer (D111/D204/D206). A project-bound empty session underlines the project name; the control opens a searchable switcher of the sidebar's open projects, with clone-git-project and open-project actions. |
| Streaming | Auto-scroll follows while pinned; new tokens append |
| Active progress | Immediately after send, before the first assistant or tool event, a compact localized `Working…` status with elapsed time appears inline. Its model and subagent elapsed labels use the carried-unit format in §9.1. When the runtime names a quiet interval, that same row identifies starting, waiting for the model, preparing the next request, compacting context, recovering an empty response, retrying, or waiting for delegated work (with each running subagent's latest coarse action). It remains visible through thinking, tool execution, completed-tool gaps, and partial answers until the turn ends. Runtime phases take precedence over the Planning/Goal or Working fallback. Pending permissions, questions, and plan/goal approvals suppress the row; history reading never shows live status; no large generic progress card is rendered. The row lives in the reserved tail lane, so it appears and clears mid-turn without changing the transcript's content height. A retrying row remains compact at rest; hovering or focusing it reveals an error-styled tooltip with the localized error summary, stable code/HTTP status, and bounded provider message. The tooltip mixes the error tint over `--ds-bg-elevated-opaque` so transcript text does not show through. |
| Turn outcome | After a failed turn, a session-scoped recovery card summarizes the interruption and tool evidence. Completed turns use the existing transcript and message-scoped InlineReviewCard without an extra success card; failed turns can continue through one localized prompt without losing the transcript. |
| Session switch | A first-opened session paints at its latest record; a revisited pane paints at its own retained position. Bounded first commit and full-history expansion show the same position: no post-paint height correction may shift the visible rows, in either direction |
| Turn start (send / retry / regenerate) | Re-pins and positions the latest content before paint, even if the user had scrolled up; the later persisted user-message event does not flash the transcript at its top, and the composer collapse / indicator layout clamps during the send never release follow mode |
| Idle (after stream) | Auto-scroll unlocked; user can scroll freely |
| Message-scoped review snapshot | Each successful workspace Write/Edit tool row is followed by one compact InlineReviewCard carrying that message's added/modified/deleted status and explicit addition/deletion totals. It renders as a single flat list row on the tool-row rhythm — disclosure caret, Git-style status letter (`A`/`M`/`D`), path, addition/deletion counts — with no card border, status rail, icon plate, or status pill; hover fill is the only row chrome, and a rolled-back change is struck through. Its hunks sit behind an expandable disclosure: every review card (inline and in the Review tab) is collapsed by default, and the user expands it on demand. The card remains after a Git commit, never becomes a bottom/global entry, and offers hash-guarded rollback without leaking into another session's transcript. |

### 4.5 Accessibility

- `role="log"` for transcript container
- `aria-live="polite"` on transcript for new message announcements
- Scroll-to-bottom button appears when user scrolls up during stream
- InlineReviewCard uses a native button with `aria-expanded` and
  `aria-controls`. Its localized accessible name includes the path, status,
  addition count, and deletion count — and the rolled-back state, which the row
  otherwise shows only as a strikethrough; the visible text and color are not
  the only status signal (the row carries a Git-style status letter).
- Empty-home task entry starts in the always-visible bottom composer. There is
  no starter-card or contextual quick-action layer between the hero and
  composer.
- The failed-turn recovery card is a labelled `role="status"` region with
  one explicit **Continue** action. It uses icon geometry plus text, never color
  alone. Continue sends the current locale's continuation prompt as a new user
  turn in the same session; no Regenerate action is present. Completed turns do
  not render this card.

### 4.6 MVP constraints

- No split-pane chat (single thread)
- No markdown editor preview split

---

## 5. WorkPanel

> Replaces the former ContextPanel overlay. The workspace/model/status
> summary it carried lives in the composer chips and Settings.

### 5.1 Purpose

Docked right work column for inspecting and steering the agent's workspace.
Launchable surfaces are the host-owned Review row and plugin views (ADR 0104),
including the vendored file manager `pi.file-manager` (project browsing and
editing) and bundled `pi.browser`
(work-panel browser chrome; the guest page stays host-owned, ADR 0170). File
resources are *artifact* surfaces: the host renders them, but the conversation
opens them, so they are absent from the launcher. There is no interactive
terminal surface; agent Bash output remains in the transcript.

### 5.2 Anatomy

```text
+---------------------------------------+
| [◫ App.tsx] [▤ Files]       | [+]     |  header, 46px
+---------------------------------------+
| scrollable tab strip        | fixed + |
|   x closes; middle click    | new page |
+---------------------------------------+
| Active resource body                  |
|  Review: recorded changes + diff      |
|  Browser: plugin chrome + host guest  |
|  File: viewer for a transcript file   |
|  Plugin view: the plugin's own page   |
|  no resource: empty state + tool list |
+---------------------------------------+
 ▌ active tab              • open, inactive
^ 10px transparent resize hit area on the left edge
```

The header is a horizontally scrollable `tablist`. Each open New launcher,
Review, file, or plugin view is one tab with an icon, an ellipsized label, and a
close button shown on hover, focus, or the active tab. Middle-click closes a
tab. The `+` button sits outside the scroller and remains visible when tabs
overflow. Clicking it creates and activates a unique New launcher tab. The
launcher body contains host-owned Review followed by every in-scope
`contributes.views` entry as buttons; Files and Browser are not hardcoded in
the renderer (ADR 0104). The header reserves a tokenized 44px right-side safe
lane for the viewport-fixed work-panel toggle: the 28px control, its 12px
viewport inset, and the header's own 4px control gap
(`--ds-work-panel-control-gap`). That one gap spaces the whole row — the tab
strip to the action group, `+` to maximize, and maximize to the viewport-fixed
toggle — so the three panel buttons read as one group instead of a rail behind
a divider. Because maximize sits between them, the `+` trigger still keeps a
distinct hit target with more than 24px of visual gap on every supported
platform. All three are the same control as every other chrome icon: 28px
square with a transparent seat, so the header reads as quiet icons rather than
filled squares. `+` and maximize take their geometry and hover wash from the
shared chrome-control group in `chrome.css`, not from a rule of their own, and
the viewport-fixed toggle's `aria-pressed` state changes ink and glyph only —
never a background or a raised shadow.

With no resource the body remains open and becomes a concise **New** launcher.
An explicit New tab uses the same data-driven tool list, so selecting a row
replaces that launcher tab with the destination or activates the existing
singleton without duplicating it:

```text
+---------------------------------------+
|                 New                   |  launcher title
|        ◫ Review   ▤ Files              |
|        ◉ Browser                       |  tool rows
+---------------------------------------+
```

### 5.2.1 Light-theme surface

- Panel body uses quiet inset paper (`#fafafa`); the 46px header band and tool
  chrome (review toolbar, browser chrome, file viewer header) stay white
- The 46px header is a clipped tab strip plus a tight `+` trigger. Tabs keep a
  stable `92px–180px` width and a visible gap, so labels do not shrink into
  each other; only the strip scrolls when there are more tabs than the panel
  can show. The trigger is outside it and never scrolls away. A New launcher
  tab carries the concise **New** title and the same data-driven tool rows as
  the former entry point. Shortcut labels are rendered only for real bindings.
- Tab close uses a hover/focus/active `×` affordance and middle-click. The
  active tab uses the normal active fill, while overflow is handled by the
  strip rather than by a second resource list. Launcher rows use the same
  fast hover/focus feedback as other panel rows.
- Active tabs, file-tree rows, and diff headers ease hover fills with
  `--motion-duration-fast` / `--motion-ease-out`. The resize handle matches the
  sidebar: a 32px centered 2px grip that appears on direct hover/focus, with
  the solid accent reserved for keyboard focus and an in-progress drag
- Browser URL and empty-tool chrome share the light inset field treatment used
  by Settings controls (D148)
- Every empty state in the panel — the no-resource body and each tab's own —
  uses the proportions the rest of the app already uses (`.ext-empty`,
  `.projects-empty`): a 38px round tiled icon, a title at
  `--text-base-plus` / `--font-weight-medium-plus`, and muted `--text-md` copy.
  Copy wraps at 34ch rather than 48ch because the panel can be 244px wide. No
  hero art, cards, or marketing framing (design-system §14, D206)

### 5.2.2 File manager plugin surface

The vendored `pi.file-manager` view browses, opens, and edits the project
entirely inside the plugin's isolated page:

- The tree loads one directory at a time, keeps directories above files,
  preserves expanded folders, and shows per-file-type icons and file sizes
  without walking the whole workspace up front. Search (`fs.glob`-equivalent
  filename matching) lists hits without expanding the tree, and refresh
  disables itself while it reloads the root and the expanded folders.
- A context menu on a row offers create, rename/move, **Open with default app**,
  and **Show in folder**. The last two are offered for files only: the host
  refuses them for directories.
- Selecting a file replaces the tree with a focused viewer: syntax-highlighted
  editing with save, a Markdown preview toggle, image and audio/video viewing,
  CSV/TSV tables with paging and sorting, a JSON tree, and read-only SQLite
  browsing with a SQL query box. Binaries report that they cannot be previewed
  rather than being decoded, and every viewer names its own bound — 2 MiB for
  text, 8 MiB for images, 24 MiB for media, none for databases, whose bytes stay
  out of the page.
- Saving is atomic and refuses to overwrite a file that changed on disk since it
  was opened until the user confirms. Loading, read failures, unsupported
  binaries, oversized files, empty folders, and folders that fail to load each
  have a distinct localized state, and a failed directory can be retried in
  place.
- The view chooses which folder of the open project it browses from a control in
  its own top-left area: the project's primary folder by default, its other
  folders after that in group order (ADR 0249), remembered per project and
  independently of what the app shows as the workspace. The switch is
  plugin-local — it changes neither the visible workspace, nor the agent's tool
  roots, nor a session's primary path, nor project instructions or memory
  (ADR 0263). Its own context-menu actions follow that choice: a file of a sibling
  folder is handed to the host as an absolute path, so opening it with the system
  default app or revealing it reaches the file in the folder being browsed
  (ADR 0264).
- The page follows `app.getAppearance` and `appearance:changed` for base theme
  and English/Simplified Chinese copy, and `workspace:changed` for the open
  project and its folder list. `workspace.get`, `app.getAppearance`,
  `fs.openDefault`, and `fs.reveal` are the only host channels it calls; its own
  reads and writes go through its host process, which keeps the jail of the one
  folder the view is browsing — never the whole group — refuses credential
  paths, and records writes to its own audit log (ADR 0241, ADR 0263).

- During a Browser session switch, Main hides the previous page immediately.
  A retained destination page is shown without reloading; a new destination
  stays hidden until its current main-frame navigation commits. Root lookup or load
  completion from a superseded request cannot navigate, reveal, or publish the
  old session as current. A session without a remembered preview stays empty;
  closing the panel or disposing the guest wins over pending work. Normal
  navigation within the same session retains that session's visible content.
  The address bar immediately shows loading feedback. A current main-frame commit
  reveals the page without waiting for images or subframes; those continue to
  drive the loading/stop control. A failed switch or one exceeding the 15-second
  main-frame wait shows a retryable error, with the old guest hidden. Superseded
  and cancelled requests cannot publish over the new navigation. A local file
  address or absolute path that does not resolve to an existing file inside
  the session workspace is rejected before loading and shows a specific
  workspace-boundary message in the browser chrome, including on a blank tab.
  Existing files inside the workspace remain previewable by absolute path.

- Browser address input accepts HTTP(S) URLs and scheme-less web hosts. A
  `localhost` or dotted hostname followed by a numeric port (for example,
  `localhost:3000/index.html` or `example.com:8080`) is treated as an HTTP
  address rather than a custom URL scheme. Unsupported schemes remain blocked;
  workspace file previews continue to use the in-root file path gate.

- Opening an HTTP(S) link in the work panel creates an additional Browser
  resource tab instead of replacing the previous URL. Each tab owns a host-retained WebContents, address, title and navigation
  history. Switching hides/shows pages without reloading, preserving live form,
  scroll and JavaScript state. Hidden pages use background throttling. Closing
  tabs releases their page/CDP resources; no automatic suspension or restart DOM
  recovery is promised. Address-bar and
  ordinary in-page navigation stay in the current tab. Website new-window links
  follow Link open destination: another work-panel tab, or the system browser.

- BrowserPreview creates its resource tab before navigating and never rewrites
  the prior tab. A background navigation is retained for its session's selected
  tab (or consumed once by its first tab). A new blank tab reports empty state.

- Main-frame same-document navigation (fragment links and History API routes) updates
  the browser address, history controls, and loading state without requiring a
  full document load. Subframe events and events from an invalidated session or
  replaced main frame must not publish browser state.

### 5.3 States

| State | Behavior |
|---|---|
| Closed (default) | Not rendered; startup has no retained tabs. The viewport-fixed toggle or `Cmd/Ctrl + J` reveals the active session's panel context without creating a tab. Inline review cards remain available in the transcript because they are message-scoped and do not require the work panel. |
| Open | Docked flex row right of the main pane; opened by an artifact, the viewport-fixed toggle, or `Cmd/Ctrl + J` at a committed preferred width of at least 244px (new-profile default 360px), capped by the live three-column budget. The toggle or `Cmd/Ctrl + J` again collapses it, retaining the session context. |
| Preview (maximize) | MainChat is unmounted and the panel fills the client area beside the sidebar. The mode is transient and restores the prior panel width and sidebar state when left. |
| Multiple artifacts | The header keeps a horizontally scrollable tab strip. The fixed `+` action creates a new launcher tab; its buttons open Review and all in-scope plugin views without duplicating open resource tabs. |
| Session switch | The destination session's retained open state, tabs, active tab, and Browser resource replace the previous session's panel context atomically; neither context is deleted |
| Resizing | The inner left divider follows anchored pointer delta or keyboard input for the panel target; pointer changes are frame-coalesced and committed in the renderer. Escape, pointer cancellation, or lost capture restores the prior panel width. Native window edges resize only the fixed application window on every platform. |
| No workspace | Each tab renders its own "open a project" empty state |
| Open with no resource | `Cmd/Ctrl + J` reveals the panel without creating a tab, so the body renders the New launcher. Clicking `+` creates an explicit, closable New tab with the same launcher rows. Activating a row from that tab replaces it with or selects the singleton view. Closing the final tab leaves the panel open in the no-resource state. |
| Constrained work area | The panel is capped by the shared three-column budget inside the existing client area; MainChat never drops below its 450px floor and the expanded sidebar yields at the threshold |
| New launcher active | The body hosts concise Review and plugin-view buttons. Each row replaces the launcher tab with its destination or activates the existing singleton; the page is independently closeable. |
| Plugin view active | The body hosts the plugin's own isolated page as a native `WebContentsView`, positioned from the measured surface rect. Renderer CSS pixels are converted to native DIP bounds using the current window zoom and recomputed when zoom changes. It remains visible at its full rect while the divider is being resized or a New launcher tab is created; creating a page never pushes the plugin body down or changes its bounds. Embedded plugin documents start with zero root/body margin and border and a transparent background, so the host panel and plugin theme own the visible surface edge. It is hidden whenever the tab is inactive, the panel is animating, or a panel-wide blocking overlay is open — the same rule the Browser preview follows, since both composite above renderer content. A view whose plugin is disabled, uninstalled, reloaded, or crashed is destroyed; the tab stays and re-opens the page on the next lifecycle event (ADR 0104) |
| Plugin out of scope | A view contributed by a plugin that is not active in the current project disappears from the New launcher when the project changes. Unlike contributed themes, which are one global setting and stay unfiltered, a view is scoped work |

### 5.4 Interactions

- Trigger: file/URL references and BrowserPreview create/activate their
  resource tab in the originating session's runtime context. BrowserPreview
  events carry `sessionId`, and the renderer retains that session's preview
  path/URL as its Browser resource. Review is never triggered by a tool
  result: it opens only from the `+` launcher row or from the retained panel
  context the viewport-fixed toggle and `Cmd/Ctrl + J` reveal, so a successful
  workspace Write/Edit cannot open, activate, or resize the panel in any
  session.
  The plan/goal approval artifact still creates or activates a tab in its
  originating session, but the host picks its surface: the bundled file view when
  that view is launchable, otherwise the host file tab (D452).
  The viewport-fixed toggle and `Cmd/Ctrl + J` both toggle the active session's
  retained panel context: they reveal the panel without creating a resource and
  collapse the visible panel without deleting one. With no active session the
  toggle is disabled and the shortcut does nothing. Both are ignored while
  Settings is the active page.
  Background artifacts may update that retained context but never reveal it,
  resize the window, or change visible selection/focus. The transcript does
  not create a global Review changes launcher: each successful workspace
  Write/Edit row owns only its adjacent InlineReviewCard, and another session
  cannot render that card in its transcript. Repeated resources deduplicate
  within the originating session.
- Review truth: host-core adds one bounded `details.review` record to each
  successful workspace Write/Edit result. The renderer reads that record from
  the owning transcript message, so status, counts, and hunks describe exactly
  what that row changed and remain available after a commit, restart, or
  workspace switch. The Review tab is the same session's chronological change
  history, not a current-worktree scan; it reuses the same message-owned cards
  as flat one-line rows under a borderless summary bar (`recorded N changes`
  plus the run's `+`/`−` totals), each collapsed by default until the user
  expands it. Its rollback action
  calls the host; the host compares the current content with the recorded
  post-tool hash and
  returns a conflict without overwriting later work.
- Header tabs: the strip is a `tablist` containing one `tab` for every open
  Review, file, or plugin view. Clicking a tab activates it; the active tab is
  scrolled into view. Its close button and middle-click close it, selecting the
  right neighbor and then the left. ArrowLeft/ArrowRight/Home/End move between
  tabs and Delete/Backspace closes the focused tab. Pressing and moving a tab
  by 8px starts reordering; dropping on either half of another tab inserts the
  source before or after it. Holding the pointer near either edge auto-scrolls
  the strip toward off-screen tabs. `Alt+ArrowLeft`/`Alt+ArrowRight` reorders
  the focused tab without changing its active state. The `+` trigger remains
  fixed beside the strip and creates a new launcher tab.
- New launcher: each `+` click creates a unique, active New tab. Its body uses
  the Review-plus-plugin tool list as buttons. Selecting a row replaces the
  launcher tab with that destination or activates its existing singleton.
  `Cmd/Ctrl + J` itself still creates nothing — it reveals the panel's current
  context, while `+` is the explicit new-page action.
  The "open a project" empty states carry no action button: opening a project
  resets the panel context and hides the panel, so the button would undo the
  surface that offered it (D224).
- Resource header: the 46px header shows the scrollable active tab and fixed
  `+` button. A subagent detail uses a back arrow in the header. Arrow keys,
  Home, End, and Escape operate the tablist; creating a launcher page never
  changes a native plugin surface's bounds.
- Tab close: closing an active tab selects its right neighbor, then its left;
  closing the last tab leaves the panel open on the New launcher. The
  panel-level collapse control is the viewport-fixed shell toggle (not in the
  work-panel content header) and hides the panel without deleting the runtime
  tab set; a later artifact reopens it.
- Context change: selecting another session atomically projects that session's
  retained `{open, tabs, activeTabId, browserResource}` state. The previous
  session's context remains in renderer memory and is restored when selected
  again. A workspace selection with no active conversation hides the panel.
  Every context remains bound to its originating session/workspace, so relative
  file and Browser resources are never reinterpreted against another workspace.
- Resize: the inner left-edge handle changes the panel's committed width in the
  renderer. Moving it left grows the panel into MainChat's internal space until
  the shared budget is exhausted; when the 450px floor is reached the expanded
  sidebar collapses immediately, and moving it right gives that space back to
  MainChat. `ArrowLeft` / `ArrowRight`
  adjust the panel width in 16px steps (`Shift` uses 32px), and `Home` / `End`
  reach the current dynamic minimum and maximum. Pointer math is anchored to the press position
  and starting panel width, so grabbing the handle cannot jump the divider;
  moves are frame-coalesced. Escape, pointer cancellation, and lost capture
  restore the press-time panel width. The 10px hit area keeps a column-resize
  cursor and suppresses text selection during the gesture. A double-click on
  the divider restores the default 360px width, clamped by the same live
  minimum and three-column budget, so a reset never breaches the MainChat
  floor.
- Persistence: all session contexts are renderer runtime state only. On app
  startup, open state, tabs, active-tab selection, file requests, and Browser
  resources reset; only the committed preferred `{width}` remains in
  localStorage `pi.desktop.workPanel`. Opening and collapsing never request a
  positive native reservation and never change native window bounds. The panel
  flexes inside the existing client area, so MainChat reflows beside it while
  retaining its 450px hard minimum; the expanded sidebar is the column that
  yields, and closing the panel restores a sidebar the layout collapsed.
  Background session artifacts never update the
  visible panel or window geometry.

### 5.5 Accessibility

- `<aside>` landmark. The header exposes a `role="tablist"` with one
  `role="tab"` per open New launcher or resource, `aria-selected`,
  `aria-controls`, roving `tabIndex`, and localized close buttons.
  ArrowLeft/ArrowRight/Home/End move through tabs; Delete/Backspace and
  middle-click close the focused tab. The `+` button is a direct action with a
  localized label and no popup state. A New tab's body is a labelled
  `role="tabpanel"` containing a labelled `role="group"` of ordinary buttons;
  the legacy no-tab reveal remains a plain labelled group. Each resource body
  remains a `role="tabpanel"`.
- Resize handle: focusable `role="separator"` with
  `aria-orientation="vertical"`, a localized label, dynamic
  `aria-valuemin` / `aria-valuemax` / `aria-valuenow`, visible focus, and
  Arrow/Home/End keyboard control. Escape cancels an active pointer gesture.
- Every resource close and the viewport-fixed panel toggle expose localized
  names. The toggle uses `aria-pressed` for open versus closed.

### 5.6 MVP constraints

- Tab content specs: Review has host-guarded rollback but no line comments;
  Browser is user-driven (no agent control); Files is read-only
- Single panel instance; no per-tab detach or split

### 5.7 Subagent task conversation

A topology node opens the selected delegate in the same right-side dock as the
work panel. The dock is an inset grouped side sheet: a sticky identity header,
the task description as a full-width card, and the delegate's live process.
It does not render separate Details or Output tabs.

- The selection is renderer-local and session-scoped: it stores only the
  `sessionId` and delegation id, then re-finds the current Task and its
  `parentToolCallId` rows from the live/retained transcript. The header and
  process therefore update as thinking, tool calls, and answer fragments stream
  in.
- The task description is the Task call's `task` argument, rendered as one
  selectable inset grouped card. The delegate's thinking, tool rows,
  and answer fragments reuse the same components and styling as the main
  conversation. Task/node titles, descriptions, and step summaries use the
  available width and wrap or clamp to multiple lines; long paths, commands,
  and tool summaries in the live process wrap inside the dock instead of
  becoming one-line ellipses. Reports and counters remain omitted from this
  compact surface.
- The dock has one scroll owner, the panel body. The scroll owner is
  keyboard-focusable and exposed as a polite `role="log"` so streamed rows
  remain discoverable without forcing focus changes. The live process is
  rendered in normal content flow without a nested `.subagent-run-rows`
  scrollbar, so a long process cannot create a second scrollbar or leave a long
  empty tail. The detail column and its process wrapper must opt out of flex
  min-content sizing, so long commands, paths, and tool summaries stay inside
  the committed panel width instead of expanding the side sheet beyond the
  client area.
  While pinned to the latest output, the panel body follows new process rows;
  a real upward gesture pauses follow and exposes the standard jump-to-latest
  control.
- The selected delegate uses a sticky identity header: a 36px avatar with a
  status dot, the agent name as the title, and the effective model plus a
  concrete non-`off` thinking level as a caption (for example, `GPT-5.6-Luna
  Max`). `off`, `omit`, and models without reasoning support add no suffix. A
  tinted status capsule and elapsed time sit on the same row, trailing the
  identity, and never wrap onto a second line; the name ellipsizes first. The
  same caption appears on every delegation topology node, and its accessible
  name and hover title contain the complete model/level label.
  The task is an inset grouped card
  under a **Task** section label, left-aligned and full-width, not a transcript
  bubble. The card shows at most four lines by default; longer tasks expose an
  inline Show more / Show less control with a disclosure chevron. The live
  process uses an **Activity** section label (it does not repeat the agent
  name), a trailing step count, and one subtle vertical timeline with no nested
  card, so unused panel space reads as one continuous work surface.
- A delegate that settles without completing explains why, because the process
  alone does not: a `Failed`, `Timed out`, or `Aborted` capsule with no reason
  is all a reader gets, and a delegate that dies before emitting a message row
  has no other carrier for its failure. When the delegation roster entry
  reports `error: { code, message }` (ADR 0089), the panel closes with an error
  card in the transcript's error visual language — the localized
  `errors.<code>` sentence when that code is registered and the localized
  `chat.subagentStatus.*` outcome otherwise, the stable code, and the raw
  message behind a Show details / Hide details disclosure with a copy action.
  The disclosure control sits in the card's heading so it stays reachable while
  the details are collapsed, and the card follows a **non-success** terminal
  outcome, so a completed or still-running delegate never shows one.
- The dock header identifies the view as **Subagent** and offers close and
  collapse controls. Closing returns to the previously selected work-panel
  resource, if any; `Cmd/Ctrl + J` hides the whole dock. Selecting another node
  replaces the task and process in place without changing panel width or the
  conversation scroll position.
- A session switch or leaving the chat route hides the selection. A stale or
  deleted delegation shows a localized unavailable state and never displays
  another session's rows.

## 6. SessionList

### 6.1 Purpose

List user sessions inside the sidebar: global pinned shortcuts, followed by
unpinned history for retained project tabs and path-less sessions.
Pin/archive/collapse state is a presentation over durable host
sessions, not a replacement persistence model.

A scheduled-task run's transcript is never part of this list: the run owns its
session (`task_runs.session_id`), the host reports that ownership as
`scheduledRun` on every session summary, and the Scheduled route is its entry
point. Global session search hides the same rows. Deleting the task releases the
transcript back into the ordinary lists (issue #1291).

### 6.2 Anatomy

Groups and session items:

```text
PINNED
           Pinned session title             project-name
[folder] current-project                         [+]
           Session title
[star] pinned-project                             [+]
           Session title
[folder] another-project                         [+]
           Session title
SESSIONS                                      [msg+][↕]
           Session title
```

Rows inside a project group are dated. The today bucket draws no header;
yesterday, the previous 7 days, the previous 14 days, and everything older each
draw a muted uppercase label above their rows, and only a bucket that holds rows
draws one:

```text
[folder] current-project                         [+]
           YESTERDAY
           Session title
           Session title
```

That label is an ordinary row of the list rhythm — no disclosure, no state, no
`aria-expanded` — unlike a project header, which is a real collapsible group.

Spacing ladder in the sidebar lists (`space-0.25` / `space-0.5` / `space-2` per
`04-ux/07-ui-design-system.md` §6.1):

| Relation | Gap |
|---|---|
| Row to row, including a date label and the load-more row | 1px |
| Project group header to its first row | 2px |
| Last row of an expanded group to the next group | 8px |
| Collapsed group to the next group | 1px |
| Section label to its first row | 2px |
| Sidebar section to sidebar section | 8px |

The 8px tail belongs to the expanded group itself, so the spacing is decided by
the preceding group alone: an expanded group is followed by 8px whether the next
group is expanded or collapsed, and a collapsed group is followed by 1px either
way.

The fold is one motion, not two. A collapsed group is a single grid row that
animates `1fr` → `0fr` over the 200ms normal duration, so every frame is a real
fraction of the group's measured height instead of a `max-height` clamp that
spends most of its curve above the content and then snaps. The rows are clipped
by an inner box with `min-height: 0`, never faded — opacity stays 1 for the whole
fold — and the 2px / 7px inset lives on the list inside that clip, so it travels
with the rows instead of holding the closed row open. Under
`prefers-reduced-motion: reduce` the fold keeps both endpoints and runs in a
near-zero duration. A folded group keeps its rows mounted, `aria-hidden`, and
`inert`, so they leave the tab order as well as the accessibility tree.

### 6.3 States

| State | Appearance |
|---|---|
| Active | neutral-accent outlined ring, active bg highlight, text-primary |
| Inactive | bg-secondary, text-secondary |
| Hover (inactive) | bg-tertiary |
| In progress | warning-orange breathing dot; no motion under reduced-motion |
| Completed | success-green check mark |
| Failed | error-red circled alert mark |
| Pinned project | filled accent Star replaces the Folder glyph; ordered before unpinned projects within the selected sort |
| Pinned conversation | shown once in the global Pinned section, with project context and the selected session sort |
| Archived | omitted by default; shown only when archived view is enabled |

### 6.4 Interactions

- Click: activate session
- Project matching uses the normalized full project path, never only the folder
  basename.
- Unpinned sessions for retained paths appear beneath their corresponding
  project group. Global pins remain available when their project is collapsed
  or closed; all sessions for closed paths remain discoverable from Settings →
  Project archive.
- Selecting a temporary session clears the active workspace so session and
  tool context do not imply project access.
- Rename opens a modal title editor from the session overflow menu or a
  project-archive task row. The editor trims the value, limits it to 80
  Unicode code points, focuses the field on open, traps focus, and supports
  Escape to cancel. Saving updates the task label across the sidebar,
  topbar, project archive, and search without changing transcript or recent
  activity metadata.
- Pin/archive actions update renderer presentation metadata; delete remains
  the explicit durable host operation.
- Create branch snapshots the idle conversation's complete current transcript
  into an independent session. The child stays in the same project or
  standalone Sessions section and becomes active; later transcript/configuration changes
  do not affect the source. The action is disabled for a running source.
- Copy conversation ID writes the durable session id to the clipboard. Open
  session path opens `<data_dir>/scratch/<sessionId>/` in the system file
  manager, creating the directory if it does not exist yet. Both actions
  appear only while developer mode is on.
- Copy conversation link writes the `pi-desktop://session/<id>` reference to
  the clipboard without developer mode. Pasting it into another conversation's
  Composer draft sends a bounded excerpt of that conversation with the turn,
  and the user message then shows it as a chip (§20B).
- Selecting a conversation with a different project first activates that
  project's workspace. A running turn in the previously selected session is
  not aborted.
- Sidebar body-level menus opened from toolbar or row triggers remain
  content-sized and use the same fixed rule as right-click menus: open 4px to
  the anchor's right without flipping to the left. Their surface width is
  capped for narrow viewports. This includes the Sessions sort menu,
  session/project overflow menus, and section create menus.
- Title start alignment: Within the same group level, session titles across
  ordinary sessions, team lead sessions (both expanded and folded), running,
  permission-wait, error, selected rows, and pinned or native sessions share an
  identical horizontal start coordinate (`rect.left`, within 1px). Status
  indicators and team disclosure chevrons occupy fixed dedicated leading slots
  and never overlap titles or displace their start position. Pinned (`IconPin`)
  and Native badges are placed after the session title in a trailing slot,
  ensuring leading badges do not shift title alignment. Team member sessions
  maintain a distinct deeper indentation (+22px). Long titles truncate with an
  ellipsis without crowding trailing row actions.
- Keyboard: arrow up/down, Enter to select
- Rename: row menu or project-archive task action
- Delete: row menu

### 6.5 Accessibility

- Each group is a labeled `section`.
- Scope-specific create buttons expose localized `aria-label` values.
- Active rows expose the selected visual state and retain their full title in
  a tooltip.
- Archived state and every task status are announced rather than conveyed by
  color alone. The status slot also uses different geometry for selected, in
  progress, completed, and failed.

### 6.6 MVP constraints

- Search remains a local title filter; archive visibility and ordering are
  local view controls rather than host queries.
- Temporary means **not bound to a project**, not ephemeral storage; these
  sessions survive restart.
- The sidebar has one scroll region: the pinned section, the session section,
  the Projects heading and the project list move together, while the
  destinations above and the footer below stay fixed. The session section shows
  five top-level rows and one load-more row, the project list takes the rest of
  the scrolled height, and the empty space below the last project still belongs
  to the project section. Every pinned row is shown without a cap. The one
  scroller uses the same global 6px, trackless, transparent-at-rest rule as the
  conversation and work-panel scrollbars; the semantic-ink thumb appears when it
  is hovered, focused, or scrolling and remains visible while dragging.

---

## 7. ChatTranscript

### 7.1 Purpose

Scrollable container rendering the ordered sequence of user messages, assistant
turns, lightweight tool activity rows, and permission cards for a session.
Provider-level assistant fragments separated by tool calls remain distinct in
storage but compose into one assistant turn until the next user message.

### 7.2 Anatomy

```text
+----+-------------------------------------+
|map | [User MessageBubble]                |
|rail| [Thinking disclosure]               |
|    | [Assistant Turn]                    |
|    |   [Assistant fragment]              |
|    |   [ToolCallRow]                     |
|    |   [PermissionCard] (interrupt)      |
|    |   [Assistant fragment (resume)]     |
|    |   [Meta + one action toolbar]       |
|    | [User MessageBubble]                |
|    | ...                                 |
+----+-------------------------------------+
```

### 7.3 States

| State | Behavior |
|---|---|
| Session activation | First activation re-pins and positions at the last record during layout, before the pane's first painted frame; a revisited pane restores its own retained scroll position instead |
| Session transition | A warm destination pane is revealed immediately with its retained content and position. If it is running or still holds a not-yet-flushed completed reply, its live renderer snapshot survives the durable revalidation read. A cold destination leaves the visible pane on its own session under a thin progress track until it commits; nothing is dimmed, hidden panes stay mounted and inert, and current stream updates are not deferred |
| Streaming | New tokens append; auto-scroll only while pinned to bottom |
| Turn start | Send / retry / regenerate re-pins follow mode and jumps to bottom |
| Thinking-only streaming | Transcript opens; the latest thinking disclosure opens unless the user has taken it over; no empty answer bubble; the tail status continues to identify the running turn |
| Running fallback | Compact animated-dot Working row throughout the running turn when no specific runtime phase or planning state is known, including pauses after partial output or completed tools. Goal settlement and session restoration reconcile the approved execution with Host history. An old Goal cannot restart the indicator after a follow-up ends or clear the indicator of a newer live turn. |
| Running planning | Compact animated-dot Planning / Goal row in that same slot throughout the planning turn; a runtime phase takes precedence, and pending user interaction or turn completion hides it. The Composer mode chip pulses |
| Idle | Scrollable; no auto-scroll |
| Permission pending | PermissionCard inserted inline; transcript continues after resolution |
| Context checkpoint | Existing transcript remains visible; compaction adds one divider row after the message it covers and one warning toast |
| Error | Error MessageBubble with actionable retry link |

### 7.4 Interactions

- Scroll: the first upward scroll movement immediately pauses auto-scroll,
  cancels pending follow work, and shows the "scroll to bottom" floating button;
  stream or resize updates cannot pull the viewport back down; send / retry /
  regenerate re-pins and jumps to bottom
- Hover message: its action row appears — Copy and the row's other per-turn
  actions.
- Assistant fragments emitted before and after tool calls compose into one
  `role="article"` turn. The turn exposes one trailing meta row and one action
  toolbar; Copy joins all contentful fragments in order, while Fork and
  Regenerate use the last contentful assistant message as the durable boundary.
  The toolbar mounts only when those actions are available: active turns and
  turns with assistant errors reserve no empty toolbar box. Running feedback
  stays adjacent to the last output instead of sitting below invisible buttons.
  Preserve the normal 14px assistant bottom padding and the runtime lane's
  full reserve (24px from a plain-text fragment to its status label at the
  default scale). User messages retain their real hover-action row and normal
  spacing, including before the first assistant output. Opacity hides those
  buttons without removing their space, so hover does not shift content.
- Toggle Thinking disclosure: expand/collapse reasoning independently from the
  final answer. The latest reasoning row opens while it streams and closes when
  the turn settles only if the user has not interacted with it. The expanded
  content's left rule is itself a pointer and keyboard-focusable collapse
  control.
- Hover code block: copy button appears
- Click a transcript file reference with `:line[:column]`: resolve the file
  first, then open it in the host `file:` tab and scroll the requested line into
  view. Plain project-file references still prefer the bundled file view, whose
  open contract does not carry a line position.
- Hover or focus a minimap marker: show the localized sender and a bounded
  plaintext preview; multiple assistant fragments produced within one user
  turn are combined into one AI-response marker and preview; nearby markers
  magnify horizontally without reflowing the rail
- Click a minimap marker: smoothly scroll its message near the top of the
  transcript viewport
- Scroll the transcript: update the active minimap marker against an anchor
  near the upper third of the viewport
- Show the minimap rail only while the transcript overflows one page; if
  content fits the viewport, hide the rail even when two or more markers exist.
  Exception (D269): while earlier history is withheld above the mounted window or
  an older page is still on the host, the rail stays visible with its
  earlier-history continuation regardless of marker count and overflow
- Click the earlier-history continuation: run the same grow-then-fetch
  escalation as reaching the top. It is labeled and disabled while a page loads,
  never shows a message preview, and disappears once the whole history is loaded
  and mounted
- Center the minimap stack inside the unobstructed vertical span below the
  46px titlebar and above the docked composer. As marker count grows, compress
  marker pitch and spacing so every marker remains inside that span rather
  than entering the native window drag region
- Follow-scroll requests from stream events and content resize are coalesced to
  at most one pending animation frame. A new token cannot cancel and recreate
  already scheduled follow work.
- An upward manual scroll takes priority over a pending follow frame, including
  sub-threshold trackpad movement that remains close to the bottom. Downward
  scrolling re-pins only after the viewport returns within 48px of the bottom.
- Minimap content resize checks only overflow. Message-position measurement is
  reserved for scrolling, marker identity changes, and viewport resize, so a
  streamed content height update does not scan every message twice.
- Context compaction never removes, collapses, or replaces visible message
  rows. It adds one non-message divider row per compaction, anchored after the
  last message that checkpoint covers; the row ends whatever assistant turn it
  falls inside, and a row whose anchor no longer exists is not drawn. The
  `new_context` tool is a normal tool call and reaches the processing group like
  any other.

### 7.5 Accessibility

- `role="log"` container
- `aria-live="polite"` for new content announcements
- Each user message and composed assistant turn: `role="article"` with
  `aria-label` describing sender
- Thinking uses a button disclosure with `aria-expanded` and `aria-controls`;
  the localized label distinguishes Show thinking from Hide thinking, and the
  collapsed panel is hidden from accessibility and focus traversal
- The minimap is a localized navigation landmark; every marker is a button
  labeled with its message sender
- The marker nearest the reading position exposes `aria-current="true"` and
  keyboard focus opens the same preview available on pointer hover

### 7.5a Global session content search

- The existing global search input matches session titles, project metadata,
  and indexed user/assistant message text across all host-visible sessions.
- Group matches by session, show the complete matching-message count, and
  preview up to two snippets with localized sender labels, timestamps, and
  literal keyword highlighting. Metadata matches have a distinct badge.
- Each body preview shows the sentence or line containing the first match,
  using Chinese/English sentence punctuation and line breaks as boundaries.
  Preserve the complete sentence when it fits 180 characters; longer sentences
  use an ellipsized window that always includes the entire query. Render the
  whole bounded preview with normal wrapping, including on narrow windows;
  line clamping must never hide the matching text. Matches have a clearly
  visible background highlight in both light and dark themes.
- Keep archived sessions hidden in empty-query recents and discoverable through
  an explicit query. Exclude deleted sessions. Body-bearing untitled sessions
  remain discoverable through their content.
- Load more continues host session pagination; a renderer's loaded sessions or
  the old 50-session/100-message limits cannot truncate discovery.
- Clicking a message snippet closes search, opens its original conversation,
  and scrolls to the clicked message's matching rendered text with a visible
  literal highlight. A heading with body matches selects its first snippet;
  metadata-only headings use ordinary session navigation. Mouse and keyboard
  must select the same target ID, including individual assistant fragments.
- Old targets load a bounded 60-line original `UiMessage` window centered on
  their stable ID. The selected message keeps complete text beyond the usual
  display cap. Render the same transcript, Markdown, message actions, and
  composer; do not open a separate reader. Preserve the live cache separately.
  Upward paging and Load later messages extend the reading window. The existing
  latest-message control and a new turn return to live output. Actions on an
  old message prepare canonical input before editing, retrying, or branching.
- Ordinary history and search use one retained-session reading view, shared
  with subagent details. A nested answer reveals its owning Task and opens the
  existing details dock at the answer, even when the parent is outside the page.
  Do not silently ignore targets that have no top-level transcript row.
- Hidden Markdown URLs, syntax, and file-chip paths map to their visible source
  owner. Highlight and scroll to that element when the raw query has no literal
  rendered text. Preserve normal Markdown and file/link interactions.
- Canonical changes with unchanged IDs must invalidate stale reading content.
  Preparing edit/retry/branch inputs must also account for partial history and
  display-limited text, even when the selected message is already visible.
- Release bottom following on a search jump. Brief layout corrections may keep
  the selected text visible, but stop on a real reading gesture. Composer focus
  must not move the transcript. A missing target reports failure without jumping
  to an unrelated message; stale requests must not override a newer target.
- Preserve the query in memory when closing/reopening search. Debounce queries
  and reject stale results and errors after a new query, closure, or navigation.
  Loading and failure states must not masquerade as an empty result.
- Keep page, settings, and command results available. Arrow keys and Enter
  navigate session headings, snippets, Load more, and the existing result
  types. IME composition Enter must not activate a result; Escape during
  composition must not close search, including events bubbling from its input.

### 7.6 MVP constraints

- Global search locates a matching message inside its original conversation
  (ADR session-content-search). An independent in-transcript find bar remains
  outside this scope.
- No inline message branching tree; regenerate variants remain linear per user
  root turn. Session-level Create branch produces an independent conversation
  row instead of adding tree chrome inside the transcript.
- The minimap renders when at least two eligible turn markers exist **and** the
  transcript content overflows one viewport (scrollHeight > clientHeight), or
  whenever earlier history remains unmounted or unloaded (D269).
  Each visible user message creates one marker; all contentful assistant
  fragments until the next user message create one AI-response marker anchored
  to the first contentful fragment. Tool-only rows do not create markers or
  split an AI response, and a one-page transcript never shows the rail.
- Marker previews are capped at 280 source characters and are display-only
- Derived visible rows, minimap rows, and activity grouping share the immutable
  `messages` projection with the Composer context inspector. After warm-up, an
  ordinary same-shape delta updates indexed changed rows without rereading
  unchanged message bodies or rebuilding completed groups. This applies to the
  normal 100-row page and deliberately loaded full histories, and to foreground
  and background session caches. Shallow array copies
  remain permitted; cold loads and structural changes may rebuild the projection.
- Completed rows and unchanged parts within a large active turn/activity group
  retain their render boundaries. Deferred presentation consumes one immutable
  projection snapshot. Older-row and child updates, terminal re-keying, Copy,
  disclosure state, minimap previews, session switching, and reader-owned scroll
  positions must remain fresh; performance reuse must not hide these changes.
  Event-to-DOM latency, long tasks, and heap samples are diagnostics, not a
  hardware-independent timing guarantee.

---

## 8. MessageBubble

### 8.1 Purpose

Single message render — either user (plaintext) or assistant (markdown streaming).

### 8.2 Anatomy

**User message:**

```text
+------------------------------------------+
| plaintext message content                |
|                    timestamp · edit icon  |
+------------------------------------------+
```

**Assistant message:**

```text
+------------------------------------------+
| [Thinking ▾]                             |
|   separate reasoning markdown (optional) |
| ──────────────────────────────────────── |
| [markdown rendered content]              |
|   code blocks: mono, bg-inset           |
|   inline code: mono, bg-inset           |
|                    timestamp             |
+------------------------------------------+
```

### 8.3 Layout

- Max content band: 760px default, user-resizable via dual edge handles
  (D439 / ADR 0277). Assistant, tool, decision, and structured assistant-error
  rows follow the band; error cards fill their message column without a second
  fixed width cap. User plates stay `min(82%, 600px)`.
- The live band is `min(available pane, preferred)`. Collapsing the sidebar
  no longer tightens a 640px ceiling; the outer pane stays fluid and the
  width transition follows the sidebar dock.
- Dual 12px handles sit on the band edges: invisible at rest; hover/focus
  reveals a short 2×40px capsule mixed from `--ds-text-primary` (18% dark /
  12% light). Dragging lengthens it to 56px at a slightly stronger mix.
  Double-click resets to 760px. Arrow keys step the width; Home restores the
  default; End fills the pane.

- User: right-aligned, theme-neutral soft plate (`color-mix` on primary ink,
  never a fixed accent tint), borderless, `radius-lg-plus` with a tighter
  bottom-right corner, capped at `min(82%, 600px)` so short prompts read as
  chat turns rather than full-width blocks. The plate shrinks to the
  prompt's max-content rather than stretching to that ceiling; inline file
  chips use a definite 240px name cap so a pasted file plus a short prompt
  stays compact. User body is plaintext with
  preserved hard newlines (`white-space: pre-wrap`);
  only trailing/leading composer trim is applied, never internal newline
  collapse. Serialized `@path` file references render as compact leaf-name
  chips matching the composer node (icon + ellipsized name; canonical path in
  the tooltip and accessible name). Image attachments that are not already
  inlined as `@path` chips render as bounded thumbnails (data URL from
  `fs/readImageDataUrl`); unresolved loads keep the chip. A referenced
  conversation (`kind: "session"`) renders as a chat-icon chip labeled with the
  shared reference label and the referenced title; the tooltip and accessible
  name come from the catalog, and activating it opens that conversation
  (§20B). Bare path tokens in message text recognize Unicode letters and
  digits. In user-message prose,
  these are candidates only: show a chip after the existing `fs/resolveRef`
  lookup confirms a real file. Pending, missing, or failed lookups preserve
  the exact original text, including `使用llama.cpp`. Explicit `@path` refs
  and structured attachments retain their existing chips without speculative
  lookup. At most 32 unique candidates per message are checked, with four
  concurrent lookups across visible rows; additional candidates remain text.
  Confirmation is scoped to the message text, workspace path, and session; changing
  any of these discards old results and cancels queued work. Newly created
  files are reconsidered when the message remounts or its scope changes, not
  by polling. Non-ASCII filenames, spaces, and Windows drive/backslash paths
  remain whole candidates. User-message paths outside the allowed roots stay
  plain after verification, while assistant references and tool paths remain
  clickable so the opener can explain the access limit. Home paths stay plain.
  Clicking a chip
   completes the reference through `pi-desktop/fs/resolveRef` — the whole open
   project is searched, its group's folders primary first (ADR 0263) — and opens
   where it resolved: a project file in the bundled `pi.file-manager` work-panel
   view (the host `file:` tab when that view is unavailable), a session-scratch
   or attachment file in the host `file:` tab, and a `.html`/`.htm` page of the
   primary folder in the side browser. A primary-folder file is addressed to the
   view as a project-relative path and a sibling-folder file as an absolute one,
   which is also how scratch and attachment files are addressed. A resolved
   image thumbnail resolves and opens the same way. A chip whose reference
   matches nothing opens nothing and reports itself; an absolute path outside
   every allowed root reports the access limit separately. The OS default application
   is no longer what this click does.
  HTTP(S) URLs remain inline text links. Bare URLs preserve balanced parentheses
  in paths, queries, and fragments; an unmatched closing parenthesis wrapping
  the URL in prose stays outside the link. Sentence punctuation immediately
  after a closing URL parenthesis stays outside as well; suffixes such as
  `(draft).html` remain part of the URL. Plain clicks — including markdown
  links, autolinked URLs, inline-code URLs, and remote images — follow the
  persisted Link open destination setting (Work panel browser by default, or
  the system default browser). Right-clicking a link opens a body-level
  context menu with Open in default browser, Open in work panel, and Copy
  link address. Modifier clicks (Ctrl/Cmd/Shift/Alt) continue to open
  externally. Long URL links wrap
  within the plate and keep logical-start alignment instead of inheriting the
  browser's centered button text. They stay part of the selectable message
  text: a drag across the plate selects the URL with its surrounding prose,
  and copying that selection keeps the URL, even though the link is a button
  and chrome buttons are otherwise unselectable.
- Assistant: transparent surface, left-aligned, markdown rendered at full
  content width. Workspace file paths in that markdown are previewable:
  inline code, markdown links, and bare path tokens (with a known
  extension) complete and open like a chip against every folder of the open
  project (ADR 0263): the resolved file in the bundled
  `pi.file-manager` view (the host `file:` tab without it), a `.html`/`.htm`
  page of the primary folder in the side browser, and nothing plus a report when
  the reference matches no file. Local markdown images render
  inline via the same contained data-URL channel, with a chip fallback.
  Right-clicking a loaded inline image offers Copy image (PNG bytes on the
  system clipboard, reported by toast) and Download image (saved under the
  referenced file's name) before the file actions.
  Unprefixed relative paths
  resolve from the workspace root; `./` and `../` resolve from the workspace
  root in chat, and from the viewed file's directory when previewing a
  markdown document in the files tab. Parent escapes stay inert.
- Thinking: separate lightweight disclosure above the answer with no card
  background or outer border. Its Sparkles/chevron trigger uses secondary text,
  and the expanded markdown is indented by a subtle theme-token left rule. It
  is never concatenated into answer markdown.
- Hover actions: quiet icon-only action chips under the bubble — Copy on idle
  assistant turns; Fork and Regenerate on completed assistant turns; Edit and
  Delete on user turns. A streaming assistant turn omits its Copy action until
  the response settles. Assistant rows expose neither Delete nor Edit. Chips
  render the glyph
  alone: the label is carried by `aria-label` plus a themed hover/focus
  tooltip 8px above the chip (compact raised shadow, not the composer glow),
  never as visible caption text (D137). Right-aligned
  for user turns, left-aligned for
  assistant turns; visible on hover/focus-within. Regenerate truncates the
  durable transcript to the nearest preceding user prompt and re-runs that turn
  in place instead of appending a duplicate branch. When more than one
  variant exists, a ChatGPT-style `current / total` pager on the root user
  turn switches archived branches without losing history (D109). After
  Retry/Regenerate starts, the root user turn remains in the live transcript
  and owns the pager whenever `revisionCount > 1`; replacing the assistant/tool
  tail must not move or detach that pager from the user bubble. The pager is
  part of the message action toolbar: hidden by default and revealed together
  with Copy on row hover or keyboard focus. Right-clicking a user message or
  an assistant turn opens the same action vocabulary as a body-level
  pointer-anchored menu (Copy, Select text, and the row's own Edit / Delete /
  Regenerate / Branch / revision items). Right-clicking empty transcript
  space, a system row, or a permission/outcome card opens a conversation
  menu: Copy conversation, Select conversation text, Scroll to top, Jump to
  latest. Quote, Annotate, and Open side chat stay retired (ADR 0268). A
  streaming or empty assistant turn that would produce no items opens
  nothing. Copy on a speaking-turn menu writes the live selection in that
  turn captured when the menu opened; a collapsed caret, or a selection
  outside the row, falls back to the whole turn.
  Copy conversation reads the complete session on demand, including unloaded
  history and untruncated message text, and preserves the visible in-flight
  tail. It does not change the reading window or scroll position. A failed
  read reports an error without copying partial history. Copying from the
  menu reports through the toast host because the surface closes as soon
  as the item runs.
  Fork creates and activates an independent session whose snapshot ends at the
  selected assistant response, requires an idle source, and leaves that
  source's transcript, live runtime, and provider cache state untouched (D134).
  Opening a user-message editor must hydrate canonical history before seeding the
  draft when the loaded transcript is partial or display-limited. Never seed an
  editable draft from clipped display text. Failed reads keep the editor closed
  and show an error; stale reads after navigation or a new turn cannot open it.
  Slash invocations still seed their original typed command.
  Edit belongs to the user turn: it swaps the prompt bubble for a focused
  composer-radius editor filled with `--ds-tile-deep` (the same 8% mix as a
  user bubble) so it stays distinct from the pane without an outer shadow.
  Transcript rows paint-contain and the scroller clips overflow, so a
  composer lift would be cut off at the plate edges (D297: in-flow surfaces
  use tone, not stroke). Focus paints an inset 2px accent ring. The textarea
  is unboxed inside that plate; localized Retry and Cancel sit in a 28px footer
  (Escape cancels, Cmd/Ctrl+Enter retries; both shortcuts are ignored during
  IME composition, preserving the draft; slash turns seed the typed
  `command` form so retrying re-expands the template). Opening it widens the
  user column to the assistant reading width and hides the action toolbar.
  Retry runs the Regenerate path with the current text in the same session,
  even when the text is unchanged, so the replaced prompt and its whole
  answer tail are archived as a D109 revision and the pager walks back to
  the original exchange (D274).
- Tool-mediated assistant output uses one visual turn from the preceding user
  message to the next user message. Intermediate provider message boundaries
  remain visible as ordered markdown fragments around activity disclosures but
  do not create additional meta rows or action toolbars. The single Copy action
  copies all contentful fragments in order; Fork and Regenerate target the last
  contentful fragment so existing durable transcript semantics remain intact
  (D157).
- Assistant meta: optional model badge under the answer. The compact
  context inspector lives at the right end of the workspace strip above the
  input (D652; it sat in a footer below the input before) and always mirrors the
  newest assistant turn that reported usage (D347). Occupancy, remaining
  capacity, used/window counts, turn total, and provider
  input/output/cache/reasoning/hit-rate are that turn's newest usage-bearing
  assistant message (the last model request), using
  `input + output + reasoning + cacheRead + cacheWrite` (D355). They are not
  the sum of every model call in the visual tool-loop. Before usage exists,
  the entry shows a disabled neutral ring, the `Context` label and `—`, with a
  localized unavailable accessible name; it never fabricates 0% or 100%. The
  trigger is a quiet button in the strip's trigger styling: the ring, a visible
  direction label (`Used` or `Remaining`), the percentage and, once the host
  reports session totals, a `·` and the session token total (`148K tok`). The
  label hides at the 450px floor and the separator with the session total at
  560px; the accessible name stays the context sentence and the session total is
  announced as its description. The leading figure (ring fill, percentage, token
  label, popover heading, tooltip, and
  `aria-label`) follows `settings.contextUsageDisplay` — `"used"`
  (default) or `"remaining"` — so the ring fills by `usedRatio` or
  `remainingRatio` accordingly. Other consumers of the existing ring variant retain
  their previous rendering. Low capacity changes the semantic color based
  on remaining capacity (remaining ≤ 25 % warning, ≤ 10 % critical)
  regardless of display mode, without making color the only signal.
  Clicking the trigger (or activating it from the keyboard) toggles a
  non-modal panel whose heading follows the same display-mode figure beside the
  `~used / window` counts, then a used-capacity bar (segmented with a three-row
  legend when diagnostics exist, a single fill otherwise) and two unboxed
  summary values side by side: the last turn's token total and its generation
  speed. A labelled Session block follows with two read-outs of host-ledger
  totals (`session.usageTotals`): rounds and steps, then tokens and cache hit
  rate. An unavailable host, or a session without cache reads, shows an em dash
  rather than a partial or zero value, and the speed is not repeated there.
  Model usage is compressed into one two-column grid that retains exact
  last-request input/output/cache/reasoning values
  and the provider-reported cache hit rate when available. Tool usage is
  compressed into one aggregate row showing tool types, calls, and estimated
  tokens; per-tool rows, share bars, source badges, and the explanatory
  estimate note are intentionally omitted from the default view. Rows below
  the heading share one muted-label / tabular-value rhythm separated by
  spacing; the popover keeps its floating-layer edge and draws no inner
  section rules (D297). Generation speed is a completed-turn value in tokens
  per second and is not updated while a response is streaming. The Open
  dashboard and Compact context actions sit side by side at the foot of the
  popover and stack when a localized label does not fit. It does not invent
  System prompt or Skill percentages: the accounting
  contract only supplies actual provider and aggregate tool statistics. Compact
  context delegates to the existing store workflow and is enabled only for the
  same idle editable Desktop session that opened the panel, with collected usage
  and no pending permission, question or plan approval. Native, remote, read-only
  and Team-member sessions cannot use it. The click synchronously rechecks all
  gates, closes the panel after starting, and a session switch dismisses stale
  popover details. The
  context-window total uses the same effective model window as the agent
  sidecar: a published models.dev `limit.context` replaces a legacy 128k
  generic binding seed, while a non-default per-model Advanced value remains
  explicit. Unknown models use the provider's generic default window. The
  panel is portaled to the document body as a fixed viewport overlay, flips
  above or below the trigger, clamps its horizontal bounds to the
  conversation pane — the work panel's native browser/plugin surfaces
  composite above every renderer layer, so anything crossing the pane's
  right edge would be covered regardless of z-index (D357) — and
  repositions on scroll, window resize, or conversation-pane geometry
  changes (sidebar and work-panel toggle, resize, and entrance animation
  are observed through a pane `ResizeObserver`, since none of them emit
  resize or scroll events) so no clipping ancestor or native surface can
  hide it (D103, D184, D244, D347). When the active session has an
  installed context checkpoint,
  the panel adds one muted summary line for the compaction count and newest
  summary's estimated token cost; the transcript still shows one row per
  compaction (D203).
- Gap: 12px vertical padding between consecutive message rows (denser than
  consumer chat, closer to WorkBuddy task transcript); assistant turns add a
  little extra bottom air so a completed answer separates from the next prompt
- Font: text-base (14px) for body; text-sm (13px) mono for code
- Tool activity: tool-name classification selects a semantic 15px icon;
  `fork`, `fork_agent`, `fork_task`, and `fork_session` use the GitFork branch
  icon instead of the generic tool glyph.

### 8.4 States

| State | Appearance |
|---|---|
| Streaming | transparent like a completed turn — no left rail, no reserved inset, no whole-turn `--ds-tile` (D323); content grows. The tile belongs only to a subagent/delegation card (D319) |
| Thinking streaming | disclosure open; answer bubble omitted until answer text exists |
| Complete | transparent full-width markdown; no streaming chrome |
| Error | Compact assistant error card in transcript; localized summary and stable code share one header with the details disclosure; details still opens to redacted provider response, provider/model IDs, and copy action; the card offers localized Continue and accessible Dismiss actions. Dismiss affects renderer-only visibility keyed by message id and preserves the original UiMessage/host transcript. Configuration failures show Open settings. The session-scoped failed-turn recovery card is a fallback for terminal failures without a structured assistant error, so both cards never render for one turn |

### 8.4a Context compaction row

Not a bubble: a full-width divider between transcript rows, drawn after the last
message its checkpoint covers.

- One centered label — how many times the session has compacted — with no
  hairline on either side (D297); the label and its vertical spacing alone
  mark the checkpoint.
- A second muted segment states the summary's estimated token cost, or that no
  summary was generated (the no-summary family).
- `--ds-text-muted` at `--text-2xs` with tabular numerals; the detail segment
  steps up to `--ds-text-secondary`. Margins match the transcript's row rhythm.
- `role="separator"`. No actions, no hover state, no selection, no disclosure.
  Nothing about a checkpoint is editable, so the row is informational only.

### 8.5 Accessibility

- User: `aria-label="User message"`
- Assistant: `aria-label="Assistant message"`
- Thinking trigger exposes localized Show/Hide labels, `aria-expanded`, and an
  `aria-controls` relationship to the reasoning panel
- Context inspector trigger (composer toolbar) is keyboard focusable, exposes a
  localized remaining percentage and token count, carries `aria-haspopup="dialog"`,
  `aria-expanded`, and an `aria-controls` relationship to the panel, and opens
  the same compact summary on click or keyboard activation; Escape or a click
  outside closes it and returns focus to the trigger
- The inspector panel is portaled to the document body and positioned in
  viewport coordinates, but its horizontal clamp is the conversation pane: the
  work panel's native browser and plugin surfaces composite above every
  renderer layer, so a panel that reached the panel column would be covered
  whatever its z-index. When the pane is narrower than the panel, the popover
  narrows with the pane instead of crossing that edge.
- Timestamps: `aria-label` with full time string, visual shows relative time
- Right-click menus are `role="menu"` with `role="menuitem"` rows, arrow /
  Home / End navigation, Escape / Tab / outside-press / reader-scroll
  dismissal (a scroll the app makes behind the menu does not dismiss it), and
  an accessible name (`chat.messageMenu` or
  `chat.conversationMenu`). Focus returns to whatever the right-click
  interrupted. While editing a user message, Copy uses the selected draft text
  (or the whole draft if the caret is collapsed), and Select message text selects
  the draft. Saved-message Edit, Delete, and revision actions are not offered
  until editing ends.

### 8.6 MVP constraints

- No message reactions
- No edit user message (deferred)
- Copy assistant answer excludes thinking text

### 8.7 Markdown & code rendering (implemented)

Renderer: `apps/desktop/src/components/Markdown.tsx` + `apps/desktop/src/lib/shiki.ts`
+ prose styles under `.prose-chat` / `.code-block` in `styles/prose.css`.

- **Streaming without jank**: runtime content chunks render directly, without a
  second renderer-side typewriter or animation-frame state loop. Source splits
  into top-level blocks via the same remark/GFM/math grammar used for rendering;
  raw source slices preserve CRLF and offsets. Each block renders through a
  memoized `<ReactMarkdown>`. While streaming only the tail block re-parses
  (incremental parsing from the last block boundary); an unclosed math fence
  retains its entire body in that tail, including blank lines. A Mermaid fence stays in the normal source-code presentation
  until its matching closing fence arrives; partial streamed diagrams never
  enter the diagram parser. Splitting is skipped entirely for a message that
  declares a link or footnote definition, wherever it sits: definitions resolve
  across the whole message, and footnotes also number, reuse and back-link
  across it, so the message renders as one parse context and gives up per-block
  memoization for as long as it streams.
- **Plugins**: `remark-gfm` (tables, task lists, strikethrough, autolinks),
  `remark-math` + `rehype-katex` (inline `$…$` or `\(…\)`, display `$$…$$`
  or `\[…\]`). Raw HTML is
  parsed by `rehype-raw` and immediately constrained by the extended
  `rehype-sanitize` default schema; only the renderer-owned audio/video/source
  additions and the `math-inline`/`math-display` classes on `code` (which keep
  TeX `\[…\]` in display layout) are admitted. KaTeX's Vite-inlined WOFF2 fonts
  are allowed by the renderer's `font-src 'self' data:` CSP directive.
- **Copying a formula (D619)**: a selection that covers rendered math reaches
  the clipboard as the TeX it was written in — `$…$` inline, `$$…$$` on its own
  lines, each run widened past any run inside the formula the way a code span's
  fence is, so a formula carrying a literal `$` still reads whole. Inline stays
  the narrow run because an inline formula's TeX can carry a newline, and a
  `$$` run at the start of a line opens a flow block and swallows the
  paragraph. KaTeX paints every formula twice (a MathML tree and a visual one), so
  the platform's own copy wrote both renderings and never the source
  (issue #414). `lib/selection-tex.ts` reads the TeX back out of the MathML
  `annotation` and grows a cut that lands inside a formula to the whole formula;
  `hooks/use-copy-tex.ts` is the single document `copy` listener the shell owns,
  and the transcript's right-click Copy reads the same selection through the
  same module. Only the formulas are rewritten: the reduced clone is read back
  through `Selection.toString()`, the serializer a copy itself runs, and read
  inside the element the selection came from, so the cascade deciding that
  reading is the live one. The prose, lists, tables and code blocks that share
  the selection therefore read exactly as the platform already read them — the
  chrome a copy leaves behind included, whether `base.css` marks it
  `user-select: none` by selector or it is inert only by inheriting the shell's
  default. A selection with no formula in it is left to the platform entirely;
  nothing else is tested, because Chromium raises a copy inside the selection
  it derived the event from, so a whole selection reaches the clipboard as its
  source however deep in it the event was raised. The copy writes one flavour,
  `text/plain`: taking
  the event over drops the platform's `text/html` too, and none is written back
  — the reduced clone is app markup, so it would carry the `user-select: none`
  chrome the text reading drops, and carrying the rendering instead would paste
  every formula twice, KaTeX's stylesheet being the only thing that hides the
  MathML tree. A rich paste target falls back to the plain text.

  Math boundaries remain parseable after copying: touching inline fences get
  one separator, and every prose dollar in the copied text is escaped, together
  with backslash runs that would otherwise escape a fence.
  Annotation whitespace is preserved; widened multiline inline math uses a
  literal `<span>` wrapper to prevent a flow opener when pasted at column zero.
  TeX newlines are not flattened because they can terminate `%` comments.
  The wrapper is Markdown source in `text/plain`, not a `text/html` payload;
  compatibility with external editors that disallow inline HTML is not promised.
  Regression coverage checks both copy entry points and Markdown round trips
  for adjacent formulas, prose dollars on either side, formatting wrappers,
  line/block boundaries, padding, and multiline math including TeX comments.

- **Mermaid diagrams (D165)**: a completed `mermaid` fenced block in assistant
  answer prose renders through the official Mermaid package. The dependency is
  dynamically imported only when a diagram approaches the viewport; Mermaid's
  global theme configuration and render calls are serialized. Diagram source
  is capped at 20,000 characters and graph edges at 500. Strict security,
  protected configuration keys, disabled HTML labels/links, and a second
  DOMPurify SVG-profile pass precede insertion. Unsafe external/media elements,
  `foreignObject`, event-capable links, and URL attributes are removed. Invalid
  or oversized input falls back to a readable source view. The toolbar toggles
  diagram/source and copies the original source; light/dark theme changes
  re-render the SVG. Thinking prose deliberately keeps `mermaid` fences as
  source code so a collapsed reasoning trace cannot start diagram layout.
- **Syntax highlighting**: Shiki singleton with the JavaScript regex engine
  (no wasm), themes `one-light`/`one-dark-pro` following `data-theme`.
  A coding-focused local catalog exposes 48 canonical grammars plus common
  aliases; each grammar lazy-loads on its first matching fence tag with a
  plain-mono fallback until ready. Tags outside that catalog remain readable
  plain text instead of pulling the full Shiki language distribution into the
  application. The canonical catalog is `astro`, `bat`, `c`, `cpp`, `csharp`,
  `css`, `dart`, `diff`, `docker`, `dotenv`, `go`, `graphql`, `groovy`, `hcl`,
  `html`, `ini`, `java`, `javascript`, `json`, `jsonc`, `jsonl`, `jsx`,
  `kotlin`, `lua`, `make`, `markdown`, `mdx`, `mermaid`, `nginx`, `php`,
  `powershell`, `prisma`, `proto`, `python`, `ruby`, `rust`, `scala`,
  `shellscript`, `sql`, `svelte`, `swift`, `terraform`, `toml`, `tsx`,
  `typescript`, `vue`, `xml`, and `yaml`. Streaming code re-tokenizes only
  changed lines by chaining GrammarState (per-line cache), so per-frame cost
  is constant regardless of block size.
- **Code block chrome**: `.code-block` single-surface card (radius-md-plus,
  no border since D297 — a `--ds-tile` plate; dark `#282c34`, light `#fafafa` — matching One Dark Pro /
  One Light editor bg). Header is transparent (language tag left, copy right);
  body `pre`/`code`/token spans have **no nested background**, so Shiki token
  colors sit on the one card surface. Body text at text-sm-plus /
  leading-relaxed with horizontal scroll and tab-size 2.
- **Prose**: calmer chat density — body at text-base / leading-prose with
  pretty wrapping; heading ramp h1 `text-xl` (no underline since D297) → h2
  `text-lg-plus` → h3 `text-lg` → h4 `text-base-plus` → h5/h6 `text-base`
  secondary; blockquotes are a soft `--ds-tile` plate with no rule (D297);
  hr is pure spacing; lists use quieter markers and flex task
  rows; inline code gets a soft gray tint and no border; tables drop cell
  borders for a `--ds-tile-deep` header and zebra `--ds-tile` rows and wrap
  in `.table-wrap` (rounded shell, header row, even-row wash, hover wash).
  The wrap fills the transcript width; the table itself uses `max-content` with
  a 100% floor plus per-cell floors (`th` 7rem, `td` 5rem, `td` cap 26rem), so a
  short table still fills the column and a wide one scrolls horizontally inside
  the rounded wrap, fading the edge that still hides content. Cell text breaks
  at spaces (`overflow-wrap: break-word`); inline code never breaks inside a
  token (`overflow-wrap: normal`) and wrapped fragments keep their chip radius.
  Numeric body columns (every filled cell is a bare number) align right with
  tabular numerals in secondary ink; explicit GFM `:---` / `---:` alignment wins
  over that automatic rule.
  Display math sits in a subtle inset plate. Thinking prose reuses the same
  hierarchy at text-sm-plus / secondary color.
- **Light theme**: paper-quiet surfaces — links use soft underlined ink
  (not hard black/blue), inline code `#f2f2f2`, fenced code cards use One
  Light `#fafafa` (no nested wash / drop shadow), blockquotes `#f6f6f6`,
  tables on white with `#f3f3f3` header / `#fafafa` zebra. Dark fenced code
  uses One Dark Pro `#282c34`.
- **Links**: plain click previews in the work panel; modified click keeps
  `target="_blank"` so main routes through `shell.openExternal` after the
  http(s)/mailto allowlist (D330); in-window navigation stays blocked.
- **Long transcript behavior**: `.thread-scroll` sets `overflow-anchor: none`
  (pinned-follow owns the scroll position), `.message-row` and
  `.tool-activity-group` use `content-visibility: auto` with an intrinsic size so
  far-offscreen rows skip layout and paint, and offscreen Mermaid diagrams defer
  loading and layout until they approach the viewport.
- **Bounded first commit**: activating a session whose history exceeds the
  initial mount budget mounts only the newest entries in that commit, with a
  spacer holding the remaining scroll height, and expands to the steady-state
  window on the next frame. The gate is derived during render from the session
  being painted; deciding it from an effect instead makes the switch mount the
  whole history, discard it, and rebuild it. The bounded commit also raises the
  settle veil (D287): late row heights (Markdown, code blocks,
  `content-visibility` placeholders) are measured under it rather than painted.
- **Bounded mounted history**: the mounted history is a trailing window over the
  loaded history, not all of it. Reaching the top escalates in two stages —
  mount more of what is already loaded, and fetch an older page only once the
  window covers all of it. Both stages add height above the reading position, so
  both take the same pre-paint scroll anchor. The window resets per session, and
  the spacer stays scoped to the first commit: a permanent spacer under the
  steady-state window would make the user scroll a blank viewport to reach the
  growth trigger. `content-visibility` alone does not bound this cost — it skips
  layout and paint for offscreen rows while retaining their React trees, Markdown
  ASTs, and highlighting tokens.
- **Minimap describes mounted rows**: the minimap resolves a click by finding the
  marker's `data-minimap-id` node inside the scroller, so its message markers are
  built from the mounted entries. Built from every loaded message while the window
  withholds older rows, it would draw dashes whose click target does not exist.
- **Withheld history is stated, not hidden** (D269): message dashes stay
  mounted-only, and everything above the window is represented by one dotted
  continuation control that triggers the same escalation. Without it the rail
  disappeared exactly when navigation was most needed — a bounded tail holding a
  single tool-heavy turn has fewer than two markers and often does not overflow.
- **History advances on boundary visibility** (D269): the top loading row is
  observed inside the scroller with the same near-top threshold the scroll handler
  uses. An underfilled tail page, a page whose fetched rows all land outside the
  mounted window, and a window transition can leave `scrollTop` untouched, so a
  scroll-only trigger could never fire again. A collapsed scroller and a pinned
  overflowing transcript whose `scrollTop` has been reset to 0 are not treated as
  "at the top", so opening or revealing a session cannot page back to the start.
- **Minimap hover cost**: dash magnification is applied by writing a custom
  property per dash, and dash centers are measured in a separate read-only pass.
  Reading a dash's geometry inside the same loop that writes to it forces one
  synchronous layout per dash on every hover frame. The measurement is refreshed
  when the marker set changes and whenever the rail's own box resizes: the rail's
  height derives from `--composer-dock-height`, which the composer republishes as
  its draft grows, so dashes move without a marker change or a window resize.

#### Markdown table actions

Every rendered Markdown table carries a 32px head strip in the code-block
header language: a muted lowercase label on the left and Copy as Markdown,
Download as CSV, and Expand table on the right. Copy preserves inline Markdown and column
alignment and produces a standalone table even inside a quote or list. CSV
contains the displayed cell text, UTF-8 with BOM, quoted fields, and CRLF rows;
quotes and cell line breaks are escaped, and formula-leading nonnumeric cells
are exported as text. Clipboard failures produce an error toast.

The expanded view uses a modal dialog with the existing theme tokens, a scrollable
table and opaque sticky headers, and copy/download controls in its header
beside Close. Columns retain readable minimum widths; narrow previews scroll
horizontally instead of crushing short labels. It follows streamed rows,
contains keyboard focus, closes with Escape or Close, and restores focus to its
trigger. Native work-panel surfaces remain hidden while the modal is open.
Tables retain their existing inline layout and link/file actions. No editing,
sorting, new settings, persistence, or host protocol is introduced.

---

## 9. ToolCallRow

### 9.1 Purpose

Lightweight inline disclosure row showing a semantic tool action, its primary
argument hint, status, and a readable rendering of the result. It follows D071
and is intentionally not an elevated card.

One contiguous tool/search/thinking segment between progress paragraphs becomes an
ordinary processing group only when it has two or more visible items. A singleton
uses its item disclosure directly, and Task topology keeps its existing container.
While the turn is active, the ordinary group owning the execution segment opens in
Detailed and remains closed in Compact; when it settles, an untouched Detailed
group closes. Detailed auto-opens a leaf payload only when the literal final item
of the last activity group is an eligible tool-call or hosted-search row. Earlier,
failed and denied rows remain closed, and a final thinking item does not select an
earlier tool. Compact keeps every tool/search payload closed.

The group header shows `Processing · 12s` while active or `Processed for 12s`
after completion, plus bounded item and issue counts. Expanding it reveals the
ordered activity rows and their independent result disclosures. A failed child
remains an error on its own ToolCallRow but does not make the group or whole turn
terminally failed; terminal agent errors remain owned by the assistant error or
TurnOutcomeCard surface. A user action on a group, item, or collapse rail claims
that level and its ancestors without toggling them, so streaming and completion
never reverse the chosen state or close around focused/selected content.
Elapsed labels use compact automatically carried units: seconds below one
minute, minutes plus seconds below one hour, and hours plus minutes (and
seconds when non-zero) from one hour onward. Zero-value units are omitted, so
`90m` is rendered as `1h 30m`.

### 9.2 Anatomy

```text
[sparkle] Processing · 12s  3 steps                 [›]
          ├─ [file] Read /src/foo.ts        [›]
          ├─ [search] Searched TODO  24 matches   [›]
          └─ [terminal] Ran pnpm test  exit 1  • Failed  [copy] [›]
             3 passing
             1 failing
```

- The leading Lucide icon reflects the action type: file, folder, search,
  edit, terminal, web, or generic tool.
- A multi-item group header owns elapsed time plus item and issue counts and stays
  in the transcript after completion. In Detailed the active group starts open and
  closes on completion only if untouched; completed groups otherwise start closed.
  Compact groups start closed. A singleton has no group header.
- Tool/search payloads remain collapsed in Compact. In Detailed, only an eligible
  literal final item of the last activity group starts expanded; failed/denied
  items remain closed, and a final thinking item does not select an earlier tool.
  Live thinking follows its own disclosure policy and never opens sibling payloads.
- The processing group spans the full available assistant column, so expanded
  result details keep a usable width even when the header or payload is short.
- The visible label is a natural-language action (`Read`, `Ran`, `Searched`),
  not the raw function name. Running actions use the progressive form.
- The primary argument is a clamped single-line monospace hint.
- Result chips follow the hint: exit code (error hue), match/file counts,
  replacement count, Write byte size, Read line count plus its 1-based closed
  line range (`{lineCount},L{offset+1}-L{offset+lineCount}`), `truncated`, and
  `scratch`. Read uses `offset` and `lineCount` from the returned window rather
  than `fileBytes`; if those fields are unavailable, it omits the read-size
  chip instead of presenting the whole-file size as the amount read. A
  successful exit earns no chip — the row status already says so. The
  `truncated` chip follows `details.truncated` and therefore appears only when
  this result was cut short, not when a Read window of a longer file was filled
  (D306).
- Live activity remains in the processing group, its latest row, or the
  dedicated runtime indicator; no additional status capsule is rendered.
  Long paths remain in the row summary and are ellipsized.
- The disclosure chevron is quiet until hover/focus or expansion.
- A `run` row's head carries two more controls than the others, because its
  command lives only there (D226, §9.10): the outcome with a toned dot, and a
  copy control beside the chevron. That outcome comes from the exit code the
  shell reported, not from the status of the call that carried it (D227).

### 9.3 Expanded blocks

The expanded body is a list of labeled blocks, never a JSON dump (D192). The
pi-ai result envelope carries the structured payload in `details` and repeats it
as text for the model; only the structured half is rendered, so no byte appears
twice.

| Tool | Blocks |
|---|---|
| Read | `File content` — syntax highlighted from the file extension |
| Write | `Written content` — highlighted from the target extension |
| Edit | `Changes` — compact diff, only when no ReviewChangeCard owns one |
| Bash | `Output`, `Errors` (error hue), unframed and unlabelled (D227, §9.10); empty channels omitted. The command stays in the head; a PermissionCard, which has no head, still shows it as `Command` (shell) |
| Glob | `Files` — clickable workspace paths |
| Grep | `Matches` — grouped by file with a `line` gutter and clickable path headings for `outputMode: content`; a clickable path list for `filesWithMatches`; `path` → hit count fields for `count` |
| any host `notice` | `Note` — neutral, after the blocks it qualifies (search scoping, clipped long lines, Read window) |
| any failure | `Error` — message plus code, listed first |
| unmapped payload | scalar entries as label/value fields; long or multi-line strings as their own labeled block; nested objects as JSON |

- Arguments appear as an `Input` field block only when the result blocks did not
  already carry them, or for opaque tools (`use`, `fork`, `fetch`) whose
  arguments are the interesting part. The argument already shown as the row hint
  is not repeated, and a command withheld from the body never returns as one:
  a run that printed nothing opens on an empty body, not on its arguments.
- Every block exposes a compact copy action that copies the full payload, not
  the visible slice.

### 9.4 Layout

- Outer row: transparent, borderless, shadowless, approximately 24px high
- Icon: 15–16px; disclosure chevron: 12px
- Header gap: 4px; expanded tool-call details align with the row's own content
  start and do not add a second horizontal inset. The collapse rail remains
  available beside the expanded body. Thinking disclosures and subagent
  topology nodes retain their dedicated hierarchy insets.
- Chips: monospace `--text-2xs`, `--ds-tile-deep` fill (no border, D297), error hue for exit codes
- Code, file list, match list and field blocks: `font-mono text-sm`,
  independently copyable, capped at 260px with internal scrolling
- File-list paths are block-level, start-aligned rows (same box as Grep path
  headings). A full-width `<button>` must not justify the path's characters
  across the block.
- Diff blocks reuse the review card's `.diff-line` rails
- Only expanded content receives an inset surface and subtle border

### 9.5 States

| State | Header treatment | Expanded content |
|---|---|---|
| Running | Progressive action with readable text and a pulsing marker; a `run` row also shows its spinner and pulses the status dot beside `Working…` | Detailed opens the active multi-item group; only an eligible literal-final tool/search payload opens. Compact payloads stay closed; live thinking follows its own indicator/disclosure policy |
| Success | Past-tense action + result chips; no green success badge, except a `run` row's dot and `Done` | Result blocks, then arguments if not already shown; an untouched active group closes on completion, while manual group/item choices and the detailed literal-final leaf state are retained |
| Error | Past-tense action + compact danger status; details remain collapsed by default and open only on user request. A `run` row is in this state whenever its command exited nonzero, whatever the call reported (D227) | Error note first, then arguments |
| Denied | Muted `Denied` status; payload remains closed until requested | Permission result when available |

### 9.6 Interactions

- Click the row: expand/collapse only that result payload. Compact payloads start
  closed. Detailed starts a payload open only when the row is the eligible literal
  final item of the last activity group; earlier, failed and denied rows remain
  closed until the user opens them.
- A file path that a row or its result names is a link, not decoration: clicking
  the summary path of a `Read`, `Write`, `Edit`, or `fetch` row, or a path in a
  result's file list or match groups, completes the reference through the same
  opener a chat chip uses (`pi-desktop/fs/resolveRef`) and opens where it
  resolved — a project file in the bundled `pi.file-manager` view, a
  session-scratch or attachment file in the host `file:` tab, and a `.html` /
  `.htm` page of the project's primary folder in the side browser (ADR 0262,
  ADR 0263). Such a click opens the file instead of toggling the row's
  disclosure, and a reference that matches nothing reports itself without
  opening a panel. A tool surface picks no destination of its own.
- Click the processing header: expand/collapse only that ordered activity list.
  Detailed opens the active group and closes it on settlement only if untouched;
  completed groups otherwise start closed. Compact groups start closed. Opening a
  group does not expand every item, and sibling groups remain independent.
- Click or keyboard-activate the left rule beside expanded thinking, tool details,
  delegated work, or processing steps: collapse that owning disclosure without
  changing adjacent expansion state. Item interaction also claims its containing
  group and whole process as user-owned without toggling them; automatic stream or
  completion transitions never reverse those states.
- A failed child row remains error-hued and reports its failure in the row header,
  but its payload is not auto-expanded. The containing group settles as
  `Processed for {elapsed}` with an issue count even when a later tool recovered.
  Expansion uses a short height/opacity transition and keeps collapsed content inert.
- Running updates replace the latest partial output in place. Bash's cumulative
  `details.output` partial result is rendered through the stdout channel, while
  the completed `details.stdout` value wins when both are present. Blocks are
  built on expansion only and unchanged rows are memoized, so collapsed rows do
  not parse or rerender on streaming ticks.
- Results are presented before arguments so the primary result has higher
  information priority.
- File paths and Grep hit headings open in the work panel when they resolve
  under the workspace root; paths outside it stay plain text.
- Host truncation markers remain visible and cannot be bypassed by expansion.
  Rendered lists and diffs are capped and report the hidden remainder.
- Syntax highlighting is skipped above 100 KB or 800 lines.

### 9.7 Accessibility

- `role="region"` with `aria-label="Tool call: {toolName}"`
- Status announced through localized `aria-label` text
- Expand/collapse: `aria-expanded` + `aria-controls`
- Expanded-content left-rule collapse controls are native buttons with a
  localized accessible name and a visible keyboard focus ring.
- Copy actions carry `aria-label="Copy {block label}"`
- Keyboard focus uses the standard inset focus ring

### 9.8 MVP constraints

- No word-level diff refinement; the Edit diff is line-based
- No cross-row activity grouping until turn boundaries are available to the
  transcript component

### 9.9 Delegation cards and fan-out topology (D201, D265, D268, D271, D302, D319, D323, ADR 0062)

A `Task` call is presented as a node of a delegation card, not as a compact tool
row — one delegation reads the same as a fan-out (D265). The node names the
delegate it ran, taken from the rows it produced or, before any arrived, from
the call's own `agent` argument, and carries the call's short `description`. The
resolved model id is shown immediately after the delegate name, from the
structured `Task` result details.

The topology node is width-aware at every panel size. Its title may occupy up
to two lines, its description is clamped to two readable lines, and its step
summary can wrap rather than forcing the user to resize the divider. Complete
descriptions remain available through the node's accessible name/hover title;
the node and its live process never create horizontal overflow.

The lifecycle rows (`TaskWait`/`TaskList`/`TaskStop`) stay compact tool rows —
they are not topology nodes and must not inflate the subagent counts — but they
are presented as subagent rows rather than as generic tool calls (D269). A
lifecycle row is called with delegation ids, which read as bare UUIDs, so it
never summarizes from its own arguments:

```text
└─ [bot] Waited for subagents  2 subagents  explorer, fixer   Failed  [›]
   ├─ Notice
   │  ## explorer (d1) — completed …
   └─ Details
      explorer     completed · 3s · 6 turns
      fixer        failed
```

- **Its summary is the roster it reports on**, by agent name, read from
  `details.delegations[]` (`TaskWait`/`TaskList`) or `details.stopped[]`
  (`TaskStop`). A repeated agent is counted (`explorer ×2`) rather than listed
  twice, and a subagent count chip sits beside the label.
- **Its status badge rolls up that roster** using the same
  `chat.subagentStatus.*` vocabulary as a topology node: anything still running
  keeps the row running, a `failed`/`denied` member outranks a completed
  sibling, and otherwise a non-completed member (truncated, timed out, stopped)
  is surfaced ahead of `completed`.
- **Its label names the action on subagents**, not "Delegated": only `Task`
  delegates. The row carries the `delegate` bot icon in the subagent accent so
  it scans as belonging with the card it reports on.
- **Its body is the roster as a named table**, one line per subagent with status,
  runtime and turns, led by the joined reports as a notice — never the raw
  `delegations[]` JSON. A lifecycle row has no brief of its own, so the ids it
  was called with do not reappear as an argument block.

```text
[flow] Subagent completed   1 subagent · 1/1 finished · 40s        [›]
  ┌────────────────┐    ┌───────────────────────────────────────────┐
  │ (◎) Main agent │────│ [bot] code-reviewer  claude-sonnet-4-5 · Completed · 32s │
  │ Coordinating 1 │    │ check the store diff                      │
  │ delegated task │    │ 3 steps                                   │
  └────────────────┘    └───────────────────────────────────────────┘
```

Clicking a topology node opens a dedicated `subagent` tab in the work panel —
the same tab strip that hosts Review, files, and plugin views — instead of
expanding the transcript. Re-opening the same delegation activates its tab;
parallel delegates coexist as independent tabs. The tab renders the delegation
as a conversation:

```text
┌──────────────────────────────────────────────┐
│ [bot] [code-reviewer] [✕]  [bot] [explorer#2] [✕]   [+] ⤢ │
├──────────────────────────────────────────────┤
│                    ┌──────────────────────┐ │
│                    │ Review the changes   │ │
│                    │ in src/stores.       │ │
│                    └──────────────────────┘ │
│ ● Thinking …                                │
│ ● Read store.ts                             │
│ The store diff looks consistent. …          │
│                    ┌──────────────────────┐ │
│                    │ Now check the tests. │ │
│                    └──────────────────────┘ │
│ ● Edit composer.tsx                         │
├──────────────────────────────────────────────┤
│ (Transcript extends to the bottom)         │
└──────────────────────────────────────────────┘
```

- The tab is a message list, not a card: every `Task` call of the resume
  chain renders its `task` argument as a user row (the main transcript's user
  bubble), and the delegate's thinking, tool, and answer rows under that call
  render with the same message-list language, so a follow-up prompt reads as
  the next user turn.
- The display-only tab has no composer or disabled input placeholder. Its
  transcript fills the available height and has no send path.
- Tab labels carry the agent name captured when the tab opened, with a
  strip-order `#n` suffix when the same name occurs more than once; a
  localization fallback covers a delegate with no name.
- Tabs are never opened automatically when a delegate starts. They persist
  after the delegate settles until the user closes them and are scoped to
  their session like every other tab.
- The conversation is re-found from the session's live/retained messages, so
  streaming rows keep arriving in the open tab while the delegate runs.
- A delegation whose Task calls are missing renders a localized unavailable
  state. Delegation rows remain excluded from the parent turn stream and
  minimap.

- Runs are rebuilt from the message list on every render, so group memoization
  compares them by row identity and length rather than by object identity —
  otherwise a streaming delegate would freeze at its first row.
- Every `Task` call in an activity group becomes one full-width delegation card
  rather than a compact tool row, a lone delegation included (D265). The
  default presentation uses transparent avatar rows showing name, task, state
  and measured elapsed time. Clicking a row opens its read-only details; no panorama entry is shown.
- **The card contains only those `Task` calls** (D319). Consecutive `Task`
  starts stay in one topology group so a fan-out still reads as one card.
  Parent thinking, workspace tools (`Read`/`Grep`/`Bash`/…), and lifecycle rows
  (`TaskWait`/`TaskList`/`TaskStop`) are a separate processing group — before
  the card, after it, or both — so the parent's own work is not painted as
  subagent work. The tile, the “Subagent working” header, and the topology
  canvas belong only to that Task group. The parent turn itself stays
  transparent while streaming — no whole-turn tile wrapping thinking, tools, or
  answer fragments (D323). The card keeps 16px inset from its
  tile edge so the graph and any leftover rows do not sit on the border. The task rows keep it too: the row list is inset 8px and each row pads 8px, so an avatar sits on the same 16px column as the header and the hover wash clears the rounded corner (PI-UI-1114).
- A delegate's terminal Task snapshot updates its topology node, settled count,
  elapsed time, and open detail dock immediately, even while siblings or the
  parent remain active. A completed delegate is green and stops spinning.
  Terminal Task state takes precedence over older lifecycle polling snapshots
  that still say `running`; the same outcome survives transcript reload.
- A topology group stays live — open once, ticking elapsed, labelled working —
  while any of *its* delegates is still running, even when the parent has
  already moved on to a later processing group in the same turn. Elapsed time
  uses that card's own delegation `startedAt`/`completedAt`, not the immediate
  `Task` tool-call duration and not a later fan-out in the same turn. After
  the parent turn has ended, leftover `running` nodes reconstruct as
  `aborted` (the runtime aborts them at run end) unless a `TaskStop` row
  already marked them `stopped`. `TaskStop`'s `details.stopped[]` is a
  lifecycle status source, same as `TaskWait`/`TaskList` `delegations[]`; a
  snapshot that still says `running` is presented as `stopped`. A finished
  session therefore never keeps a live “Subagent working” card.
- The brief spawn window before a delegate settles is presented as a creating
  state rather than a generic running one. Because the parent `Task` returns
  its structured handle (`delegationId`, `startedAt`) only at its own
  `tool_end` (ADR 0089), a `Task` row that is `running` with no delegation
  payload is identified as still being created: its node and dock badge read
  `chat.subagentCreating` (“Starting subagent…”), the status icon pulses in
  the subagent accent, and the elapsed clock ticks from the call's own
  `createdAt` instead of waiting for the handle — so the creation phase never
  reads as stalled. Once the result arrives the node transitions to the normal
  `running` presentation and continues from its real `startedAt`.
- The expanded card renders a low-noise dotted canvas with one main-agent root
  connected to the `Task` nodes in parent-row order. The runtime exposes no
  delegate dependencies and forbids nested `Task`, so the renderer must not
  invent delegate-to-delegate edges or a downstream summary node.
- Each node shows the definition name, effective model id, short description,
  explicit outcome, runtime duration and step count. The duration uses the
  delegation registry's
  `startedAt`/`completedAt` timestamps (and ticks live while the node is
  running), not the immediate `Task` tool-call duration, and uses the same
  automatically carried `h`/`m`/`s` format as the processing-group header.
  Outcome prefers the
  structured `Task` result
  (`completed`, `truncated`, `timed_out`, `aborted`, `stopped`, `failed`) and falls back to transport
  state (`running`, `error`, `denied`, `success`). Clicking the node expands the
  existing brief/report/counters and nested rows; the report remains printed
  exactly once.
- A topology that first appears while the turn is active opens once so progress
  is visible, then closes when its activity settles if the user has not
  interacted with the card. Reloaded history remains collapsed by default. A
  user click on the card header or its collapse rail owns the card disclosure;
  later lifecycle updates never reverse that choice. The header and every node
  are keyboard disclosures with `aria-expanded`/`aria-controls`; status is
  written in text and reinforced visually rather than conveyed by color alone.
  At narrow chat widths the graph becomes a vertical flow without horizontal
  page overflow.

### 9.10 A run row's command lives in its head (D226)

A `run` row is the one row whose primary argument is the whole point of the
call. Its head already prints that command, so the body opens on the output
rather than on a `Command` block repeating what the reader just read. The two
things the body no longer offers move up into the head.

```text
└─ [terminal] Ran  pnpm test  exit 1   • Failed  [copy] [›]
   desktop test 648 tests
   1 failing: run head keeps its caret
```

- **The command appears once.** The body of a `run` row holds `Output`, `Errors`
  and any host `notice` — never the command. A PermissionCard has no head of its
  own, so it keeps showing the command it is asking about.
- **Copy sits beside the chevron** and yields the command as it was written,
  including newlines the one-line head hint had to squeeze out.
- **The body is the output, unframed** (D227). A `run` row's blocks drop their
  heading and their card — no border, no fill, no per-block copy button — so the
  expanded row reads like the terminal the text came from. The 260px height cap
  and its scroll stay: a long build must not bury the transcript. `Errors` keeps
  its tint, and each channel's name is carried for assistive technology in place
  of the heading that used to name it.
- **Streaming keeps one stdout channel.** While Bash is running, the renderer
  accepts the runtime's cumulative `details.output` partial result and presents
  it as stdout. The completed `details.stdout` value takes precedence when both
  fields are present, so the final result cannot regress to an older progress
  snapshot.
- **The outcome is what the command did, not what the call did** (D227). It is
  read from the exit code the shell reported: non-zero is `Failed` even when the
  tool call around it came back fine, and a killed shell that reports no code at
  all is `Failed` too. Tools that report no exit code fall back to the call's
  status; a row with neither states nothing rather than claiming `Done`.
- **The outcome is stated, success included**: a toned dot plus `Done`,
  `Failed`, `Denied`, or `Working…`. A `run` row shows no spinner; the running
  dot pulses instead, and holds still under `prefers-reduced-motion`. The label
  carries the meaning, so the dot's hue is never the only signal. A failing
  command opens its own row, whichever layer noticed the failure.
- Both new controls follow the chevron's quiet-until-needed rule: hidden at
  rest, revealed on row hover, on focus, and while the row is open. The status
  label is always visible — it is the outcome, not an affordance.
- The head is a flex row of three controls, so the hover fill belongs to the
  head rather than to the disclosure button inside it; a row that cannot expand
  takes no fill at all.
- The chevron is a pointer target beside the copy control and stays out of the
  reading order, because the head itself is already the keyboard disclosure. The
  visible status label doubles as the row's live region, so the outcome is
  announced once rather than twice.

---

## 10. PermissionCard

### 10.1 Purpose

Inline transcript card requesting user approval for a high-risk tool call. See
[03-permission-ux.md](03-permission-ux.md) for full policy.

### 10.2 Anatomy (inline card)

```text
+----------------------------------------------+
| ⚠ Permission Required                        |
| Tool: Write · Risk: high                     |
| Reason: Agent wants to modify a file         |
| ───────────────────────────                  |
| Args preview (redacted)                      |
| Workspace: /Users/dev/project                |
| ───────────────────────────                  |
| [Allow once] [Allow for session] [Deny]      |
+----------------------------------------------+
```

The redacted args preview uses the ToolCallRow block presentation (§9.3): a
command reads as shell, file content as code, everything else as label/value
fields. It is never a JSON dump.

### 10.3 Session scope

- The card renders after the originating session's latest activity group.
- Only the active session's pending request is mounted. Background requests
  stay in session-keyed renderer state without inserting content into the
  visible transcript or covering another destination.
- Different sessions may each hold one pending request. Resolution, cancellation,
  abort, tool completion, and session deletion clear only the matching
  request.
- A pending request remains visible when the user switches away and back; it
  has no countdown or expiry timestamp.

### 10.4 States

| State | Appearance | Actions |
|---|---|---|
| Pending | warning accent | Allow once / Allow session / Deny buttons active |
| Resolving | pending appearance retained | All three buttons disabled until the request settles |
| Allowed once | success border, "Allowed (once)" label | No actions |
| Allowed session | success border, "Allowed (session)" label | No actions |
| Denied | error border, "Denied" label | No actions |

### 10.5 Interactions

- Buttons: primary (Allow once), secondary (Allow session), danger (Deny)
- No countdown is shown; the card remains pending until an explicit decision or
  cancellation.
- The first action locks all buttons. Resolution errors use an error toast;
  successful or failed completion returns focus to the current composer.
- The originating session's composer cannot send during pending permission,
  while text remains editable (per [03-permission-ux.md](03-permission-ux.md) §7)
- Abort cancels pending permission

### 10.6 Accessibility

- `role="region"` with a localized accessible name; the static title supplies
  the polite live announcement without a per-second timer
- Buttons clearly labeled and reachable in normal transcript tab order; the
  card never traps or forcibly moves focus
- Countdown announced periodically (every 30s) or on request

### 10.7 MVP constraints

- Inline card only; no modal or backdrop fallback
- No "allow always" option (per [03-permission-ux.md](03-permission-ux.md))
- No risk-level customization

---

## 10A. ContractApprovalCard (Plan / Goal)

### 10A.1 Purpose

Inline approval surface for the exact Markdown bytes submitted by the same pi
Agent and preserved in a new immutable `.pi/<kind>/*.md` artifact. It is distinct
from `PermissionCard`: it approves a Plan or Goal → Agent transition and an explicit
execution permission mode, not an individual tool call.

### 10A.2 Content

The card renders the structured title and an opener for the exact
`.pi/<kind>/*.md` path; the opener prefers the bundled file view and falls back
to the host file tab when that view is not launchable (D452). Opening the
artifact reads the host-written file; renderer edits do not change the approved
bytes. The submitted question is the same Agent's concise approval overview in
the user's language: intended result, essential scope/verification and whether to
execute. It is generated with the contract, not extracted from Markdown or produced
by an extra model request. Short questions are shown directly rather than replaced
by the title. Long legacy descriptions are initially bounded to three lines, with
an accessible expand/collapse control and safe Markdown formatting. Full contract
bytes remain in the artifact and copy/download actions. Execution/schedule status
is shown when applicable; validity/deadline, hash and byte size stay out of the card.

The card implements a full-width column layout in the composer dock: title and
summary text span the complete width and wrap within the three-line preview across phrase and
character boundaries (`overflow-wrap: break-word`). A responsive footer separates
artifact details on the left from execution controls on the right, wrapping
actions to their own line on narrow widths without clipping or horizontal
compression.

Because the bundled file view can edit and save the file it opened (ADR 0241),
an artifact changed before Approve no longer matches the recorded hash: the host
fails that approval closed with `PLAN_ARTIFACT_HASH_MISMATCH` until the proposal
is rejected and resubmitted.

### 10A.3 Actions and states

| State | Actions | Contract |
|---|---|---|
| Pending | Approve, Reject, Request changes, Goal conversion, Schedule | request is live and proposal/session/turn/tool-call/version scoped; a nonempty revision draft gates execution actions |
| Resolving | all actions disabled | retain the proposal until host result |
| Approved | no actions | same Agent continues in Agent with selected permission mode |
| Queued / Running | no actions | approved execution is active and tied to the same approval row |
| Rejected | no actions | run stops and session remains in its contract mode |
| Expired / Interrupted | no actions | failed closed; a new contract must be submitted unless approval already committed, in which case session remains Agent |

Approve opens the explicit Ask / Accept edits / Auto choice with the last selected
mode remembered on this device. Reject carries no permission mode. The renderer keeps the latest proposal/execution snapshot per
session only for the current renderer lifetime from live Host events, while only
a pending snapshot has actions or gates execution. Renderer reload calls
`plans.pending` and restores a still-pending row with its original deadline while
the host remains alive, together with bounded proposal history. Rejected,
expired, approved/completed, and interrupted terminal cards are rehydrated as
read-only history. Startup recovery interrupts
pending/queued/running fields before serving RPC, restores no actionable stale
approval, and never replays execution. Pending unapproved work remains Plan and
already-approved interrupted execution remains Agent; its terminal snapshot
remains inspectable after restart.

### 10A.4 Accessibility

- The card is a session-scoped `region` with a localized plan title.
- Approval, reject, and abort controls have explicit labels and
  keyboard focus.
- The selected permission mode exposes radio semantics and its Plan/Goal Bash
  consequence is available in the accessible description.
- Resolution does not navigate to another session or take focus from a
  different session.

---

## 10B. GoalReportCard and Goal Report Work Panel tab

### 10B.1 Purpose

Expose the durable Host report for an approved Goal execution in the
conversation and the session-scoped Work Panel. Execution status and report
verdict are separate: a completed turn does not imply that every Goal criterion
was met.

### 10B.2 Content and states

The transcript card identifies the Goal and verdict and opens its report in the
Work Panel. The transcript presents a Goal completion card only when the execution
has reached `completed` and the report has settled
as `ready` (or publication `failed` with Retry available). A blocked hold instead
renders the GoalBlockedCard described below. Other interrupted execution,
including historical interrupted ready/failed reports, is excluded. In-flight drafts and pending
executions are strictly suppressed from transcript card rendering and automatic Work Panel opening.
Automatic opening waits for refreshed report metadata, matches its session/execution/report
identity to the event, and rechecks the active session and listener lifetime after the read.
A ready report presents the Goal snapshot, execution status,
structured or fallback integrity, supported criteria and checks, evidence,
changed files, limitations, and next steps. New automatic completion requires
structured `met`; a non-`met` result is displayed only after explicit acceptance.
`closure = user_accepted` shows User accepted closure (unverified), preserving
the report verdict without presenting it as Agent-verified. Optional segments
and blocks form a blocked/resumed timeline in the details fold, preserve the
first segment's start time, and define the active duration. Historical fallback
reports identify missing or incomplete evidence and do not present unknown
checks as passed or offer reopening.

The Work Panel distinguishes loading, pending persistence, ready, failed,
unavailable, and disconnected reads. Failures use localized generic text and
may include a validated Host error code; raw exception messages are not shown.
Retry is available for recoverable report failures and calls the Host report
retry operation only for completed executions, without rerunning the Goal or making another provider call.
Report reads and retry remain scoped to the owning session.
Historical report files and execution records are retained; they are not rewritten or deleted.

### Canvas report presentation

The ready Goal report is a scoped reading surface, a centered document up to
960px wide. Its first screen holds two blocks and one fold; everything else is
behind the fold.

The header shows the Goal title (`h1`, 16px) and the delivery context; a
fallback or `user_accepted` report adds its notice there. **Result** shows the
verdict, with a muted "self-reported by the model" note for structured reports,
an interrupted chip for interrupted executions, the report's `conclusion` when it
carries one, the first three metrics, and one muted line that puts Host-backed
facts first: checks passed of the checks that ran (checks not run or blocked are
counted separately), checks the Host verified or did not observe, conflicts with
the Host, criteria met (marked self-reported), active time, blocks and, only when
there are no next steps, a pointer to the known limitations. Metric values stay
on one line on the first screen and keep their full text in the fold; the label
sits above the value on a narrow panel and beside it from a 600px panel.
**Next steps** shows the first three `nextSteps` (two lines each, a click shows
the whole step), reveals the rest on demand, and points at the known limitations
that remain in the full report; it is omitted when the model suggested nothing.

Duration is active time: the sum of the execution segments, where an open last
segment ends at completion. The wall-clock span also contains every wait for the
user, so it appears only as the total in the execution record, next to the wait.
Without segments the span is the duration, and without a `turn` timing source no
duration is shown.

**Full report** is one native disclosure, closed by default, with a nested fold
per topic in this order: outcome overview, changes and verification (file and
check tables that scroll inside their frame), acceptance criteria, all metrics
(including the first three), known limitations and next steps (complete lists),
details (execution record, key steps, evidence, report state and contract path)
and the screenshot gallery (full, uncropped images). A topic with no content has
no fold. The folds keep their content in the document, so find-in-page reaches it.

An unresolved evidence reference of kind `file` is shown neutrally as a file
reference the Host does not check, because the Host resolves references against
session history and never resolves file paths; every other unresolved reference
keeps its warning, and a missing resolution stays unknown. The light theme uses
darker status inks than the app status colors so small report text keeps at least
4.5:1 contrast on tinted surfaces; dark report colors follow the reference.

Rendering consumes durable Host report schema v1/v2, without executing
supplied JSX. Existing v1 report files are read without rewriting them. Model claims and Host observations remain
separate; metric success styling requires linked passing Host observations.
Missing evidence resolution is unknown, and contradictions, fallback integrity,
interrupted status, unavailable images, and retry remain explicit.

### 10B.3 Accessibility

- The transcript card is a labeled region; its open action has a localized
  accessible name.
- The report tab exposes headings and evidence in reading order.
- The first screen uses labeled Result and Next steps regions; the full report uses
  native disclosure elements, and each next-step row is a button that exposes
  `aria-expanded`.
- Retry uses the shared Button primitive, is disabled while the request is in
  flight, and keeps readable foreground contrast in both themes.

### GoalBlockedCard and Composer resume intent

An execution with `hold.state = blocked` uses the existing card, Button and
semantic warning styles. It shows the Goal title, Goal blocked — needs attention,
localized reasons (including unsettled member/task identities), the actual Goal
checklist snapshot, and available Agent `limitations`/`nextSteps`. Missing
progress is unavailable, not invented or auto-completed. The card provides
Continue execution, Accept current result and finish, and Abandon Goal. Actions
are scoped by session/execution and expected hold version; duplicate clicks are
disabled while pending, errors remain visible, and late responses cannot act on
a different selected session. Acceptance preserves non-`met` verdicts; abandon
creates no completion report.

While blocked, the Composer is editable and defaults to Send continues Goal X.
A removable chip exposes that intent; dismissing it sends an ordinary message
without closing the Goal. Continue uses the current Composer provider/model
selection and may include visible text guidance and ordinary file references;
it does not require a new `SubmitGoal` or approval. Image references and plugin
attachments are not supported by this text/file-reference continuation path.
An attempted send preserves the complete draft/attachments and shows a localized
hint to dismiss the resume chip and send an ordinary message. It does not silently
drop attachments, send partial guidance or automatically switch the user's intent. Session changes clear stale intent and version state.
Approving a replacement Goal warns that it supersedes the blocked Goal; the old
contract remains in read-only history. No automatic model calls run while held,
and paused Team members cannot be dispatched until explicit continuation.

The blocked card/chip use localized accessible names, ordinary keyboard Button
activation and shared focus behavior. Long reasons and task labels wrap within
the existing responsive card; the current transcript, Composer and report visual
style stays unchanged. Remote v1 holds display the same facts read-only and do
not expose local continuation/acceptance/abandon actions.

## 10B.4 GoalProgressBar and Active Goal Capsule

### Purpose

Provide real-time granular task progress feedback above the Composer during active
Goal execution, alongside a collapsible active goal bar that shows goal summary and
item checklist.

### Visual and Interaction Specification

- **Goal Capsule:** Rendered centrally stacked directly above the Composer input shell.
  Height 30–32px with 10px border radius, containing an SVG circular ring progress indicator
  and count label (e.g. `3/5`) styled in `--ds-success-ink` / `--color-goal`.
- **Collapsible Goal Bar:** Presents active execution status, single-line truncated goal title,
  and expand/collapse toggle. When expanded, reveals the full goal description and live item checklist
  with a maximum 144px internal scroll area. Folding preference is remembered per session.
- **Terminal Removal:** An interrupted execution dismisses the active goal bar immediately,
  without waiting for a report that will not be generated. A completed execution dismisses
  the bar after its report is `ready`.
- **Status Fallback:** If progress items are uninitialized or in an error state, display descriptive
  state text (e.g. `Initializing…` or `Execution failed`) without rendering misleading `0/0` or `0%` counters.
- **Narrow Width:** Designed with fluid responsive layout adapting down to 450px without horizontal scrolling.

## 10B.5 TeamDispatchCard (Chat Transcript Integration)

### Purpose

Present persistent, always-visible task dispatch cards in the chat transcript whenever
the Lead assigns tasks to specialized teammates via `task_create` and `task_update`.

### Visual and Interaction Specification

- **Timeline placement:** When a Team turn contains a dispatch-card anchor, its card renders at
  that anchor in the turn's chronological timeline, replacing the raw anchor tool row. A Team turn
  without an anchor keeps the existing rendering path. Ordinary non-Team turns keep their current
  Detailed and Compact layouts. Compact mode continues to hide thinking content.
- **Live Projection:** The existing Team snapshot is authoritative for the task subject,
  visual state and owner identity. `buildTeamTaskRows` supplies the same owner projection
  as Overview; identity text is the localized role followed by the display name
  (for example, `Researcher Alex`). The avatar is the generated identicon seeded by the
  member's routing handle, so the same member draws the same block on every surface.
  When no live row is available, the tool-derived card supplies subject, owner handle
  and status; unknown or missing status falls back to pending.
- **States:** Pending, in progress, completed, failed and cancelled use
  `team.taskStatus.<state>`. Pending tasks with unresolved dependencies show
  `team.waitingForDependencies` (blocked). Status is plain text: muted by default,
  secondary while in progress, success for completed and error for failed.
- **Card Geometry:** A tile background, default border and tokenized 8px radius enclose
  one full-width control. Padding is 10px top, 12px inline and 8px bottom, with a 4px
  row gap; height is approximately 62px (acceptance window 58–66px). The first row
  has a 16px avatar, 13px secondary identity and right-aligned status. The second
  has a decorative CSS L-connector and 14px semibold title beginning about 35px
  from the inner left. Card groups retain a 12px gap. Motion is disabled under
  reduced-motion preferences; focus rings remain available.
- **Deduplication & Anchoring:** Cards are indexed across transcript messages by `{teamSessionId, taskId}`
  anchored to the first indexed task message ID (`task_create`, or an initial `task_update`
  when no create is loaded); subsequent `task_update` events update the
  card state in place without duplicating cards.
- **Single Navigation Target:** Each card has exactly one focusable control, with an
  accessible name containing the subject and current status. Clicking anywhere on it
  invokes `teamWorkPanelTab(teamSessionId, { kind: "task", taskId })` from the active
  chat session, opening task details without selecting another main session.
  Teammate identity/avatar has no separate member navigation control.

### Expert joining feedback

The live Assistant turn shows a joining row while any `spawn_teammate` tool is
running. When a dispatch-card anchor exists, the row follows the final live timeline segment;
before the first card exists, it keeps the existing joining-only placement. It disappears when
every spawn tool finishes or the turn stops being active.
Historical turns never show stale joining feedback. The row has `role="status"`,
a decorative 16px flag and localized `team.expertJoining` text (for example,
`New expert joining…` or `新专家加入中…`), with a 24px minimum height, 6px icon/text
gap and muted 13px text. Only the label pulses; reduced-motion preferences
remove the animation. The indicator changes no Team runtime or persisted state.

### Team turn timeline

The chronological timeline is enabled per turn only when the dispatch index contains at least one
card anchor in an activity item or message part. The dispatch index remains authoritative; tool
names and results do not independently create cards. Without an anchor, the existing `AssistantTurn`
rendering path is unchanged.

Within an anchored Team turn, sections and parts retain their source order. A card replaces its raw
anchor tool row at the dispatch position. Other tool rows remain available in their activity-group
disclosure and preserve their relative order. Consecutive dispatches in one tool run share a card
segment; thinking or hosted-search activity ends that run. Each task appears at most once per turn,
including when later updates reference the same task. The section's plan approval remains at its
existing position.

Joining feedback follows the live tail after cards when the turn has an anchor. It remains at its
existing joining-only position before any card exists. Runtime activity is shown only on the true
live tail; a completed turn has no live indicator. Team turns with an anchor do not use a whole-turn
`TurnProcess` disclosure. Ordinary non-Team turns retain their current Detailed and Compact
behavior, and Compact continues to suppress thinking content. This projection adds no setting,
message field, persisted state, IPC, or localized copy.

## 10C. Expert Team Work Panel

### 10C.1 Purpose

Show one Team Lead session's Expert Team surface: the workbench that reports what the team
is doing and what may need the user, and the confirm-the-team view while a proposed team
waits for confirmation. The Composer profile selector remains the entry point for choosing
Expert Team; the panel does not change the surrounding chat layout.

### 10C.2 Content and interactions

The tab projects one Host snapshot in a fixed order: a header, the attention strip, the
task progress bar, the member list and the task list. Task rows, task numbers, member order
and every count derive from the same non-deleted tasks and roster, so the surfaces cannot
disagree within a render. The roster and task snapshots describe one Team revision, and a
refresh result from a prior Team or an older request cannot replace a newer snapshot.

For local Desktop sessions, one revisioned Host snapshot also carries the
queued Team-mail count and the current launch review/execution decision so a
shared read does not remove the existing approval panel. Failed refreshes keep
the last good snapshot visibly stale with Retry. Remote and native sessions
retain their source-specific projections and do not call local Team IPC.

The header carries the Team icon, the localized `专家团` title, one status line, `全景` and
the overflow menu. The status line is the only element that gives way: it reads
`等待你确认阵容` while a review waits, `已暂停`, `已完成`, or `运行中` with `负责人等 N 位成员` while
members run, prefixed by a dot in the matching tone, and it truncates at narrow widths and
larger text scales before either action can move. `全景` opens the panorama tab. The overflow
menu holds exactly one item, `刷新`, which refetches the snapshot.

While a launch review is pending, the tab shows the confirm-the-team view instead of the
workbench: the same header with `等待你确认阵容`, one accent strip that names the proposed team
and states that members are created and dispatch starts only after confirmation, the lead's
reason as a quote with its caption, one row per proposed expert, and a sticky footer with
`取消提议` and `确认并启动 N 位专家`. An expert row keeps its avatar, the localized role and name
with a `新成员` or `复用成员` tag, and the duty line, and ends with one route chip that reads the
model and thinking level together and opens a popover holding the provider, model and
thinking selects plus a read-only context line; the row carries no selects or context
badge of its own. The model half of the chip truncates first. Route errors render inside the popover;
a revision conflict and a coordination failure render under the strip with their existing
strings.

Member display identity is presentation metadata `{ role, displayName }` over
the immutable Host routing handle and durable Session ID. A Lead's
`declare_team_strategy` proposal may carry optional presentation into its
pending launch review. The review remains editable and creates no member until
trusted confirmation; only confirmation stores the bounded presentation in
Host KV. Legacy handles receive a stable renderer projection without renaming
the Host record. Local pixel portraits are deterministic and decorative.

Launch review rows use the localized role plus proposed displayName when
presentation is present; reviews without presentation keep their original routing
handle as the fallback. The same Lead is instructed to supply a one- or two-sentence
reason, a one-sentence core responsibility per member and short readable display
names in the user's language. Detailed file/interface assignments belong in tasks
and messages. This adds no translation request, persisted rewrite or authorization
change; legacy English descriptions remain available as their original text.

Launch review provider choices include only enabled, authenticated (or no-auth)
providers with configured models, matching the runnable-model picker. Missing
stored routes remain visible for repair and are not silently replaced. Thinking
choices use the selected model's existing Composer capability resolver and
include the localized omit option. Switching provider/model retains a compatible
thinking choice; otherwise it selects the first offered canonical level and
saves that visible selection with the new route. A member edit submits only that
member, so another stale route does not prevent repair. Host confirmation still
validates every proposed expert.

The attention strip names what may need the user, in a fixed order: the paused team, or a
hard limit that is still finishing its current batch while the team is not paused yet; a
stale snapshot or failed refresh; each failed task by task number; each failed member in
roster order; each overlapping write scope whose pair still holds an unfinished task; then
the wrap-up limit. It shows three items and offers `还有 N 条` to reveal the rest, then `收起`;
expansion is component state and starts collapsed. The strip takes the tone of its first
item — the error tone when that item names a failure, the warning tone otherwise — and has
no dismiss control. Each item carries at most one action: a primary `恢复团队` on the paused
item, whose sub line adds the reached hours and, while resuming is still blocked, the hint
to extend or turn off the limit; `重试` on the stale item; one text `查看` that opens the failed
task's tab, the failed member's tab or the first task of the overlapping pair; and no action
on the stopping and wrap-up lines, which ellipsize to one line and keep their full text in a
tooltip. Resume stays available while the limit blocks resuming, and a successful resume
releases held Team messages and returns the rows to their running order.

Below the strip, one segment bar sizes its segments by count in a fixed order — completed,
in progress, paused, failed and waiting, where waiting folds blocked and pending tasks
together — and a legend repeats that order with one item per non-zero count (`N 完成`,
`N 进行中`, `N 已暂停`, `N 失败`, `N 等待`). Cancelled tasks stay outside the bar and the legend but inside every total;
with no tasks, the bar and the legend are hidden. One muted line under the legend reports the
run clock and both limits, or states that the wall-clock limits are off, and is absent when
the snapshot carries no limits.

The `成员` heading counts the lead and every member, and the list opens with the lead row —
a tile in place of the avatar, the localized `负责人`, a detail line and a phase word — and
continues with every member in visible-phase order: running members first, drawn as paused
while the team is paused, then failed, idle, provisioning and completed, with roster order
breaking ties. A member row shows the generated identicon (5×5 mirrored, seeded by the routing
handle — the canvas drawing is the final style) with its phase dot, the localized role and
display name, one detail line derived from the task that member is focused on, and the phase
word with an elapsed clock while it runs.
That detail line names the focused task as `#n subject`, the tasks a blocked focus waits for, a
finished focus waiting for the next task, `等待派发` when nothing is assigned, or the member's
description while provisioning. Hovering or focusing a row replaces the phase word with the
open-in-main button, which selects the member's own session in the main window; activating
the row opens the member tab. A row never carries a model, a provider or a context kind, and
a member's phase never follows its task.

A hairline separates the member list from the tasks heading, which counts every non-deleted
task. Rows sit in five groups in a fixed order: `需要关注` for failed tasks, `进行中` (labelled
`已暂停` while the team is paused), `等待` with blocked tasks before pending ones, `已完成` and
`已取消`, and numbers ascend inside each group. The first three groups are always open and carry
no chevron; `已完成` opens only when the three before it are empty, and `已取消` always starts
closed, so those two are the only toggles. A search field appears once more than eight active
tasks remain: it matches a case-insensitive substring of the subject or `#n` across every
group, hides groups without a match, reveals matches inside closed groups while it holds a
query, and restores the previous open state when the query clears. A row reads `#n subject`,
appends `等 #n` for a task whose prerequisites are unresolved, and ends with the owner's avatar
and name, or `未分配`; its 16px status glyph is decorative, because the group and the row's
own text already carry the state. Activating a row opens the task tab.

The tab carries no roster cards, no `进展` section, no board sub-view and no in-panel member or
task detail views: members, tasks and their details each own a tab, and the aggregate tab is
the workbench. Loading, empty, refresh and error states stay visible and localized, and the
panel never claims a message was delivered from mailbox enqueue state alone.

Sidebar members fold beneath their Lead. A generated `Teammate: <handle>`
label is presented as the member's role and display name instead of spending
row width on a repeated routing handle. Custom session titles remain the
primary label and retain the Team identity context; no stored title changes.

### Overview chrome and task progress

All session Overview disclosures and the activity entry use 48px headers with a
16px left inset. Native disclosure markers are replaced by one decorative 16px
right-hand chevron, rotating left when closed; reduced-motion preferences remove
the transition. In a normal (non-Expert-Team) session the headers and the activity
entry use secondary, regular-weight 14px text and dashed `--ds-border-default`
separators, which is the reference layout. The session checklist header is secondary
and regular in both modes. The subagent summary's panorama link uses flat 13px text
and a 16px arrow, and sits between its label and chevron.
The metadata header remains above the scroll area without shrinking. Its icon
and title share a compact row; project and model occupy full-width metadata
rows, followed by mode and message count side by side. Long values truncate
within their columns. References are underline tabs: the selected tab reads in primary with a 2px
accent rule beneath it and the others stay secondary, retaining the pressed-state
semantics and labels.
Artifact text flexes within its row so long paths cannot displace trailing
status badges. Disclosure headers expose an inset keyboard focus outline.

The metadata title uses 16px semibold text, wraps to at most two lines and
exposes the full title as a tooltip. The activity entry is a header-tier row
with no tinted background; it follows the header tone and turns primary on hover. Item rows
(changed-file, attachment, subagent, reference and checklist rows) put a 16px
leading icon on the 16px inset and start the label 12px later, at 44px. Labels are 14px. Changed-file, attachment and plan-artifact rows stay on one
line: the file name, then the folder or plan title in muted 12px text, truncated
with an ellipsis. Changed-file rows lead with a language glyph for markup, style
and script files (`<>`, `#`, `JS`, `TS`; markup takes the warning tone), plan
artifacts lead with a list glyph, and other files keep the generic file icon. A
changed-file row shows `+N` and `−N` in the Review tab's diff-count classes only
when every recorded edit to that path carries exact line counts; a partial total is
never shown, and a zero side is omitted, so an addition-only file shows `+N` alone.
The changed-files heading links to the Review tab with `View all
changes` when that tab has entries. File and subagent rows tint on hover, and the
tint extends 6px past the inset without moving the icon. Group headings are 12px
regular secondary text; empty copy and resource notes are 12px muted. Subagent badges show the same localized outcome label as the
Activity rail. Running uses the accent tone, completed the success tone,
stopped, aborted and timed-out use the neutral tone, and failed and denied use
the error tone; the panorama node uses the same tone. Project and model values
expose their full text as a tooltip when they truncate.

### Shared panorama presentation

Team and ordinary subagent panoramas share compact 276×86px nodes, a two-column
layout, 42px horizontal gaps, 64px root-to-first-row gap and 96px row gaps. The
root starts at y=40, centered over the content width; a partial final row is
centered and the bottom margin is 40px. Root-to-child cubic edges leave the root
bottom center and reach each child top center, with a 46px control-point bend.
Fit/reset/zoom/pan math and 50%–150% zoom limits retain their existing behavior.
The existing dotted canvas remains; with more than two children, edges to later
rows may pass behind earlier opaque nodes.

Nodes use secondary surfaces, subtle borders, 8px radius and no shadow. Their
upper row has a decorative 32px portrait, secondary 12.5px identity and a primary
semibold 14px task title, both single-line with ellipsis. The 32px lower status
row spans the full node width; the upper row and its copy stay within the card
even for long Chinese, English or unbroken legacy titles. Full identity and task
text remain available through their existing hover titles. New Team task subjects
are instructed to use the user's request language and concise action titles
(roughly 8–16 Chinese characters or 3–8 words in other languages), without
workflow prefixes; detailed requirements belong in the description or assignment
message. This is generation guidance, not a new persisted-length restriction or
automatic translation of existing tasks. Chinese task labels use `任务：` /
`任務：`, with `临时任务` / `臨時任務` for their group.
The status row has a static decorative 12px glyph and localized text. Running uses a muted
loader with success-colored text; completed uses success, failed error, paused
warning and idle/todo/blocked muted. A supplied status label overrides the
standard phase label. The Team root label is `Lead` in every locale except zh-CN, which reads
`负责人`; the root task reads `协调专家任务` / `協調專家任務` and a running root reads `进行中` / `進行中`.

The toolbar sits 20px from the top/right and uses accessible icon-only tooltip
buttons: optional Back plus divider, Zoom out, numeric percentage, Zoom in,
divider, Fit and Reset. Back remains available in subagent panorama navigation;
its surrounding Work Panel tab chrome is unchanged. Zoom-boundary disabling,
keyboard focus, pointer capture, stale-data Retry and viewport preservation
across Team snapshots continue unchanged. Node buttons contain phrasing markup.

### Independent Team tabs

The Team aggregate (the workbench), panorama, task and member surfaces coexist in the
selected chat session's Work Panel. All IDs are built by `teamWorkPanelTabId`; routing
reads `teamTarget.kind` and never parses IDs. `resource` remains the Team session
ID, and each explicit target navigation increments `teamNavigationSeq`.

| Target | Tab ID | Label | Icon |
| --- | --- | --- | --- |
| none / aggregate / board | `team:<teamSessionId>` | `panel.tabs.team` | users |
| panorama | `team:<teamSessionId>:panorama` | `team.teamPanoramaTitle` | users |
| task | `team:<teamSessionId>:task:<taskId>` | localized `Ad-hoc: <subject>` | message-circle |
| member | `team:<teamSessionId>:member:<memberSessionId>` | display name | message-circle |

The tab hover title equals its display label for every Team surface; it does
not expose the Team session ID. Task/member labels are captured at open time,
with the existing generic Team label when unavailable. The Activity tab uses the
activity icon, the sub-agent panorama tab the map icon, and the Team panorama keeps
its team icon; all other tab chrome and ordinary subagent behavior stay unchanged.
Tabs remain in memory and require no persisted-data migration.

A dispatch card, an activity-rail task row or a panorama child opens its own task/member
tab without replacing the aggregate tab, and `查看全部` in the rail opens the team tab
scrolled to its tasks section. Reopening a target activates its existing tab. The
aggregate tab is the workbench: a member or task row inside it opens that row's own tab,
and a stored `board` target from an older build opens the workbench as well. The panorama
is mounted separately and has no in-canvas Back control; return by selecting its retained
tab. Its viewport scope stays `team:desktop:<teamSessionId>` and its saved viewport survives
tab and session switches and snapshot refresh.

A member focus task requires matching owner session ID when set; only tasks
without an owner session ID may match the immutable member name. Deleted tasks
are excluded. In creation order (`createdAt`, then `taskId`), select the first
in-progress task, then the first pending task, then the most recently updated
remaining task. A child opens that task with its subject label, or opens the
member tab with its display name when there is no focus task. The Lead root
remains noninteractive. Dissolved/scope-mismatch snapshot errors share their
existing localized mapping across Team surfaces; other error text stays visible.

### Task and member tab transcripts

Independent task/member tabs use a two-row header (about 60 CSS px), a 16 px
pixel avatar and identity, static phase/task glyph and label, connector, and
ellipsized focus-task title. The task identity opens the owner's member tab;
the member focus title opens that task's tab. Open-in-main selects the real
member session. The task info action reveals description, dependencies, write
scopes and overlap warnings. An unassigned task opens its brief by default,
disables member navigation and shows the no-transcript state. Deleted/missing
tasks retain the tab's captured label and show the no-current-task state.
Owner resolution gives an explicit session ID priority and uses immutable name
only when that ID is absent, including the brief's owner navigation.

The read-only transcript has no composer or rollback control. User prompts,
role-tool rows, thinking disclosures, answers and inline errors reuse the main
transcript presentation. It follows new content while pinned and preserves
reading position during manual scrolling/disclosure expansion. Snapshot changes,
relevant member events, focus and Host restart trigger coalesced bounded reads
(latest 200 messages, 64 KiB characters per displayed field). A bounded event
overlay prevents event-before-persistence rollback until visible fields match;
replacement and empty-terminal removals cannot resurrect from stale reads.
Host restart removes unfinished ephemeral overlays and retains completed outbox
rows. Failed snapshot reads retain the last good header and transcript and show
a localized error with Retry in each tab; unknown members do not claim an idle
phase. Previous messages remain visible with a read error; earlier-message
truncation has a localized notice, while clipped content carries its display
marker. Unmount removes subscriptions and ignores stale generation results.

### 10C.3 Accessibility

- Member rows, task rows and the two collapsible group headings are real buttons, so they
  are reachable and activated from the keyboard; the two headings expose their expanded
  state.
- The open-in-main control is not pointer-only: it is a labeled button that appears while
  the pointer or the keyboard focus is inside the row, and its accessible name includes the
  member's identity.
- Every row, group toggle, strip action, header action and route chip shows the app's
  existing focus ring.
- The attention strip gives each item one button at most, keeps the paused item's resume as
  the workbench's only primary button, and exposes the expanded state of `还有 N 条` / `收起`.
- Every task and member state is drawn by the same 16px status glyph, whose accessible name
  is the localized status word, `已暂停` while the team is paused; it is hidden from readers
  where the adjacent text already says the same thing.
- The task search is a labeled search input; the members and tasks headings read as text with
  their counts.
- Warnings are words as well as color: `失败`, the failing member, the overlap reference and
  the stale and limit lines are text.
- Truncation order keeps the header's icon, title and both actions intact by shortening the
  status line first; member names and detail lines truncate inside their column before the
  phase word; a task subject truncates before its owner; and a one-line strip item keeps its
  full text in a tooltip.

## 11. Composer

### 11.1 Purpose

Input area at the bottom of MainChat for composing and sending prompts. Supports
multi-line input, mode/permission context, abort, and a combined model ×
reasoning-level control.

For the connected Pi Desktop Plus For Magpie plugin on its local agent gateway route, the chip and open picker show the agent's configured effort in both drafts and saved sessions. The picker identifies Magpie as the source and shows the level read-only. Refocusing the window refreshes the value immediately. Clearing the gateway override restores the session or draft choice and slider. Display updates never configure a session.

### 11.2 Anatomy

```text
+----------------------------------------------------------+
| workspace strip: [project] [location] [branch]   [ring Used 24% · 148K tok] |
| queued prompts, attachments and approval controls (when present) |
| input (two empty lines, grows through seven visible lines)        |
| placeholder: welcome → command/file hint → keyboard hint          |
| [+] [Agent/Expert Team ▾] [Plan/Goal] [plugin] [model · reasoning ▾] [enhance] [Live] [↑/⏹] |
+----------------------------------------------------------+
```

### 11.3 Layout

- Height: two input lines before draft growth, through seven visible lines,
  then the editor scrolls internally
- Workspace context: the strip joining the top of the card carries the project,
  location and branch menus while idle and folds to the branch during a run, in
  both home and thread-docked modes. It replaces the passive rail that D095
  removed (these menus are interactive) and closes on the context-usage entry at
  its right end (D652).
- Background: one solid semantic composer surface; no internal gradient,
  background image, or decorative wash
- Elevation: `radius-lg` (16px), a restrained soft shadow and a neutral 1px
  `--ds-border-subtle` outline in both themes. This approved Composer treatment
  supersedes D297's stroke-free shell for this surface only; the docked
  transcript fade stays outside the shell
- The solid/near-opaque surface uses no `backdrop-filter`; focus-within adds a
  1px lift and token shadow without forcing transcript repaint through a blur
  layer.
- Border: border-default top
- Padding: px-4 py-3 inner textarea
- Font: text-sm for Agent, Plan, and Goal; mode changes semantics and tool
  controls, not the typography
- Plan/Goal uses the existing compact contract indicator; hide the Goal contract
  picker while Goal execution is active and keep it available during Goal
  planning. The Agent operating mode omits that extra indicator. The execution-profile chip carries the
  Agent/Expert Team choice separately. Its labels remain single-line and
  ellipsize within their established responsive budgets. Cycling the profile
  cross-fades its icon and label in place. While the live turn is
  `planning`, the chip pulses on its icon (purple) instead of leaving a
  second status row parked above the composer; a staged mode choice still
  updates the chip immediately and does not start that pulse until the
  in-flight turn actually projects `planning`.
- While Plan is the committed mode, the Plan chip carries a close control
  (`chat.exitPlanMode`) that returns to Agent through the same switch as the +
  menu's Plan toggle. The two read as one pill with a single quiet tint behind
  them (D652); each part stays its own button and a hover fills only its half.
  The control is disabled while a plan is being drafted or
  awaits approval (the host refuses a mode change then with
  `PLAN_CONFIGURATION_BLOCKED`) and while controls are blocked; the + menu's
  Plan switch has no planning or approval guard. Exiting does not delete plan
  history.
- The adjacent execution-profile chip compactly fits its localized Agent and
  Expert Team labels (up to 130px, or 104px below a 480px composer) to
  maintain a dense toolbar with 4-8px internal gaps. Its icon is a single
  person for Agent and the group icon for Expert Team, so it stays distinct
  from the Bot model chip.
- Permission and operating-mode controls retain their existing Add-menu and
  approval-card entry points. Repositioning the toolbar does not change
  permission defaults, mode gates or the separate execution-policy approval.
- The left toolbar owns Add, execution profile and Plan/Goal controls; left-side
  plugin slots remain there in their existing order. Right-side plugin slots
  retain their side and order, followed by the combined model × reasoning-level
  chip, prompt enhancement, Live voice and the single Stop/Send slot. The model
  chip remains one button and its anchored menu remains tied to that button.
  Send and Stop use the same neutral 32px circle (D652), set 8px after the
  quiet controls before them, which sit 2px apart; the message editor's text Send
  button keeps its own pill. Context
  usage sits at the right end of the workspace strip beside its meter (D652).
  Its visible label names
  the leading figure's direction: `chat.usageContextRemainingLabel` (Remaining)
  or `chat.usageContextUsedLabel` (Used), following the context usage display
  setting. The unavailable placeholder keeps `chat.usageContextLabel` (Context)
  and reports a missing reading rather than an inactive action, so its label
  and its dash keep full-alpha `--ds-text-muted` ink (light 6.58:1, dark
  5.56:1) instead of the shared half-opacity disabled dimming, which left them
  at 2.22-2.34:1. A live meter stays one ink step louder (secondary label,
  primary value). The chip shows Bot, the
  current model name, and the
  current canonical reasoning level value separated by `·`; `off` shows the
  localized Off label. The canonical value is rendered as-is (`low`, `high`, `xhigh`,
  or `max`) and is not localized. The
  prompt-enhancement action shows Sparkles while idle, uses the shared
  `.tool-spinner` and localized `Enhancing…` label while running, and remains
  a one-shot draft rewrite action. Inline file-reference chips, including
  pasted image chips, do not disable this action and remain in the draft.
- MainPane and the chat surface keep a 450px hard minimum. The composer toolbar
  remains a single, non-wrapping row as its container narrows: the mode and
  permission labels stay on one line and ellipsize within their chips, while
  the combined model × reasoning trigger progressively gives up detail. At
  560px it hides the reasoning level label, at 480px it tightens the model label
  cap, and at the 450px floor it becomes a 32px icon-only trigger. The trigger's
  menu and accessible name retain the complete model/reasoning selection. The
  usage entry drops its session total at 560px and its direction label at the
  floor, keeping the ring and percentage, and the enhancement
  loading state becomes icon-only, preserving the action hit targets without
  clipping or overlapping toolbar content. Home and thread-docked composers
  use the same responsive rules. With plugin composer controls mounted below
  720px, the model trigger uses that same 32px icon-only variant early, retaining
  its complete accessible name and menu while reserving room for plugin actions.
- The combined chip opens the complete model list directly above itself, without search,
  under provider group headings, with the current model's reasoning slider and
  a Model configurations action. There is no Default/Custom tab or
  intermediate root menu. Each row is one 32px line: the model name (the
  configured alias when set, the complete wire ID otherwise; a long name
  wraps rather than hiding the part that tells two models apart), the real
  context window as a right-aligned figure, capability icons, and a fixed slot
  that holds the check on the current row. The actual provider is the group
  heading, so a row never repeats it, and the row's title is the wire ID. No
  synthetic preset routing, pricing or unsupported capabilities are inferred.
  The list is at most 240px tall; while it continues below the fold its last
  rows fade out. The reasoning slider sits under a title row that names the
  control and shows the current level (D652). The popup
  is `min(348px, 100vw - 24px)` and uses existing anchored-menu focus, Escape,
  viewport-clamping and keyboard selection behavior. Model configurations
  opens the existing Settings model page in the chat Composer; it creates no
  second preference store or model configuration path. The shared picker makes
  this navigation caller opt-in, so the scheduled-task editor retains its
  unsaved draft and does not expose a cross-page management action. Its picker
  placement and behavior remain unchanged.
- Compact delegation activity renders the existing `SubagentTopology` task
  card directly at the first delegation's position. Ordinary tools before and
  after the card retain chronological order and collapsed category summaries.
  Clicking a task or the activity-rail agent opens `SubagentTranscriptTab`:
  task, thinking, tools and replies reuse the existing read-only rendering.
  The card's panorama entry remains available. Detailed mode is unchanged.
- Execution-profile options are two-line rows (name over description, 44px)
  with a 2px gap and a check on the current profile. Agent and Expert Team
  still change only the existing `standard`/`team` profile, retaining their
  descriptions and switching gates. The Team parallel-call warning line was
  removed because the Team description already says what the profile does
  (D652). The menu does not offer a synthetic agent or team roster. Ordinary
  delegate definitions remain managed in the existing subagent settings page.
- The Add menu, the execution-profile menu and the model menu share one skin
  (D652): the standard opaque elevated surface with a default hairline,
  `--radius-lg` and the dialog shadow; 32px rows (44px with a description
  line) with `--radius-sm` hover tiles; muted lead icons that turn primary on
  hover; one quiet group-title voice; and the current row marked by a check
  and a medium-weight name rather than a fill. A list that continues below
  its fold (the Add menu's rows and the model list) fades its last 22px into
  the menu surface while it can still scroll down; a list that fits, or one
  scrolled to its end, has no fade, and keyboard scrolling leaves the target
  row clear of it. The Add menu lists actions
  only: Add files; workspace files and folders, shown only while a search
  matches them (the `@` autocomplete is the browsing entry), each with its
  folder after the name; plugin commands, commands and skills with their
  description after the name on the same line; and the Plan and Goal
  switches. The execution profile is not offered there; it has its own chip
  and menu. The permission menu and the slash and `@` autocomplete keep their
  own rows.
- Width: Home and thread-docked composers share one `24px` horizontal gutter
  and a `768px` maximum content envelope. The left-edge conversation minimap
  is absolutely positioned outside that envelope, so its appearance or
  disappearance never changes the composer shell width.
- Visual parity: Home and thread-docked composers use the same
  `.composer-shell`, `.composer-input-wrap`, `.composer-input`, and
  `.composer-toolbar` spacing, minimum heights, theme surfaces, and controls.
  Only the parent placement and the localized placeholder copy differ between
  the empty home and a recorded conversation. In a recorded conversation,
  `.composer-dock-docked` paints no backing of its own: `.thread-scroll` masks
  its own content out across the trailing reserve the transcript holds below
  the Composer's measured height, so rows fade at the Composer boundary instead
  of remaining visible beneath the floating shell or through its rounded outer
  corners, and the conversation pane's own surface stays visible behind the
  dock (issue #728, D624).
- Empty draft height: the Composer dock uses `min-height: 2lh` and grows through
  seven visible lines before scrolling internally, with 16px input inset and an
  unseparated bottom toolbar. The Scheduled editor keeps its existing height.
- Scroll stability: The thread scrollport reserves one stable trailing gutter,
  so the transcript does not shift when overflow appears while the minimap
  does not create a matching blank strip on the left.
- Bottom-anchored: fixed at bottom of MainChat area
- Placeholder guidance: home uses `chat.placeholderHome`,
  `chat.placeholderHomeHint`, and `chat.placeholderShortcut`; a session
  composer uses `chat.placeholder`, `chat.placeholderHint`, and the same
  shortcut hint. The selected copy stays stable while the page/session context
  is unchanged. Switching home/session views or active conversations advances
  to the next hint; there is no timer tied to focus, draft, or IME state. The
  running empty Composer (no text or file draft) instead shows the localized
  follow-up/steer hint. Its send shortcut reflects the Enter-to-send preference
  and platform (`Enter` or `⌘/Ctrl+Enter`); the steer shortcut is `⌥/Alt+Enter`.
  Adding a draft restores the contextual guidance. The
  visible copy is a keyed opacity fade while the native `placeholder` value
  remains in the textarea for assistive technology.
- Queue rows: while a session is running, each accepted prompt is held in a
  Host-owned FIFO list above the shell; a row the Host has not yet admitted
  exists only in the renderer. Rows show the visible prompt (or file-reference
  names). Two or more rows fold behind a summary that carries the head's Abort
  offer; a single row is always listed. Expanded waiting rows show Send now on
  hover or focus, and every row keeps Edit, Move up, Move down, and Remove in its
  ⋯ menu. The queue increases the dock height measured by `--composer-dock-height`.

### 11.3a Overview session checklist

- A non-empty session checklist appears as the first section in the Work Panel
  Overview scroll area. The Composer has no session checklist trigger.
- The header names the Session checklist and its completed/total count. A shared
  Button disclosure starts expanded and exposes `aria-expanded`. The ordered
  inline list includes every task with its full wrapped title, and the localized
  status is kept for assistive technology and the row tooltip;
  the existing Overview scroll makes long lists reachable without nested popups.
- Cancelled tasks are excluded from the denominator; an all-cancelled list shows
  cancellation instead of 0/0. Rows are read-only. Each row is one line: a state
  glyph (check-circle and muted when completed, hollow circle when pending or in
  progress, slash-circle when cancelled) and the title. In progress reads in
  primary at medium weight.
- Live snapshot updates preserve expansion and focus. A session switch starts
  its own expanded checklist; empty snapshots remove the section. Goal progress
  remains near the Composer and consumes a separate execution snapshot.
- Host SQLite remains authoritative. Session activation and host recovery read
  the committed snapshot, including cached data. Store revision fences reject
  stale events and recovery responses. Unsupported remote/native sessions skip
  local recovery; moving the presentation does not add an IPC or RACP contract.

### 11.4 States

| State | Appearance | Actions |
|---|---|---|
| Idle (no model) | textarea active, send button disabled + tooltip "Configure a model first" | Agent link remains available in model menu |
| Idle (ready) | textarea active; Send requires draft content | Send active when content exists |
| Home/new-session initialization | textarea and mode/model × reasoning/permission triggers remain available while the durable empty session is loading; the session row is already present and the first configuration selection applies to that session | Configure the session, then send |
| New session (reasoning model) | Combined model × reasoning chip shows the model and its binding default thinking level; an unmatched model starts at Off while keeping the manual ladder available | User may select any level enabled in the model binding, or any canonical level for an unmatched model |
| New session / switch while another session is running | textarea active, send button enabled for the destination session's own run state | Send active, Stop hidden unless the destination session itself is running with an empty draft |
| Running | textarea and mode/model × reasoning/permission controls remain editable for the next turn; the single submit slot shows Stop only with an empty draft | Send queues text or attachments; Stop when both are empty |
| Context checkpoint | Same as Running until durable checkpoint completion; intermediate `turn_end` does not reactivate controls. A retained-tail fallback remains Running and shows a warning toast | Same single-slot Stop/Send behavior as Running |
| Permission pending | textarea disabled (per [03-permission-ux.md](03-permission-ux.md) §7) | Send disabled; Stop remains active whenever the running empty-draft condition is met |
| Plan / Goal / planning | textarea active while idle; contract badge and permission chip visible; mode chip pulses while the live turn projects `planning` | inspect, send, or submit a contract |
| Plan / Goal / awaiting approval | approval surface shows the title, immutable artifact opener, revision controls, Goal conversion, and one-time Schedule action for the exact `.pi/<kind>/*.md` approval; the Composer remains visible and editable below it | approve, reject, request changes, schedule, or clear/send revision draft |
| Goal / blocked | editable Composer and removable Send continues Goal X chip; held checklist/reasons visible | Continue with selected model, accept current result, abandon, or dismiss chip for an ordinary message |
| Plan / queued or running | Agent badge remains selected; queue/running state is visible; draft and next-turn controls remain editable | Stop; Send queues the next prompt; no replay control |
| Plan / Goal / planning after rejected, expired, or interrupted proposal | contract chip remains visible and editable | send a later prompt; submit a new contract; no execution action |
| No workspace | textarea active, warning banner "No project — tools limited" | Send enabled |

### 11.5 Interactions

- Enter: send message when Enter-to-send is on; insert a newline when it is off
- Native file-system drop: while a file or folder is dragged over the Composer
  shell, prevent the browser default and show an accent outline without
  changing layout. Regular files are saved through the existing bounded
  session-scratch paste flow and appear as removable leaf-name chips in drop
  order. Folders are not traversed or copied; insert the complete native path
  at the caret as the literal `@<path>/` directory form. Mixed drops preserve
  item order and restore focus/caret after file materialization.
- Send clears the box before the host round trip (D287): the draft leaves the
  textarea in the frame Enter is pressed, so a slow host cannot make a send look
  ignored or let a second Enter queue the same prompt twice. If the store
  rejects the send, the draft (text and file references) returns to the box
  with the caret at its end, unless the user has typed something new, which
  wins; a rejected send for a session the user has since left restores into that
  session's draft slot. The send reads the textarea's live value. A send refused
  because the model is not configured or a paste is still saving shows a toast
  instead of doing nothing.
- The sent prompt is in the transcript in that same frame (D288): the renderer
  inserts the user row under an id it minted and the host echoes the durable
  row under the same id, replacing it in place. File references show under
  their source paths until the echo brings the session-scoped refs; a slash
  prompt shows its typed form until the echo brings the expanded body and
  command chip. A send that never reaches the host withdraws the row again.
  Revalidation and older-page prepends are idempotent by message id. If the
  renderer missed the persistence acknowledgement, re-entry may collapse only
  an exact, attachment-free optimistic prompt with a nearby durable echo; an
  older identical prompt cannot hide a newly sent row.
- Shift+Enter: newline in textarea. Cmd/Ctrl+Enter sends when Enter-to-send is off. IME composition and an open autocomplete menu still take precedence over send.
- With an empty Composer draft, ArrowUp recalls the active conversation's most
  recent accepted input. Repeated ArrowUp/ArrowDown traverses that conversation's
  local history, and ArrowDown past the newest entry returns to an empty draft.
  Recalled file references remain attached. Editing exits history navigation;
  IME composition and open autocomplete keep their existing arrow-key priority.
  Failed sends do not enter history, and a Home prompt is recorded under the
  session that actually accepted it. History is bounded to 100 entries per
  conversation and 20 conversations in renderer-local storage.
- Placeholder guidance: the initially rendered context starts on its welcome copy and remains
  unchanged while the page/session context, draft, focus, and IME state change.
  Switching between home/session views or active conversations advances to the
  next localized command/file or keyboard hint with an opacity fade; there is no
  timer, and clearing or sending a draft never changes the guidance.
- Escape: when textarea focused, clears input or blurs (not abort)
- Send while running: clears the current draft and appends one FIFO row to the
  active session's Host-owned queue when the draft has content. The row is sent
  as a new normal prompt only after the current run reaches `agent_end`; a
  different session's queue is not affected by switching sessions. Running with
  an empty draft changes this same submit slot to Stop. Clear the draft to
  expose the immediate-stop action.
- Queued row: the text, then a status label while the row is saving or waiting
  for the current task, or a Send now button on a waiting row (visible on hover
  or focus). The head promoted row adds the Abort command (see below). A ⋯
  trigger opens the row menu: Edit, Move up, Move down, a separator, then Remove
  as the danger action. While the queue is folded, its summary carries the head's
  Abort command. A row menu closes when the list scrolls its row fully out of view,
  and focus is not moved back to the hidden trigger.
  Move up/down swaps the row with its adjacent waiting neighbour and mirrors the
  Host's durable `position`; at the waiting-block boundary it is a no-op and
  never crosses into the promoted block. Edit removes the row and returns its
  captured draft — text plus inline file-reference chips — to the composer;
  after an app restart, when that in-memory draft is unavailable, restore the
  Host-stored content and image/file attachments without rewriting the content;
  while the input is non-empty (or holds attachments) the action is refused with
  a toast and nothing changes. Remove keeps the row until the Host confirms the
  cancellation; if delivery already started, the row stays and a message directs
  the user to Stop.
- Send now: promotes the row to the end of the session's priority block, so a
  second Send now leaves behind the first instead of replacing it at the head.
  It then requests `agent/stop`, and the promoted block is released after the
  current reply/tool batch completes normally, before every waiting row. The
  first promoted row starts the turn and the rest join it as adjacent user
  messages, so the block is answered once. When idle it starts immediately.
- Abort command: the head promoted row offers it only 30 seconds after its Send
  now, and only while a top-level Bash call runs in the active session. Subagent
  calls, remote sessions, and a pending approval never offer it. The button
  calls `agent/tool/abort` with the running call's `toolCallId` (IPC §5.6a), is
  disabled while the request is in flight, and never fires on its own.
  `found: false` says the command already finished; `requested: false` says the
  stop could not be requested; a failed request shows the stop-failed toast.
  When the Bash call settles, the turn ends at its batch boundary and the
  promoted row starts. A later top-level Bash call in the same batch offers the
  button again at once, because the delay has already passed.
- A pending queue row is locked until Host admission returns its durable id: its
  ⋯ trigger is disabled, so edit, move up/down, and remove cannot be opened. The
  row shows the localized Saving label in place of Send now, and the disabled
  trigger's tooltip explains that it is saving. Direct edit/remove actions leave
  the pending row and draft unchanged; after admission, ordinary waiting-row
  actions become available.
- A promoted row fixes order: the row shows the waiting label
  (`chat.sendNowPending`) in place of Send now. Its ⋯ menu disables Edit and
  move up/down, and keeps Remove available until delivery; Remove waits for Host
  acknowledgement. If delivery already started, show a conflict message directing
  the user to Stop. The row carries a distinct promoted surface so it is not
  mistaken for another waiting row.
- Stop: the single submit slot is shown only while a turn is running and the
  draft is empty. It stops the running turn and cancels pending permission.
  Before any
  assistant text, thinking, or tool row begins, it also removes the just-sent
  user row and restores the pre-serialization composer draft. Ordinary text
  returns to the textarea and file references return as leaf-name chips; their
  canonical paths never become textarea text. After a reply begins, Abort keeps
  the partial transcript and restores no draft.
- Stop never clears queued prompts. Removing a row is explicit; the queue itself
  is Host-owned and durable (D386 / ADR 0213, ADR 0265), so a restart restores it
  in delivery order, held until the desktop attaches as the owner.
- `turn_end` is not an idle signal. Send and host persistence remain blocked
  through subsequent tool turns and blocking automatic checkpoint generation
  until `agent_end` or `error`; the draft and runtime selectors stay editable
  and hold the latest next-turn choice. A manual-only checkpoint becomes idle
  on its matching `compaction_end`.
- Auto-grow: textarea measures wrapped visual lines, starts at one visible
  line, expands through seven lines, then scrolls internally; deleting content
  shrinks it back to one line
- Resize writes are idempotent (D264): an unchanged height performs no DOM
  write, so `--composer-dock-height` is not republished and the document's
  style is not invalidated while typing inside one row. The `height: auto`
  measurement probe is taken only when the box may need to shrink.
- Draft text and file-reference chips are retained in renderer memory per
  session (D301). The cache is module-scoped, not instance state, so a remount
  — empty-home ↔ docked, chat ↔ Settings/Plugins/other pages, or the window
  hiding and showing — restores the same slot. Switching sessions saves the
  source draft and restores the target draft. Restoring a composer in the same
  workspace must retain relative `@` file references as well as absolute scratch
  attachments; workspace-reference cleanup runs only when the workspace changes.
  An uncached target and every newly created session start empty. A pending paste
  retains the source draft's existing file references even if saving finishes
  after a session switch. The no-active-session home composer has
  its own slot. A successful send clears only the submitting session's slot,
  including when navigation occurs while the request is in flight, and
  deleting a session drops its slot. If the contenteditable DOM is wiped while
  the window is in the background, the next focus or visibility restore paints
  the cached value back.
- Text correction off (D145): composer textarea sets `spellCheck={false}`,
  `autoCorrect="off"`, and `autoCapitalize="off"` so browser/OS spelling and
  autocorrect never rewrite coding prompts
- Runtime chips keep descenders fully visible (D150): the model × reasoning,
  permission, and mode triggers in the Composer use compact line-height rather
  than `leading-none` under overflow. The Composer model label ellipsizes long
  IDs.
- Mode, provider/model, thinking, and permission changes update the active
  session immediately while idle. During a turn, the renderer applies the
  latest selection optimistically as a next-turn choice and persists it only
  after `agent_end` or `error`; the host never mutates the running turn's pinned
  configuration. An optimistic model or thinking pin must not keep capability
  fields computed for an unpinned or previous model. The Composer falls back to
  the selected model's catalog/binding levels whenever the session snapshot has
  no usable thinking menu (`supportsReasoning: false`, a missing level list, or
  an empty list), so changing a level during a turn cannot collapse the submenu
  to Off-only. An active pending Plan or Goal approval keeps the Composer's
  input and planning-model controls available for revision. Execution actions
  remain gated until the current proposal is resolved. Approval actions are the exception while awaiting approval, and the
  Composer-left Agent/Plan/Goal chip is the sole mode
  control and cycles Agent → Plan → Goal → Agent on click. The Composer-right
  model × reasoning chip owns both selections. Palette and Composer slash mode commands use the
same active-session configuration path; after host confirmation resolves an
approval, the approval surface remains as a terminal read-only card in the
transcript and Overview history.
- New Task reveals the empty home on the first frame, so the previous
  conversation does not linger while the durable row is created. The home
  composer may briefly have no `activeSessionId` during that create. Its idle
  mode, model × reasoning, and permission triggers remain enabled; once
  selected, the configuration applies directly to that session. A new task
  appears in the sidebar from the `session.create` summary before it carries
  input, and a running turn or pending approval still gates those controls.
- While the home composer has no active session, its Thinking trigger resolves
  capabilities from the exact model selected in the model menu (using the
  cached catalog record), not from that provider's default model. Selecting a
  model therefore updates the draft Composer's available levels and binding
  default thinking level immediately; the persisted session keeps the same
  exact-model capability after materialization.
- A new session whose catalog-matched default model supports reasoning starts
  with Thinking enabled at that model's stored default thinking level, clamped
  onto the enabled set. When the binding has no default, it falls back to the
  highest enabled level. An unmatched model starts at `off` unless its binding
  stores an explicit default, while the Composer keeps the canonical ladder
  available for manual opt-in. Published levels seed a new binding; an
  explicit binding can opt into a level the catalog omits. Reopening an
  existing session preserves its durable selection; explicitly switching to a
  different model applies that binding's default, while selecting the
  already-active model preserves a manually chosen level.
- The model menu lists only enabled, runnable providers with configured model
  bindings. Cached or freshly discovered rows may enrich those configured
  models, but unconfigured discovery results never appear in the conversation
  list; configured IDs remain visible when discovery is unavailable.
- Opening the combined menu starts model hydration and shows the list directly.
  The first visible rows use cached metadata or configured bindings;
  live discovery updates them in the background without replacing a configured
  alias with the wire ID or a second visible name.
- The combined model × reasoning menu opens at `bottom: calc(100% + 8px)` with
  `role="menu"`. In dark mode, `.composer-model-thinking-menu` uses an anti-bleed
  solid `--ds-bg-elevated-opaque` surface in both themes, so underlying draft
  and transcript text are completely obscured. Model rows have at least 6px
  spacing; menu text and slider labels
  remain sharp and legible. The list uses `menuitemradio` rows and, when
  the selected model supports more than one level, a drag slider with one labeled
  stop per level immediately below the model list (D458). The slider shows a
  rail with one track dot per stop and a label under each stop; every label
  stays visible and ellipsizes inside its column. The dots row and the labels
  row are full-width n-column grids and the range input overlays the rail at
  full width, inset on both sides by half a column minus the thumb radius, so
  the track dot, the thumb and the label all land on the same column center
  for every stop count. The selected stop's dot and label use the accent
  token, the rest a muted token; the thumb covers the selected dot. Tick
  labels are clickable but not tab stops; the range input is the accessible
  control.
  Hovering either a stop or its label highlights the corresponding label.
  Only unfilled dots brighten and scale to 1.3x; filled stops and the selected
  thumb have no hover effect. Leaving
  the slider clears the preview without selecting or persisting a level.
  A decorative, non-interactive thumb and the filled rail share the range's
  gapless column geometry. The fill starts at the first dot's outer left edge
  and ends at the selected thumb's center, covering the starting dot fully.
  Clicks and keyboard changes move the thumb and
  fill over `--motion-duration-normal` (200ms); a new click retargets from
  the current visual position. Native pointer dragging bypasses transitions.
  Only the requested levels are persisted, never interpolated animation
  positions. Pending selection is optimistic; failure restores the confirmed
  level, and stale completions cannot overwrite a newer choice. Reopening
  starts directly at the current level. Reduced motion disables travel.
  This replaces the earlier timer-driven settle pulse.
  Provider-labelled rows remain in the direct list beside the reasoning
  slider, without a search field. `omit` remains a supported session thinking level and sends no
  provider thinking override (ADR 0295).
  Model-row reasoning badges use published reasoning metadata; vision badges
  use the effective image-input capability for the row's provider binding
  (`supportsImages` when explicitly set, published image input otherwise).
  Rows use `role="menuitemradio"`, `aria-checked`, active-row styling, and a
  trailing check. Selecting a concrete model, or a level from the radio list,
  persists the complete session config and clears model filtering; the direct
  list remains available for reasoning adjustment. Slider and tick commits
  persist the last pending level without closing the popup. Closing and
  reopening always shows the list with the current selection.
- The model/reasoning trigger shrinks within its toolbar slot. Switching
  reasoning labels, including `off`, must not move the menu horizontally when
  the toolbar bounds are unchanged. Long model names truncate within the
  trigger; the menu continues to follow its anchor on viewport changes.
  This positioning trigger does not scale on pointer press: its measured
  bounds stay stable while opening, including before the first selection
  and after closing and reopening the menu.
- Unknown Custom/OpenAI-compatible models remain at `off` until the user
  explicitly enables a level in Settings. The menu never auto-infers reasoning
  support; after an explicit binding selection it renders the configured level.
- Switching provider preserves an available level, otherwise uses the nearest
  supported level (upward first, then downward); a non-reasoning provider
  persists `off`.
- The combined menu closes on outside mousedown or Escape. Up/Down moves the
  highlighted row and Enter selects from the direct model list; there is no
  intermediate root menu.
- The permission chip remains visible beside the mode selector. Agent and Plan
  show the effective Ask / Accept edits / Auto posture. Goal keeps the same
  geometry but is fixed to the localized Auto label and cannot open a menu;
  its approval card remains the separate place for choosing execution policy.
  The control does not imply that Write/Edit/plugin tools are available.
- Goal shares the Plan approval surface (D198). The bar reads its copy from the
  proposal's `kind`, so a goal contract shows the matching approval label and
  artifact opener while the layout and remembered permission split-button stay
  identical. Approval cards stay in the session's chronological transcript:
  immediately after their parent SubmitPlan/SubmitGoal call, before subsequent
  continuation output. Resolving a card updates it in place. A missing submit
  row uses the checkpoint creation time as its placement boundary. Retained
  panes read their own session's proposals, never the active pane's proposals.
  Detailed and compact presentation preserve that boundary and the existing
  answer-first process disclosure within each side of it. Cards scroll normally
  with their transcript; they retain `--ds-bg-composer` and
  `--ds-shadow-composer` styling.
- A checkpoint with Markdown offers Copy Markdown and Download Markdown next to
  View details, whether pending or resolved. Both export the exact submitted
  bytes without granting approval or changing execution state. Download uses
  the artifact filename, or a sanitized title with a `.md` extension. Empty
  checkpoints have no export buttons. Copy/download failures show a localized
  error. Temporary download links, Blob URLs and timers are released on success,
  error or component disposal; late clipboard completion cannot notify another
  pane. The details and approval groups wrap without clipping at narrow widths.

### 11.6 Accessibility

- `role="textbox"` with `aria-label="Message input"`
- Editable text controls never enable browser spellcheck or autocorrect (D145)
- Send button: `aria-label="Send message"`
- Stop button: `aria-label="Stop generating"`
- Queued prompt list: `aria-label="Queued messages"`; each row has an accessible
  ⋯ trigger whose menu holds Edit, Move up, Move down, and Remove. Each waiting
  row also has a Send now button.
- Native file-system drag-over highlights the complete Composer shell with an
  outline that does not change layout; dropping a folder leaves its complete
  path visible in the editable draft, and dropping regular files exposes the
  existing removable chip labels and full paths through their title and
  accessible name.
- Disabled send: `aria-disabled="true"` with tooltip explanation
- The combined model × reasoning chip exposes `aria-haspopup="menu"` and
  `aria-expanded`. Its root entries use `role="menuitem"`; model and reasoning
  rows use radio-menu semantics with `aria-checked="true"` on the selected row.
  Escape/outside click closes the menu; Up/Down, Enter, and Left provide list
  navigation and root return.

### 11.7 MVP constraints

- Clipboard representation selection precedes the rules below: non-whitespace
  `text/plain` takes precedence over accompanying `image/*` copies only when
  all files lack native paths. This keeps Word text editable. Native files,
  any non-image file, and image-only/whitespace-plus-image pastes remain
  attachments. Selected text uses the same large-paste threshold (ADR 0059).
- Pasting one or more OS clipboard files or images saves their bytes into the
  originating session's scratch directory and adds a compact leaf-name
  reference above the textarea. A text-only paste at or below the configured
  `largePasteThreshold` keeps the browser's native textarea behavior; a paste
  above it is saved as UTF-8 in the session's scratch `pasted/` directory and
  inserts an inline temporary-file token at the paste position (D197, D209,
  D262, ADR 0059, ADR 0070, ADR 0131)
- The Composer `+` button opens one native file picker with no type-choice menu.
  While that picker or its import is in flight, repeated clicks are ignored so
  only one composer picker can be active at a time.
  The picker accepts regular files, and the importer classifies each selected
  item as an image or file from its MIME/extension metadata before copying it
  into the active session's scratch `pasted/` directory and adding its compact
  chip; the original absolute picker paths never enter the prompt. Native
  drag-and-drop additionally accepts regular files and folders: file bytes use
  the same bounded paste bridge, while folders remain visible as literal full
  paths and are never copied or traversed.
- The compact chips retain structured kind/name/MIME metadata while keeping
  the textarea free of binary data. The selected model's published record
  supplies the baseline, then the exact binding's `supportsImages` override
  controls effective dispatch. Absent or `null` follows the published value;
  `true` or `false` explicitly enables or disables image input. Eligible images
  become transient visual input when that effective capability is enabled;
  unknown/custom models without an explicit override, disabled image input, and
  oversized images use the existing canonical `@<path>` file-tool fallback.
  There are no visual previews in MVP.
- No voice-to-draft input. The opt-in Live Voice path below is separate from
  the Composer draft and does not restore the hidden Dictation entry.

### 11.7.1 Live Voice preparation, compact call bar, and details

Subject to the existing developer-mode and development-build gate, Live Voice
has four presentation states:

| State | Surface and allowed interaction |
|---|---|
| Disabled | No Live Voice or Live Work Composer icons. Enable only in Settings → Voice. |
| Enabled, idle | One Live Voice icon opens preparation, not a call. Show the exact selected provider and its readiness cause, one default-off bounded-context consent checkbox, and an explicit Start action. The panel carries no explanatory prose: only a blocking cause is stated, because a paragraph of text pushes Start out of reach. |
| Call in progress | One docked desktop widget window: Connecting with Cancel; connected with mute/unmute, End, and Details; Ending until Main and renderer cleanup both settle. |
| Details open | Deliberately opened transcript/provider/work inspection surface; dismissing it does not end the call. |

- The preparation popup uses shared controls and a localized accessible title.
  Opening or dismissing it must not prepare a call, request microphone access,
  initialize media, or contact a voice provider. Start is unavailable when the
  exact selected binding is not ready, even if another binding is ready; show
  the actual readiness cause and a Settings action instead of silently falling
  back to another account. Beyond that it carries no explanatory prose.
- Start defaults to muted and uses the current Composer session as the work
  target after Main validates it against the fresh multi-backend catalog. No
  per-call work-access checkbox or mandatory preselection is required. If there
  is no current session, start unbound and let the user list/select a target by
  voice. Voice target changes apply only to subsequent operations.
- Bounded session-context sharing remains a separate, unchecked call consent.
  It reads only the current target's bounded plain-text history and resets when
  the call ends; it does not grant work permissions or approve actions.
- The compact bar is its own frameless, transparent, always-on-top desktop
  window, not AppShell chrome. It joins every Space and floats above other
  applications, so a call stays visible and controllable while the user works
  elsewhere; in-app navigation cannot hide it, because it is not inside the app
  window at all. The window is dragged through the bar itself and sized to what
  the bar draws, and its placement is remembered and clamped to the work area,
  so a position saved on a wider display can never strand the controls. The
  status row and its controls stay on one row — a folded status line would read
  as two rows of chrome — so the bar reports the width it needs and the window
  grows to it.
- The widget is a view of the call, never its owner. Every press is forwarded to
  the main window, which owns the microphone, the media and the call-scoped
  work, and the resulting state returns through the same authoritative view the
  owner receives. A failure only the owner frame can observe — a refused mute, a
  playback retry that failed — is reported so the bar names it in place next to
  its verbatim `LIVE_*` code; the bar is the only call chrome the user sees. The
  same report carries whether the bound work session waits on a decision the user
  has to make in that session's own card, which the widget window cannot see.
- The main window draws no call bar. It keeps the details surface, which the
  widget's Details action opens after bringing that window forward, and it stays
  the frame that runs the actions. Feature disable hides the idle icon; the
  widget disappears once the call and its renderer cleanup settle. Late Main
  terminal events and renderer media release cannot briefly expose a second
  Start. Unconfirmed media release remains visible, cannot be dismissed into a
  reusable call slot, and suppresses another Start until restart.
- Details never opens automatically during startup or connection. It owns the
  bounded transient transcript (including an empty state), provider identity,
  current work target, per-operation targets, work actions and results. Target
  changes do not retarget existing operations. Close, outside press and Escape
  dismiss the surface only and restore focus to an available trigger. The bar
  remains usable, and dismissing Details never submits or stops work.
- When the bound work session is waiting on the user, the bar keeps a
  persistent waiting line and Details shows the pending request (the asktool
  question as bounded plain text, the tool awaiting permission, or the plan
  awaiting approval) with an action that opens the exact bound session and
  closes Details. Another session's request is never attributed to the bound
  session, and with no backend waiting evidence nothing is shown. These
  surfaces carry no decision: nothing in the bar or Details can answer or
  approve a permission, Plan, or AskTool request. The voice path may resolve
  the bound session's single open AskTool question by selecting among that
  question's own option labels; a permission or Plan/Goal approval is still
  only ever made here, in the desktop UI.
- The configurable toggle shortcut retains deliberate direct start from idle
  and end during a call. Direct start also defaults to the current Composer
  session and leaves bounded-context consent off. The startup-cancel shortcut
  only acts when no popup has consumed the key; Escape never ends a connected
  call.

See [Live Voice](../03-runtime/live-voice.md) and
[Live Work](../03-runtime/live-work-session.md) for the unchanged ownership,
permission, and call-scoped work contracts.

### 11.8 Slash commands, @ file references, and clipboard files (D123–D125, D197, D209, D262, D362, D397, ADR 0024, ADR 0059, ADR 0070, ADR 0131, ADR 0221, ADR 0222)

The composer owns an inline autocomplete menu — one component serving two
modes. Focus never leaves the textarea (D125).

Anatomy:

```text
┌──────────────────────────────────────────────┐
│  group label (sticky)                        │
│  ▸ item title      argument-hint   descr.    │  ← kb-active row
│  ▸ item title                      descr.    │
│  …                                           │
│  ↑↓ select · Enter confirm · Esc close       │  ← hint bar (footer)
└──────────────────────────────────────────────┘
[ image.png × ] [ another-file.ts × ]           ← when references exist
[ composer textarea                            ]
```

- Anchored above the input, spanning the full composer width; same elevated
  surface recipe as the model menu (opaque elevated background, dialog
  shadow, subtle hairline, `--radius-lg`); max-height caps with internal
  scroll and `scrollIntoView(nearest)` keyboard follow.
- Slash mode (`/` typed at position 0, cursor inside the first token, no
  whitespace yet): the placeholder teaches `Type / for commands · @ for files`
  (localized in zh-CN), and groups appear in order — prompt templates (name +
  `argument-hint` ghost text + description, project source before
  user-global), app commands (builtin slash aliases), plugin commands.
  The core aliases remain `/new`, `/compact`, `/agent-mode`, `/plan-mode`, and
  `/goal-mode`; matched characters highlight in accent.
- A whitespace-delimited `/` later in the draft offers active Skills only.
  Completion replaces only the token under the cursor, so several Skills and
  ordinary text can coexist in one prompt.
- Command descriptions use the space left after the slash name and optional
  title/argument hints. A long description truncates before it can squeeze a
  short command name to an ellipsis, including in narrow composers. Names and
  hints can still truncate when they themselves exceed the available row width;
  neither command rows nor file rows overflow the menu.
- File mode (`@` token at cursor, boundary-preceded): rows persistently show
  only the leaf file or directory name; directories get a trailing `/` and
  continue completion on accept. The complete relative path remains available
  through the row tooltip and accessible name. Accepting a completed file
  (Enter, Tab, or click) replaces the `@` token with an inline leaf-name chip
  at the caret — the same sentinel-backed chip as a pasted file — whose
  canonical value is the original `entry.path`; the menu closes and that Enter
  does not send. Accepting a directory keeps the literal path in the draft so
  completion can continue. Entries come from `fs/index` (D124, D209, D362). A
  truncation footnote appears when the index is capped; without a workspace the
  menu shows an "open a project" empty state.
- Accepting commands and directories inserts text (`/name ` / `@dir/`);
  accepting a completed file inserts the inline chip rather than deleting the
  trigger. Immediately
  before dispatch, ordinary references serialize in stable order after the
  visible draft as complete `@path` text using D124's quoting. A generated
  large-paste token is resolved in place to its canonical scratch path exactly
  once; it is not also sent as a structured attachment or appended basename.
  Pasted OS file/image references continue to travel as structured attachments;
  main selects image blocks or path fallbacks from the exact model capability.
  Reference-only drafts are sendable. Builtin/plugin dispatch still bypasses
  the model-ready gate when no prompt text or file reference is sent.
- A `pi-desktop://session/<id>` link in the draft is the reference itself: no
  new trigger symbol joins `@` files and `/` commands, and the link stays
  visible plaintext while the draft is unsent. Immediately before dispatch,
  main resolves each link to another conversation in the same project into a
  bounded excerpt attachment (§20B). An unknown id, a self-reference, and a
  conversation in another project stay plaintext.
- The Agent/Plan/Goal mode aliases can prefix a prompt in the same draft:
  `/agent-mode <prompt>`, `/plan-mode <prompt>`, and `/goal-mode <prompt>` apply
  the mode first, then send `<prompt>` plus any serialized references through
  the normal prompt path so the user turn remains in the transcript.
  An alias-only mode command remains local. The composer is cleared only after
  the local action or prompt dispatch is accepted; a failed dispatch retains
  the complete visible draft and references for retry.
- Accepted prompt dispatch retains a renderer-only, session/turn-scoped
  structured undo snapshot while the turn remains unanswered. Smart Stop
  restores that snapshot in its original reference order instead of copying
  serialized message paths back into the textarea. Stop after reply start does
  not restore or duplicate the submitted draft.
- After the representation selection in §11.7, a file paste requires at least
  one `File`. The renderer transfers bounded file bytes, name, and MIME
  metadata to Electron main with the durable session id. Main validates the
  session, writes unique sanitized files under
  `<data_dir>/scratch/<sessionId>/pasted/`, and returns each UUID-backed
  absolute path with its sanitized original leaf name and kind. The composer
  displays the leaf name, keeps the structured reference in session-scoped
  transient state, and submits it separately from visible text. Main stores
  image bytes under `attachments/<sha256>` and sends visual input only when the
  selected model's effective binding capability accepts images and the 10 MB
  inline bound is met; otherwise it appends a safe `@path` fallback. SVG inputs
  (`image/svg+xml` or `.svg` extension) are always classified as files, never
  as model images, regardless of vision capability (see
  `03-runtime/svg-attachment-input.md`). Removing
  a chip does not delete
  scratch bytes. A text-only paste longer than `largePasteThreshold` follows
  the same bounded session bridge with generated `text/plain` UTF-8 bytes,
  inserts a sentinel-backed `pasted-text-*.txt` chip at the original selection,
  and keeps its canonical path mapping in the renderer draft. Clicking the chip
  or activating it with Enter/Space reads the bounded text file, replaces the
  sentinel with editable text at that position, removes the reference, and
  places the caret after the inserted content; a failed or unsupported read
  leaves the chip unchanged. The default threshold is 600 characters and is
  persisted in app settings. Pasting either files or oversized text counts as
  input, so the home composer materializes the startup-only home draft into a
  durable session before saving when no active session is available. The scratch
  lifecycle removes pasted files with the session and never dirties the
  workspace git tree.
- A `+` picker selection follows the same session ownership and chip flow: the
  renderer materializes a home draft when needed, sends a one-shot picker token
  through `composer/importFiles`, and keeps only the returned scratch
  references. The native file picker accepts regular files only; Electron main
  owns the selected paths and applies the same size limits before copying.
- Reference chips wrap within the prompt area, expose the canonical path in
  their tooltip and accessible name, and provide a focus-visible localized
  remove button that restores textarea focus. Duplicate leaf labels remain
  separate because identity and dispatch use the canonical path, not the name.
  Text/plain and `.txt` chips are also keyboard-focusable buttons: clicking or
  pressing Enter/Space expands their bounded contents into editable draft text;
  binary, image, oversized, or failed reads keep the chip. Ordinary files stay
  compact chips. Unsent images render in a left-aligned attachment row above and
  outside the input shell, never within editable text. Their existing detached
  reference metadata survives text selection, editing, undo, and session
  switching; restored inline-image tokens are removed from text while keeping
  the attachment. Image-only drafts enable Send; a rejected send restores both
  text and attachments even when rejection precedes the next render. The
  attachment row is height-limited and scrolls vertically so every image remains
  reachable in a narrow chat pane. Thumbnails have an independent
  remove button shown on hover/focus (always visible for touch input). No
  separate explanatory vision-status row is rendered.
  Clicking an image or pressing Enter/Space opens a modal image preview, without
  sending the draft or changing the work-panel tabs. Inside the dark viewport,
  the image is horizontally and vertically centered, keeps its aspect ratio,
  and initially fits available space without upscaling small images. The
  preview supports zoom, fit reset, original-image download, and previous/next
  navigation across the draft's images. Dragging with the primary pointer or
  scrolling pans the image at any zoom; pointer capture keeps a drag continuous
  outside the image, and release/cancel ends it without dismissing the modal.
  A visible portion remains in bounds. Fit reset and switching images recenter
  the image; switching images also resets zoom. Escape,
  the close button, or a blank-area click dismisses it and restores the prior
  input focus/caret. Focus remains inside the modal, and native plugin surfaces
  are hidden while it is open. The remove button never opens or submits.
  Thumbnails and previews use the bounded, contained `fs/readImageDataUrl`
  bridge, including allowed scratch files when no project is open. Missing,
  unsupported, oversized, or undecodable images show a retry state and retain
  the draft. Session/project changes or removal of the selected attachment
  dismiss the preview; late reads cannot replace a newer image.
- Sent template invocations render in the transcript as a monospace command
  chip from the message's `command` field instead of the expanded body.
- Sent `@path` file references (quoted or unquoted) render as the same compact
  leaf-name chip as the draft. Clicking one completes the reference through
  `pi-desktop/fs/resolveRef` — against the whole open project, its group's
  folders primary first (ADR 0263) — and opens where it resolved: a project file
  in the bundled `pi.file-manager` view (the host `file:` tab when that view is
  unavailable), a session-scratch or attachment file in the host `file:` tab,
  and a `.html`/`.htm` page of the primary folder in the side browser. A
  positioned `path:line` reference uses the host read-only `file:` tab and
  scrolls the requested line into view. A
  primary-folder file is addressed to the view as a project-relative path and a
  sibling-folder file as an absolute one, which is also how scratch and
  attachment files are addressed. A reference that matches no file opens nothing
  and reports itself, as does right-clicking it: the file-reference menu offers
  that file's own folder in the system file manager and copies its full path or
  its project-relative path. The same items are offered on a sent `@path` chip,
  an inline code span, a markdown link, a local image, a tool row's file path,
  and a path in a tool result's file or match list, through the same completion
  and the same address; a file outside the project has no relative path to copy
  and says so instead.
  The OS default application is no longer what this click does. HTTP(S)
  URLs stay text links. Plain clicks follow the Link open destination setting,
  and right-clicking a URL exposes the same external, work-panel, and copy
  actions.
- States: keyboard-active row uses the shared `kb-active` treatment; empty
  query lists everything (slash) / recently indexed order (file); zero
  matches renders the localized empty row and the menu counts as closed for
  key handling.

---

## 12. Model selection

### 12.1 Purpose

Model selection is part of the Composer's combined model × reasoning menu in §11;
there is no separate top-bar model selector.

### 12.2 Anatomy

```text
[✨ model-name · reasoning level ▾]
```

### 12.3 States

| State | Appearance |
|---|---|
| Configured | shows the current model and reasoning level, clickable from the Composer |
| No provider | muted model text with a settings entry in the Composer menu |
| Running | remains available for next-turn configuration |
| Dropdown open | direct model list and current model reasoning controls share one popup |

### 12.4 Interactions

- Click: opens the direct model list with the current model's reasoning controls
- Cached provider models are available on the first open after restart; opening
  the menu begins hydration when the direct list opens, and a
  background refresh updates the list without clearing it first
- Select: switches model for current session
- On the home/new-session draft, selecting a model also updates the Composer's
  Thinking capability and level from that exact catalog model before the first
  message creates the session.
- Keyboard: up/down arrow in dropdown, Enter to select, Escape to close
- Long option labels may ellipsize inside the compact menu; each option renders
  one display name only, falling back to the model ID when no display name is
  available. The native hover tooltip exposes that complete display name
  without resizing or reflowing the menu; the model ID is not rendered as a
  second visible label. A configured model alias is applied from the persisted
  binding on both the initial and refreshed row. For an OAuth provider, the
  group heading uses its non-secret account label when present, so duplicate
  vendor accounts remain distinguishable without appending the label to a
  model row.

### 12.5 Accessibility

- The Composer model × reasoning chip exposes `aria-haspopup="menu"` and
  `aria-expanded`; its current value is announced via `aria-label`
- Model and reasoning rows: `role="menuitemradio"` with `aria-checked`

### 12.6 MVP constraints

- No model favorites/pinning
- No custom model creation from selector (use settings)
- Dropdown shows model bindings configured for enabled providers only;
  provider discovery enriches those rows but does not expose additional
  conversation models.

---

## 13. ProjectPicker

### 13.1 Purpose

Control in Topbar showing current workspace. Allows opening or clearing a project folder.

### 13.2 Anatomy

```text
[folder icon] /path/to/project   or   "No project"   [open button]
```

### 13.3 States

| State | Appearance |
|---|---|
| Active project | folder name shown, clickable path |
| No project | "No project" muted text + "Open folder" link |
| Opening | disabled, "Opening..." spinner |

### 13.4 Interactions

- Click path: opens system file dialog to select folder
- "Open folder": same action, explicit button
- "Clear project": explicit clear button

### 13.5 Accessibility

- Current project: `aria-label="Current project: /path/to/project"`
- "No project": `aria-label="No project open"`
- Open button: `aria-label="Open project folder"`

### 13.6 MVP constraints

- Project selection may activate a retained tab or add a new local project
  tab; the host still exposes one selected workspace
- No project status indicators beyond path display

---

## 14. StatusBar

### 14.1 Purpose

Optional bottom bar showing runtime status indicators. **Deferred from MVP** — mentioned in IA but not implemented in M1–M3.

### 14.2 MVP constraints

- Not implemented in MVP
- Status indicators (running/error/idle) shown in Topbar instead
- Future: separate spec when implemented

---

## 15. Empty states

### 15.1 Purpose

Guidance surfaces when key data is absent. Must always provide an **action link**, not just a message.

### 15.2 States

| Context | Message | Action |
|---|---|---|
| No sessions | "Start your first conversation" | "New Task" button → focus composer |
| No provider | "No model provider configured" | "Add provider" link → Settings → Agent → Providers |
| No project (Agent, Plan, or Goal) | "No project open — workspace tools unavailable" | "Open folder" button → ProjectPicker |
| Session empty (first message) | Contextual placeholder guidance (`chat.placeholder`, command/file hint, or keyboard hint) | N/A |
| Home empty (first message) | Contextual placeholder guidance (`chat.placeholderHome`, home command/file hint, or keyboard hint) | N/A |

### 15.3 Layout

- Chat home empty: single scrollable stack (hero → optional checklist) centered
  in MainChat, with a bottom-reserved composer sibling; task entry starts
  directly in that composer without a starter-card or quick-action layer. The
  underlined project name in a project-bound hero is a switcher, not a folder
  picker; extra actions clone a git repository or open another local folder.
- Other empty surfaces: text-xl heading + text-sm description + primary action
- Icon (48px Lucide / brand mark) above heading where applicable
- Background: bg-primary (transparent, not a card)

### 15.4 Accessibility

- Action buttons are keyboard-focusable
- `aria-label` on icon providing context description

### 15.5 MVP constraints

- No animated empty-state illustrations
- No product tour overlays (per [05-onboarding.md](05-onboarding.md) §6)

---

## 16. Command palette surface

### 16.1 Purpose

**Status: merged into the global search surface.** The command palette overlay was removed; its command list (built-in + plugin commands) now renders as the "Commands" section inside `SearchDialog` (opened with Cmd/Ctrl+K or Cmd/Ctrl+Shift+P). Defined in [04-builtin-commands.md](04-builtin-commands.md) and surfaced by the global search component spec.

### 16.2 Anatomy

```text
+----------------------------------------------+
| [search input]                               |
| ───────────────────────────                  |
| Results list (scrollable)                    |
|   Category: Session                          |
|     ▸ New Task                               |
|     ▸ Delete Current Session                 |
|   Category: Mode                             |
|     ▸ Switch to Plan                         |
|     ▸ Switch to Goal                         |
|     ▸ Switch to Agent                        |
|   Category: Turn                             |
|     ▸ Abort Active Turn                      |
| ...                                          |
+----------------------------------------------+
```

### 16.3 Layout

- Position: centered overlay, max-width 480px, max-height 360px
- Background: bg-elevated-opaque (elevated floating surface, consistent with `.dialog` / `.search-dialog`), radius-lg-plus, shadow-dialog
- Z-index: `z-command-palette` (60)
- Backdrop: semi-transparent bg-primary (0.5 opacity)

### 16.4 Interactions

- Search: filters commands by title and keywords
- Keyboard: arrow up/down navigate, Enter execute, Escape close
- Click: execute command

### 16.5 Accessibility

- The standalone palette overlay no longer exists; commands are part of the global search dialog (`role="dialog"`, `aria-label` from `nav.search`).
- The "Commands" section uses the same `role="listbox"` / `role="option"` semantics as the other search result groups.
- Search input auto-focused on open; arrow up/down navigate, Enter executes, Escape closes.

### 16.6 MVP constraints

- No sub-command nesting (flat list)
- No command history/recents
- Plugin commands appear alongside builtin commands

---

## 17. Toast

### 17.1 Purpose

Transient, non-blocking feedback for completed actions and failures that have no inline surface (background events, cross-page confirmations). One global stack — never per-page toast markup.

### 17.2 Anatomy

```text
                        ┌  toast-viewport (fixed top-center, z-toast) ┐
                        │  ┌──────────────────────────────────────┐ │
   newest, at anchor →  │  │ (✓)  Provider saved               ✕  │ │
                        │  ├──────────────────────────────────────┤ │
   oldest, pushed down →│  │ (i)  Message text                 ✕  │ │
                        │  └──────────────────────────────────────┘ │
                        └───────────────────────────────────────────┘
```

- `ToastHost` (in `components/Toast.tsx`) renders the stack; mounted once per shell branch in `App.tsx`
- Each card: 16px variant icon (semantic tint) · message · X dismiss button
- Surface: `bg-elevated-opaque` + 1px `border-subtle` + `shadow-dialog`, radius-md-plus — same floating family as menus; metrics in [07-ui-design-system.md §11.8](07-ui-design-system.md#118-toast)

### 17.3 API

State lives in the app store (`useAppStore`):

```ts
showToast(message: string, options?: {
  variant?: "info" | "success" | "warning" | "error"; // default "info"
  duration?: number; // ms; default 4000 (error 8000); 0 = sticky
});
dismissToast(id: number); // ToastHost internal / tests
```

### 17.4 Usage rules

| Rule | Detail |
|---|---|
| Variant semantics | `success` = a user action completed (saved, created, loaded). `error` = an operation failed (every `catch` path). `warning` = degraded/at-risk state that self-resolves. `info` = neutral notice (context echo, "not available yet"). |
| Errors always toast as `error` | `showToast(e instanceof Error ? e.message : String(e), { variant: "error" })` — never the default variant |
| No caller timers | Auto-dismiss is owned by the toast system; callers must not `setTimeout`-clear |
| i18n | Messages come from the i18n catalog (D073); raw host/provider error strings pass through unchanged |
| Not for blocking flows | A tool decision uses the inline PermissionCard, not a toast |
| Not for inline validation | Field-level errors render next to the field; message-bound provider failures render as assistant error messages in the transcript |
| Host-pushed toasts | Plugin/main-process toasts arrive via `api.onToast` and render as `info` |

### 17.5 Behavior

- Auto-dismiss 4s (error 8s, `duration: 0` sticky); hovering a card pauses its timer, leaving resumes with remaining time
- Stack caps at 4 — oldest drops first; re-raising an identical message+variant restarts the existing toast instead of stacking a twin
- Newest toast enters at the top-center anchor (slide-down 200ms ease-out) pushing older cards down; exit is a 150ms ease-in fade
- Dismiss X always available; every card is an explicit non-drag pointer target
  so hover pause and dismissal remain interactive where the top-center stack
  overlaps frameless titlebar drag chrome
- Reduced motion keeps animations near-zero-duration so removal (bound to
  `animationend`) still fires

### 17.6 Accessibility

- Viewport is `aria-live="polite"`; `success`/`info` cards are `role="status"`, `warning`/`error` are `role="alert"`
- Dismiss button labeled with `toast.dismiss` catalog key
- Icons are `aria-hidden`; the variant is conveyed by the announced role, not color alone

### 17.7 MVP constraints

- No action buttons inside toasts (post-MVP; use the inline error banner for actionable errors)
- No progress/loading toasts — running state belongs to the working indicator
- No toast history surface

---

## 18. Import destination

### 18.1 Purpose

Scan supported local agent stores for the four things this machine can hand
over — sessions, provider/model configuration, skills, and MCP servers — then
review the candidates, select them, and start an explicit import.

### 18.2 Anatomy

One workbench per kind behind a segmented kind switcher; every kind owns its
own scan, selection, and import action.

```text
[ Sessions | Models | Skills | MCP ]                   ← kind switcher
[ ] Found 12 · 6 selected   Group by: Source ▾   [Scan] [Import selected (6)]
───────────────────────────────────────────────────────────────────────────
CLAUDE CODE              ~/code/pi                                  4
[ ] Refactor the importer   12 messages · Jan 5, 2026   [Claude Code]
```

- The switcher reuses the labels the sidebar and the settings rail already ship
  (`nav.sessions`, `settings.nav.models`, `settings.nav.skills`,
  `settings.nav.mcp`), so the page adds no catalog entries of its own.
- Each kind carries its own toolbar: the select-all checkbox with both the
  "found" sentence and the selected count, the kind's own option (session
  grouping, skills import mode), re-scan, and Import selected.
- Before a kind's first scan its panel shows a quiet next-action state: what the
  scan reads plus the Scan action. Switching tabs never starts a scan
  (D007 / D342).
- Group headers are quiet label lines — source or project name, the resolved
  path in mono, and a count pill — not tinted bands; the candidates below them
  are individual tiles.
- The grouping control supports **Project path** and **Source**. Source is the
  default. In project-path mode, exact paths remain visible in group headers,
  and sessions without a project path appear in a final **No project** group.
- Import source names, grouping and mode controls, counts, results, and
  accessible names come from the shared i18n catalog. Candidate dates use the
  active app locale.

### 18.3 States and interactions

- A successful scan replaces the prior candidate set, clears selection, and
  shows every group expanded: the found candidates are the answer to the scan,
  so they are not hidden behind a second click.
- Codex session discovery walks `~/.codex/sessions/YYYY/MM/DD` newest-path-first
  and stops after 250 `.jsonl` files. That order is folder-date lexicographic,
  not `updatedAt`. When the cap hits, `session/importScan` returns
  `truncated.codex = 250` and the sessions toolbar shows the localized cap note;
  older Codex files are absent from the candidate list.

- Every kind scans on its own: a session scan never starts a model-config,
  skills, or MCP scan, and switching tabs preserves the result and the
  selection of the kind left behind (inactive panels stay mounted and hidden).
- A successful import creates or reuses one durable Projects-index entry for
  each distinct non-empty project path and refreshes sessions/projects.
- When a successful core or plugin import adds a project-bound session under an
  archived project, the renderer restores that project's presentation state
  after the refresh so the project and imported session are visible in the
  default sidebar. This applies only to newly added bound sessions; ordinary
  refreshes, pathless sessions, and skipped imports preserve archive state.
- Path-less imports create no project entry and remain under Temporary
  sessions. Import never creates a physical filesystem directory.
- Re-importing an existing source session skips it without duplicating its
  project entry.
- Changing the grouping mode preserves candidate selection and shows every
  newly formed group expanded.
- Expanding or collapsing one group does not affect the others.
- Group and global checkboxes support checked, unchecked, and indeterminate
  selection states; the global checkbox reports a partial selection as
  indeterminate.
- Candidates inside each group and groups themselves are ordered newest first;
  the path-less group remains last in project-path mode.

### 18.4 Accessibility

- The kind switcher is a `tablist` of `tab` controls, each carrying
  `aria-selected` and `aria-controls` that names its panel. Every panel is a
  `tabpanel` labelled by its tab, and an inactive panel is `hidden` rather than
  visually covered. Tab IDs are stable and independent of localized labels;
  each target exists and its panel's `aria-labelledby` references the same tab.
  Only the selected tab is in the tab order. ArrowLeft/ArrowRight move to and
  select the previous/next tab, wrapping at either end; Home/End select the
  first/last tab. The selected panel changes with the active tab.
- Each disclosure button exposes `aria-expanded` and references its body with
  `aria-controls`.
- Global and group checkboxes have localized accessible names and carry the
  indeterminate state.
- The grouping and import-mode selectors are the shared in-app menu selects
  with visible labels and keyboard operation, never a platform-drawn
  `<select>`.
- Group count pills carry the localized count sentence as their title.
- Projects-row disclosure and action-menu buttons expose localized,
  project-specific accessible names.

### 18.5 ModelConfigImportPanel

Scan the same local agent stores for provider and model settings, review
candidates grouped by source, select them, and start an explicit import.

```text
[ ] Found 3 · 1 selected                        [Scan] [Import selected (1)]
───────────────────────────────────────────────────────────────────────────
CLAUDE CODE                                                                1
[ ] acme-gateway   4 models · api.acme.dev    [API key]
```

- The kind is independent of session import: its own scan, selection, and
  Import selected action. A session scan never starts a model-config scan, and
  the two are shown one at a time behind the switcher.
- Source grouping is the only grouping. A successful scan replaces the prior
  candidate set, clears selection, and shows every group expanded.
- Each row shows the provider name, model count, host, an API key / No API
  key badge, and the source. The raw secret never reaches the renderer.
- Import creates one `providers.create` row per selected candidate. An
  existing provider with the same normalized base URL, API style, and
  credential is skipped; different credentials at one endpoint create
  independent rows. OAuth-only source accounts are omitted from the scan.
  CC Switch is a fifth source (`~/.cc-switch/cc-switch.db`); a live tool
  file that matches a CC Switch endpoint and credential is not listed twice;
  a different credential remains visible.
- If `settings.defaultProviderId` is empty after a successful create, the
  first new provider becomes the global default.
---

## 19. ProviderStudio (Settings → Agent)

### 19.1 Purpose
Modern model-configuration surface for adding OpenAI-compatible providers,
reviewing readiness, and managing connection/default behavior without a dense
form dump. Vendor-account identity and default-model editing live in the same
surface, while model metadata remains owned by models.dev and transport
compatibility remains owned by pi-ai.

### 19.2 Anatomy

Each AI service card can be dragged from its non-interactive surface. After a
small movement threshold, the card follows the pointer and surrounding cards
animate into the proposed slot. Dragging near the list edge scrolls it. Releasing
saves the previewed order; Escape, pointer cancellation, focus loss, unmount or
catalog changes cancel the drag. Buttons and form controls retain their actions.
There is no separate drag handle. A focused card accepts Up/Down to move one visible row. Saving blocks further
moves; a failed save shows an error and restores the accepted order. Late catalog
responses cannot restore an earlier order. The default-model picker and Composer
model groups follow the persisted order. Sorting changes neither the selected
default nor provider configuration. OAuth accounts remain in their separate section.

1. **Defaults card** — a compact settings row reusing the shared
   14px/16px row geometry; the Default model label sits above the provider name
   and exact model ID, while a quiet Change action opens the picker without
   duplicating the current value. The floating listbox is anchored to that
   action rather than expanding the card in place: the surface portals to
   `document.body` as a fixed layer so the panel's overflow cannot clip it,
   groups model-level options by provider, marks the exact current entry, bounds
   its own height so many configured models scroll instead of stretching the
   card, flips above the trigger when there is no room below, and closes on
   Escape, an outside press, or the trigger scrolling out of view.
   A provider is named here the way the Composer model menu names it: an OAuth
   row uses its non-secret account label when present, so two accounts of one
   vendor do not collapse into identical group headings, summary lines, or
   option names; the search matches the account label and the vendor name.
   Global operating mode, command shell, and Enter-to-send live in the Settings
   AI destination
2. **Vendor accounts** — section title + primary Add account action and one
   single-level list panel using the same row surface as AI services; one row
   per OAuth account, including duplicate vendors, with account label, Edit,
   Test connection, and Remove actions; the default model is edited in the
   account dialog and selected from Defaults
3. **Providers head** — section title + primary Add provider action; its
   button treatment matches Add account
4. **Dialogs** — both the vendor-account edit dialog and the provider dialog
   render the same model picker component (D270): the account dialog carries the
   account label plus that picker, and the provider dialog adds the connection
   fields (name, base URL, API style, API key). In both, the picker is a
   fixed-position searchable multi-select model picker with free-form custom
   model entry and a compact configuration list. Each selected model is a
   scannable row with its ID, source, capabilities, and token limits; the row
   expands in place to a compact sheet: optional alias (hint as a title
   tooltip), context window and max output as a two-column numeric pair
   without native spinners, seven thinking-level chips, a constrained
   default-thinking select on the thinking label row, and one wrapping row
   for attachment and delegation checkboxes. The seven thinking controls use
   the canonical values as-is and are not localized. Each numeric limit is
   topped by a preset ladder of five compact chips (context window
   128k/256k/312k/500k/1M, max output 4k/8k/16k/32k/128k) in the thinking
   chips' segmented-track language: clicking a chip writes its token count
   into the input, the input stays hand-editable, and the chip matching the
   current value is highlighted; the labels use the canonical values as-is
   and are not localized. The thinking label,
   optional catalog hint, and default selector sit above one compact,
   keyboard-operable
   grouped control that spans the pane; its seven options share the width
   equally and wrap only when the pane is narrow. The first row starts
   expanded and additional rows start collapsed so large model sets do not
   become a wall of repeated forms.
5. **Provider cards** — avatar initials, badges (default / secret state), host + first model, Test / Make default / Delete

### 19.3 States
| State | Presentation |
|---|---|
| Empty | Defaults shows No default; empty panels expose their primary add actions |
| Populated | Accounts and AI services list their rows; add/edit flows open modal dialogs |
| Account editor | The account label plus the shared model picker (D270): the account's models, per-model limits, and thinking levels are all editable here, with suggestions coming from the authenticated account's entitlements when available, free-form IDs still accepted, and the picker's fixed layers not changing dialog layout or getting clipped by dialog overflow |
| Default provider | Card gets subtle accent wash + default badge; Make default hidden |
| Secret missing | Warning badge "No API key"; test may fail closed |
| Busy row | Test/update/delete actions disabled for that card |

### 19.4 Interactions
- Add provider opens a modal dialog on a full-window overlay portaled to `#pi-desktop-overlays` on the document element (it can shrink below its 1040px preferred width). Focused credential fields keep their 2px accent ring fully visible: the scrolling body reserves that gutter instead of clipping the ring. Cancel/close resets fields and dismisses the dialog
- The model picker searches and toggles multiple models without using a native
  multiple select. Its portaled menu closes on outside press, Escape, scroll,
  and resize; model selection immediately adds or removes its configuration
  row. Configuration rows stay compact until expanded; expanding one row does
  not expand or collapse any other row.
- Model rows show the published context and output limits. A generic runtime
  fallback is not shown as a published limit; Settings displays an em dash
  until models.dev publishes a value or the user pins one in Advanced.
- The two model panes remain side by side when the viewport is wide enough,
  including short wide windows; their lists scroll inside the panes. They stack
  only when the viewport is too narrow for readable columns, and their lists
  remain reachable in that layout.
- The left-pane list header carries a checkbox that selects or clears every
  currently visible row. A search filter narrows which rows "all" means;
  already-chosen bindings keep their advanced overrides. The checkbox is
  checked when every visible row is chosen, unchecked when none are, and
  indeterminate when the visible set is mixed.
- The same header has a compact Fetch list action that re-probes the service
  immediately. It stays disabled when no discoverable endpoint is ready, while
  a probe is in flight, or while saving. Idle-with-a-valid-URL (the edit
  debounce) stays enabled so the action can skip that window. Current rows
  stay on screen until the live answer replaces them.
- The right-pane header carries its own search field that filters the
  configured models as the user types. It matches the model id, its alias, and
  the catalog display name case-insensitively, so a friendly name finds the id
  it stands for. The count beside the title still reports every configured
  model; a filter that matches nothing shows its own message rather than the
  "nothing chosen yet" one. A model that is added — by checkbox, select-all, or
  hand-typed id — keeps that field only while the filter still shows it; an
  emptied list drops the filter, so a new row never arrives out of view and no
  query is stranded in a field the user can no longer clear.
- Adding a custom model validates non-empty and duplicate IDs, adds it to the
  top-level option list, selects it, and applies 128,000 context / 8,192 max
  output / no thinking defaults. Removing its selection does not delete the
  custom option.
- Model IDs and names are selectable text inside the otherwise non-selectable
  shell. A click that carries a text selection does not toggle the row
  checkbox, so drag-to-copy and click-to-toggle coexist (ADR 0192).
- The alias is a display label only: a non-empty alias names the model in the
  composer chip and the picker, while the configuration row and the transcript
  badge keep the real ID. Clearing the field restores the catalog's published
  display name.
- Save creates or updates the provider with `models: ModelBinding[]`, stores
  the secret, sets the first configured model as the legacy/default model for
  older consumers, and refreshes the list
- Test connection calls `providers.testConnection` and toasts success/failure
- Edit account saves `oauthAccountLabel`, `defaultModelId`, and the full
  `models: ModelBinding[]` with explicit thinking selections through
  `providers.update`, exactly like the provider dialog; the account's default
  model remains the head binding, and when the account is the global default,
  its model selection updates with it
- Test connection on an account resolves that account's OAuth authorization and toasts success/failure
- Optional OAuth text prompts keep Continue enabled for an empty value and
  submit the trimmed value so vendor-defined defaults remain usable; secret and
  manual-code prompts still require non-empty input
- Context, output, thinking-level, and default-thinking edits persist per model
  through `providers.create` / `providers.update`; runtime callers continue to
  use the first configured model until multi-model conversation selection is
  implemented
- Make default updates `defaultProviderId` / `defaultModelId` only

### 19.5 Accessibility
- Segmented controls expose `aria-pressed`
- The discovered-list header checkbox has a localized accessible name
  (Select all / Deselect all) and an indeterminate state when only some
  visible rows are chosen
- Enter-to-send uses `role="switch"` + `aria-checked`
- Model configuration rows expose `aria-expanded` and reference their details
  with `aria-controls`; collapsed details are removed from the tab order
- Card actions keep visible text labels; thinking select has an accessible name
- Both model-list search fields carry a localized accessible name, and the
  chosen-list one is disabled while saving or when nothing is configured
- Empty regions and account actions expose localized labels

### 19.6 MVP constraints
- OpenAI-compatible path only in the provider composer (vendor marketplace deferred)
- No raw secret redisplay after save
- No catalog browser yet; custom model id remains first-class

---

## 20. NotificationInbox (D117)

### 20.1 Purpose

Expose the bounded, host-owned history of task completion and failure events
the user did not already see in the focused current chat, without turning
transient toasts into history. The inbox is local-only and durable across app
restarts.

### 20.2 Anatomy

```text
Sidebar footer                                        Popover (360px max)
[Bell (12)]  ->  [Notifications]       [All | Unread] [Mark all read] [Clear]
                 ------------------------------------------------------------
                 [unread dot] [check] Task completed              2m
                                      Session title
                 ------------------------------------------------------------
                              [x]     Task failed                  9m
                                      Session title · ERROR_CODE
```

- Trigger: 32px Lucide `Bell` icon button at the right of the expanded sidebar
  footer, replacing the former Help shortcut. The main titlebar has no
  duplicate. A compact badge renders `1`–`99` and `99+`; its accessible label
  retains the exact count (the durable store is capped at 200).
- Popover: width `min(360px, calc(100vw - 24px))`, opens above and to the right
  of the footer, and is no taller than the available window, with one internally
  scrollable row list.
- Header: localized title, `All` / `Unread` segmented filter, Lucide
  `CheckCheck` mark-all-read button, and Lucide `Trash2` clear button. Icon-only
  actions carry localized tooltips and accessible names.
- Row: unread dot, semantic completion/failure icon, localized event label,
  snapshotted session title, optional stable failure code, and localized
  relative time. Rows are dense `--radius-sm` tiles stacked with a 2px gap
  (D297), not cards and not hairline-separated.
- Display title/body are derived at render time from `kind`, `sessionTitle`,
  and optional `errorCode`; no localized title/body string is persisted.

### 20.3 States

| State | Behavior |
|---|---|
| No unread | Bell has no badge; Mark all read is disabled |
| Unread | Badge shows count; unread rows carry dot and stronger label weight |
| All empty | Centered compact “No notifications” empty state; list actions disabled |
| Unread empty | “You're all caught up”; All filter remains available |
| Loading/refresh | Preserve current rows and filter; disable mutations until refresh settles |
| Mutation failure | Keep the existing list and announce an error toast; do not optimistically lose rows |

### 20.4 Interactions

- Bell toggles the popover. Opening does not implicitly mark anything read.
- `All` shows the newest retained rows; `Unread` filters to `readAt == null`.
- Selecting a row first calls `notification.markRead`, closes the popover, then
  activates the row's durable session (including its project when applicable)
  and scrolls the transcript to its latest content. The successful read also
  dismisses the matching task-native banner before a late activation can
  surface it again.
- Restoring/focusing the app from its taskbar or Dock while an unread terminal
  outcome's session is already visible in the chat marks that session's
  matching durable notifications read; it does not mark outcomes belonging to
  other sessions.
- The bell badge uses the store's Host-derived `unreadNotificationCount` for
  every durable task notification, matching the Dock/taskbar unread count.
  `All` shows completed and failed rows regardless of read state; `Unread`
  filters only on `readAt == null`. Both rows and count refresh from the same
  persisted Host state after app reload.
- Mark all read is idempotent and preserves rows; it dismisses every outstanding
  task-native banner. Clear deletes every inbox row, dismisses all task-native
  banners, and leaves sessions, transcripts, and turns intact. Row selection,
  Mark all read, and Clear update Host-persisted read/clear state and refresh
  both the bell and Dock/taskbar unread counts.
- `notification.changed` updates the visible list and badge only for a new
  durable id. A duplicate id, or a delayed event for an acknowledged/cleared
  row, is ignored. Opening the
  popover also refreshes the bounded list from host-core. A
  `notification.activated` event from Electron follows the same session
  activation path as a row click.
- Completion/failure enters the durable inbox unless the main window is
  visible/focused and the exact finishing session is the current chat. A
  focused background session still enters the inbox without a native banner;
  an unfocused current session enters the inbox and receives a native banner.
  Clicking the banner restores/shows and focuses the main window before
  emitting `notification.activated` for the matching session.
- Aborted turns, interactive permission/ask/Plan prompts, scheduled reminders,
  and plugin notifications do not enter this inbox. Interactive prompts may
  use the source-aware native surface while the app is focused on a different
  session.

### 20.5 Accessibility

- Popover is a labelled, non-modal `role="dialog"`; the row collection is a
  semantic list and every row is one button with a complete localized name.
- Opening focuses the first unread row, otherwise the first row, otherwise the
  `All` filter. `ArrowUp` / `ArrowDown`, `Home`, and `End` move among rows;
  `Enter` / `Space` activate the focused row.
- `Tab` follows DOM order through filters, header actions, and rows without a
  focus trap. `Escape` or outside press closes the popover; Escape restores
  focus to the bell.
- Badge changes are announced through one polite status region using the exact
  unread count. Completion/failure meaning uses icon, text, and accessible
  name, never color alone.
- Native notification accessibility and activation semantics use the platform
  API; the renderer does not recreate native banners.

### 20.6 Constraints

- The list contains all retained `task.completed` and `task.failed` records
  produced from unseen terminal agent turns. Visible-current results and
  `aborted` turns are intentionally silent. `Unread` is exactly the subset
  whose `readAt` is null; the bell and Dock/taskbar count that same subset.
- At most 200 newest rows are retained globally. There is no pagination,
  scheduled notification source, durable permission-notification source,
  preferences page, notification permission prompt, or cloud sync. Interactive
  prompt banners are transient native surfaces outside the inbox.

---

## 20A. ScheduledWorkspace

### 20A.1 Purpose

Read and operate scheduled tasks: what each task did last, what it will do next,
and the transcript of any run — without leaving the route. See
[desktop automations](../../adr/scheduled-desktop-automations.md) and issue #1291.

### 20A.2 Anatomy

A task column beside the selected task's page:

```text
TASKS (2)                     │ Nightly dependency check   [Enabled] [Run now][Edit][Pause][Delete]
● Nightly dependency check    │ LAST RUN   Failed · 2 hours ago · 1m 12s
  Daily · 09:05               │ NEXT RUN   in 21 hours · Jan 3, 2026, 9:05 AM
  Failed · 2 hours ago · 1m12s│ CADENCE    Daily · 09:05
○ PR sweep           [Disabled]│ PROJECT   ~/project  PERMISSION Auto  MODEL custom / fixture
  Manual                      │ INSTRUCTION  Summarize the dependency state…   [Show full instruction]
  Not run yet                 │ RUN HISTORY (2)
                              │  Failed    Jan 2, 2026, 12:00 AM · 1m 12s · PROVIDER_ERROR
                              │  Completed Jan 1, 2026, 12:00 AM · 42s
                              │ RUN CONTENT
                              │  Completed · Jan 1, 2026 · 42s        [Open conversation]
                              │  USER       Summarize the dependency state…
                              │  ASSISTANT  Scheduled review complete.
```

### 20A.3 States

| State | Appearance |
|---|---|
| Selected task | Accent-tinted raised tile with the shared raised shadow and a 2px accent bar on the leading edge, and one `aria-current="true"`. The tint matters in both themes: a plain raised fill is white on white in the light theme |
| Selected run | The same accent tint with the leading bar, one step lighter because the row sits inside a card |
| Running task | Warning-coloured dot in the row plus a `Running / awaiting input` badge |
| Paused task | `Disabled` chip; the row still reports its last outcome |
| Never run | `Not run yet` in the row's outcome line |
| Completed run | Success glyph, status, moment and duration |
| Failed run | Error glyph and the stable error code beside the moment |
| Running run | No duration yet; the status reads as running |
| Empty history | The history card states the task has no runs |
| No transcript | The run content card states the run stored no transcript |
| Read failure | The card reports the failure instead of showing an empty pane |

### 20A.4 Interaction

- Selecting a task moves the page; the previously selected run is released, and
  the first task is selected when none is.
- Selecting a run reads it in place through a bounded session read (60 newest
  messages, 20 000 characters per field) and moves the content card to it.
- The instruction is disclosed on demand and starts collapsed.
- Run now dispatches in the background, selects the run it admitted, and keeps
  the reader on the route.
- The conversation mode decides who owns a run's transcript: `perRun` opens a
  conversation for each run, and `reuse` continues the task's previous one while
  it still exists and still belongs to the same project.
- The task form owns the page while it is open: the task column and the task
  page are not rendered, so the draft never competes with the page it came from.
- An interval task states a count with a minute or hour unit (5 minutes to 24
  hours, stored as minutes, refused outside that range). The value rides along
  with every armed cadence, so switching between a calendar and an interval
  loses neither, and the row reports the span instead of a clock.
- Ownership is derived, so the two windows are visible: the host keeps the newest
  100 runs per task and the page reads at most 200, and a run older than either
  leaves both the task's history and its transcript's `scheduledRun` marker. See
  [data storage](../03-runtime/04-data-storage.md) §4.11.
- Open conversation is the only action that leaves for the chat route. A
  scheduled run's conversation then shows a back row in the chat top bar,
  labelled with the route and, when the row's own origin is known, the task it
  belongs to; returning restores that task and that run, and steps back through
  the navigation history when this route is directly behind the conversation.
- Above 900px the task column sticks below the titlebar band; below it the
  column stacks above the page.
- Motion: colour and chevron transitions only, disabled under
  `prefers-reduced-motion`, including the running dot's pulse.


## 20B. Conversation references

### 20B.1 Purpose

Carry another conversation into a turn without retyping it. The
`pi-desktop://session/<id>` link is the whole interaction: a reader copies it
from the conversation overflow menu and pastes it into a Composer draft (issue
#1324, option B). Copy conversation ID stays the developer-mode identifier.

### 20B.2 Anatomy

```text
Conversation overflow                    Composer draft (unsent)
┌─────────────────────────────┐          ┌──────────────────────────────────┐
│ Pin conversation            │          │ continue from                    │
│ Create branch               │          │ pi-desktop://session/ab12cd34    │
│ Copy conversation link      │          └──────────────────────────────────┘
│ Delete conversation         │
└─────────────────────────────┘          Sent user message
                                         ┌──────────────────────────────────┐
                                         │ continue from                    │
                                         │ pi-desktop://session/ab12cd34    │
                                         │ [💬 Conversation · Nightly check]│
                                         └──────────────────────────────────┘
```

### 20B.3 States

| State | Appearance |
|---|---|
| Reference attached | Chat-icon chip on the user message, named with the catalog's reference label and the referenced conversation's current title |
| Reference skipped | Nothing is attached; the link stays plaintext in the message |
| Another project | Skipped the same way: that transcript is not this turn's context |
| Self-reference | Dropped before any read, so the conversation itself is never a reference |
| Empty referenced conversation | The resolver attaches nothing and the message keeps the link |
| Chip activated | The referenced conversation becomes the active session |

### 20B.4 Interaction

- Copy conversation link writes `pi-desktop://session/<sessionId>` from the
  conversation overflow menu. The durable id is the reference; Copy
  conversation ID still exposes the bare id in developer mode.
- Sending a turn whose draft holds the link attaches a bounded excerpt of the
  referenced conversation: the 40 newest messages, 8 KB per field, 16 KB for
  the whole excerpt, newest last, and the count of earlier messages the bound
  cut. At most four links per message are resolved.
- The excerpt is stored on the message's attachment and quoted to the model as
  one `<session_reference name="…" session="…">` block, so later turns read the
  same reference and re-sending a message that still contains the link
  re-resolves it from that conversation's current content.
- Activating the chip opens the referenced conversation; the reference is a
  link, not a copy of that transcript.
- The chip names the conversation from its current title, so a rename — manual
  or the first-turn summary — follows through to every message that references
  it. The name recorded when the reference was made stays the fallback for a
  conversation this viewer no longer lists, and is the name the quoted block
  keeps for the model.
- The visible text is never rewritten: the link a reader typed stays in the
  message, and only the attached excerpt is additive.
- Boundary: only conversations of the same project are read, the current
  conversation is dropped before any read, and a link to another project, an
  unknown id, or a `remote:` identifier stays plaintext rather than becoming a
  reference. A paste cannot make the app read a transcript its reader could not
  open.
- The chip is a button with a catalog-built accessible name and a tooltip
  naming the conversation it opens; it is keyboard-activatable and leaves the
  surrounding selectable message text intact.
- `pi-desktop://` is not yet an operating-system protocol handler; opening a
  link from outside the app is a separate change (issue #1324, option A). This
  section covers the in-app reference.
## 21. Acceptance criteria (all components)

1. All components use semantic color tokens from [07-ui-design-system.md](07-ui-design-system.md) — no raw hex
2. All interactive elements have visible focus rings (2px accent, offset 2px)
3. Layout shell metrics (46px titlebar row, ~275/48 sidebar, 280 context,
   compact composer with 1–7-line draft growth) match spec
4. Chat content band defaults to 760px and is user-resizable; user plates stay compact
5. ToolCallCard shows status, args preview, result preview, duration per [01-ui-ia.md](01-ui-ia.md) §5
6. PermissionCard shows tool name, risk, args, and three action buttons per [03-permission-ux.md](03-permission-ux.md)
7. Composer: Enter sends when Enter-to-send is on; when it is off, Cmd/Ctrl+Enter
   sends and Enter inserts a newline; Shift+Enter always inserts a newline;
   empty Composer input starts at two lines and a draft grows through seven
   visible lines then scrolls, and the single
   submit slot shows Send for a non-empty draft or an idle/empty draft, and Stop
   only for a running empty draft
8. Composer model × reasoning chip shows the provider/model pair; remains
   available for next-turn configuration during a stream; links to settings
   when unconfigured
9. Command palette opens at z-index 60, traps focus, supports keyboard navigation
10. Empty states always provide an actionable next step, not just a message
11. All components have correct ARIA roles and labels
12. Responsive collapse works at 800px and 640px breakpoints
13. Toasts stack top-center with variant icon + dismiss, auto-dismiss 4s/8s, pause on hover, and announce via `role="status"`/`role="alert"` per §17
14. Session import defaults to source grouping, offers project-path grouping, collapses all groups after scan/group changes, and exposes accessible group disclosure state per §18
15. Imported project paths materialize exactly once in the durable Projects index; path-less imports remain Temporary sessions and no filesystem directory is created
15a. Model-configuration import scans the same local stores independently, never sends secrets to the renderer, skips only equivalent providers (normalized endpoint, API style, and credential), preserves different credentials at one endpoint, and does not copy OAuth/subscription logins per §18.5
16. ProviderStudio shows compact defaults, vendor-account rows with edit/test/delete actions, add/edit dialogs, and AI service cards; secrets never render raw; every action remains keyboard reachable
17. NotificationInbox exposes All/Unread views, exact unread badge semantics,
    row activation, mark-all-read and clear actions; it is keyboard-operable
    and never treats a visible-current or aborted turn as a notification
18. The work panel opens and collapses as an in-flow right column without
    changing native window bounds; its inner divider resizes the panel target
    between 244px and the live budget, and cancelled divider gestures restore the prior
    panel width (ADR 0151)
19. Expanded sidebar session titles, project/group titles, and empty-state copy
    use the 13px compact token while primary sidebar actions remain at 14px


### Native deletion beside composer file chips

Deleting text before an inline file reference must not add a blank line or move
the chip to the next line. Keep native editing and undo/redo. Before a native
deletion, record the browser's target range and existing BR nodes; after input,
remove a newly created BR only when removing that exact node makes the draft
match the requested deletion. Never trim leading newlines or normalize all BRs.
Remember proven placeholder nodes weakly so native redo cannot restore them.
Explicit line breaks, IME composition, file references, and chip deletion retain
their normal behavior. Native undo of chip deletion restores its file-reference metadata
as well as its DOM, so submission and draft caching retain the path. Deleted
reference history is local to the current draft/workspace and is cleared on send;
pasting a private-use character alone must not restore an attachment. The input owns and disposes the native event listeners.

### Dialog long-text containment

Extension prompts keep the 420px rename-dialog width. Their heading column
can shrink beside the close button, full source paths wrap within that column,
and unbroken titles, labels, confirmation text and radio options wrap. Content
taller than the viewport scrolls inside the prompt, leaving actions reachable.
Input, selection, submission and dismissal semantics remain unchanged.

Project-delete descriptions and plugin dialog headings/outcomes also wrap long
project or plugin names instead of overflowing their existing widths. Project
instructions, memory and OAuth dialogs retain their existing bounded layouts.

## 13. Plan workflow additions

### 13.1 Session summary dock tab

The session summary is one surface in two places (D654). While the chat surface
is at least 820px wide it is the inline activity rail; below that width it is the
work panel's first tab, `Activity`. The dock tab renders the same rail component
as the inline pane, so the two placements cannot drift, and it has no back link of
its own: the pinned summary card, its refresh path, the sections and their saved
order are identical in both places. The tab is fixed while docked — it cannot be
closed, moved or renamed — and the strip keeps it first. At 820px or wider the
panel hides it even while open, so the summary never appears twice; when it was
the active tab the panel falls back to the tab after it, and to the launcher page
when there is none. Closing the last detail tab leaves the panel open on the
summary (docked) or on the launcher page (not docked).

The rail also refreshes the canonical `SessionSummary` (title, Team relation) only
while it is on screen — inline, or docked with the Activity tab active — from
agent events, session and plan changes, Host restart, window focus and a timer; a
failed read keeps the last known values and shows one stale-data status line at
the top of the rail. There is no separate Overview page, no message count, no
memory row, and no renderer-side inventory of artifacts, skills or MCP: the rail's
own sections list those from recorded activity. The rail also does not restate an
approved execution's pending-roster wait: the Goal capsule above the composer and
the Goal card in the transcript carry that state, so the summary keeps the
running word instead of showing two summaries of the same wait.

### AskTool rich question layout

The question number sits beside one flexible content block. Markdown paragraphs,
lists and tables flow vertically inside it; long questions scroll within
`min(420px, 40dvh)` so answer choices and header actions remain available.
Rich tables use aligned header/body rows, with readable 8–20rem cell content
widths and horizontal scrolling confined to the question or option content.
Long paths wrap within cells rather than reducing whole columns to character
strips. Button-safe span projections retain table roles and do not introduce
live links, images, HTML or nested interactive controls. Selection, skipped
answers and submitted option-label values are unchanged.

### 13.2 Resolved AskTool summary

After a successful AskTool resolution, the transcript keeps the interactive
card's tool position and renders a compact `Question clarification` summary.
It reads structured `details.questions`, `details.answers`, and
`details.resolvedAt` from the durable tool result, preserving ordered
multi-select, custom text, and skipped answers across reload. Failed
resolution keeps the interactive card and draft.

### 13.3 Transcript display mode

Settings / General / Defaults exposes the persisted `thinkingDisplayMode`
as Detailed/Compact. There is no conversation toolbar mirror. Compact preserves
chronological progress and uses folded category summaries, including singleton
tools; Detailed retains its whole-process disclosure. Both keep errors,
approvals, AskTool summaries, Plan/Goal cards, search, copy and full detail
available. Missing preferences retain Detailed.

### 13.4 Session activity rail

The accepted right rail is a stack of sections (Goal, Plan, Todos, Team tasks, Live status, Servers,
Environment, Context, Artifacts, Skills & MCP, Changes) drawn without a stroked
frame (D297) apart from the one hairline between sections (D645). It follows the
approved canvas. A section
heading is primary ink at regular weight and reads title, chevron and, once
folded, a quiet summary (running, failed and timed-out counts, or the number of
artifacts; a Goal or Plan section that holds one item says that item's own word
instead, D650); a nested group's heading (Subagents, Team members, Background
processes, Sources) is the smaller medium-weight secondary heading and reads
title, count, chevron. Every heading is one whole-row toggle that takes
`--ds-bg-hover`. Groups sit on the page layer: no `--ds-tile` plate and no chip.
A row is one line (34px): a 16px muted glyph, the label, then a quiet status at
the far edge. The status is a spinner while the work runs, a check once it is
done, a coloured word only for a state that needs attention (failed, timed out,
degraded) and a quiet word for the rest; its accessible name always carries the
state. Command rows show a terminal glyph, and long labels have a full tooltip.
Write counts, last-change times and citation counts are not printed on the row;
they stay in its tooltip and accessible name. Row actions (open, locate, copy
path, details) overlay the row's trailing edge on hover or keyboard focus and
reserve no width. Transcript agents retain their avatar.

Todos and Team tasks are sections of their own between Plan and Live status. Todos
lists every todo the session recorded, one line each, and never truncates the
list: a finished row draws a check, the row in progress a spinner, a dropped row a
slash and anything else a circle, and the row's title and hidden text name the
state. Its heading carries the count that leaves cancelled work out (Todos 3/5).
Team tasks is a Team session's board summary: the heading carries the same count,
a Board action opens the board, and the body shows a 4px completion bar with the
count, then at most six rows chosen by the board's own rule (failed, in progress,
waiting, pending, completed, cancelled; ties keep board order). A row draws the
state glyph (work in progress spins), the numbered task, the state word and the
owning role's word, never an avatar, and opens that task. A saved section order
keeps both where the person put them; an order that never saw them puts them right
after Plan.

A session with sub-agents carries View panorama at the trailing edge of its
sub-agents heading: a Team session opens the Team's panorama, and any other
session opens a sub-agent panorama tab, which draws the session at the root with
each delegation below it. The entry is absent when the session delegated nothing.

An empty group or section is left out. Goal, Plan, Todos, Team tasks, Live status, Servers, Artifacts
and Skills & MCP each appear only when they hold rows or a notice that has something
to say (a notice that only says data is still loading never opens an empty
group); a rail with nothing else to list keeps Live status with one hint line
(the workspace sections below do not count as content for it, a server does). Outputs
are listed directly under Artifacts, Sources fold by default, every other group
starts open, and the suggestion list opens explicitly. A folded section shows its
summary. Disclosure choices persist per session and group across session
switches and renderer reloads. A newly active or failed record/status transition
opens its group; an explicit collapse stays respected until a new attention
event. Each section that lists transcript-derived rows (Live status, Artifacts)
states the loaded message range with its load-earlier and return-to-latest actions
while only part of the transcript is loaded.

Overview agent rows show the name over a truncated task summary, with the status
(unprefixed) and the elapsed time as a clock at the far edge (`02:14`, or `1:02:14`
from an hour on, D650); the tooltip and the accessible name keep the spoken
duration (`2m 14s`). Transcript agent rows retain their existing presentation,
duration included. Background titles use literal
script/tool names and recognized ports, never shell execution; tooltips preserve
the full command. Terminal processes are grouped under Ended N with a Clear
action. Clear only hides those records for the renderer lifetime, including
session switches; Host history/logs and running jobs are unchanged. Reload
restores the recorded history. Tool timeout uses warning/clock styling distinct
from failed/error styling.

Goal plan rows show the authoritative completed/total count with a progress bar,
the report state (pending, generating, blocked, ready, fallback, failed or
unavailable) and, only when the execution needs a word (pending, failed, blocked,
interrupted), its state; a Goal that simply runs shows no state word. The bar
and the report badge sit 6px below the row, so the row's hover tile never
touches the badge.
Overview and the Composer Goal capsule share one session/execution-scoped Host
reader. A blocked row shows Goal title · Goal blocked with semantic warning
styling and opens its held state. Missing counts are unavailable, not fabricated zeroes; historical fallback reports
stay explicitly degraded. The title opens the existing Goal artifact; the report
badge opens that execution's report in its owning session. Late/cross-session
reads and older progress revisions cannot overwrite current state. The reader
unsubscribes when its final visible consumer leaves and refreshes on Host restart
or focus. Collapsing Plans keeps its Goal observers mounted so a new report
failure can reopen the group. Hidden/uninitialized readers do not erase known
attention state; the same recorded failure after remount does not undo a manual
collapse. A ready completed report hides the capsule but remains in Overview.

Only the actual chat surface width places the summary, and the 264px rail counts
inside it (D654). At 820px or wider the rail sits beside the transcript whether or
not the work panel is open; below that width, with the panel closed, the chat shows
one Activity button that opens the panel on the Activity tab, and with the panel
open the rail is that tab. The rail lives inside the chat surface, so moving it
never changes the width it was measured against and no hysteresis is needed. A
chat with no session, or a route that is not on screen, shows none of the three.
It never overlays the transcript or composer, and there is no extra width
reservation when the panel is open. The titlebar reading inset remains after the
display switch is removed.

Plans retain their existing shared projection. Recorded delegations, successful
Write/Edit records, attachments and captured HTTP(S) sources use the Host's
[complete canonical session projection](../03-runtime/session-activity-projection.md),
independent of the renderer transcript window. Navigation captures the owning
session. Team and aggregate loading/errors remain observable.

Background rows come from the Host registry, not historical Bash success or
shell `&`. Clicking opens command, working directory, bounded stdout/stderr,
status, errors and stop/refresh actions. Stop is available only for actual active
jobs. Host restart/focus refreshes open details and cannot let an old stop
response overwrite interrupted state. Starting a job is an approved Bash call
with `run_in_background: true`; there is no bypassing manual launch path.

Servers (D647) lists the background processes that announced a local web address.
A process that is running or stopping and whose Host row carries `address` (the
loopback origin the Host read from its output, see the
[address contract](../03-runtime/06-host-rpc-protocol.md)) is a server whatever
its kind, an ordinary command or a Team service: it is listed once, here, and not
under Live status. A process that announced no address stays in Live status, and a
server that ended is listed with Live status's ended processes. The renderer
re-checks the origin (`http` or `https`, host `localhost`, `127.x.y.z` or `[::1]`,
an explicit port) and treats anything else as no address, so a forged or
malformed value never becomes a link. A row is one line (34px): the server glyph,
the name (the script or tool name without the port the address already shows; the
full command and working directory are in its tooltip), the address in muted 12px
text (`localhost:3000`) and, at the far edge, a stop square without a stroke (24px
by 28px and flush with the row's edge like the grip, a 10px square glyph with 2px
corners in the text colour, `--ds-bg-active` under the pointer). The name opens the
process details described above, which show under the server rows (those of any other
process stay under Background processes, so opening a server's details never adds an
empty Live status section); the address opens the page in the work panel's
browser tab, the same destination Sources use, at the server's own origin; Stop
calls the existing background-process stop that the details use. One stop per
process runs at a time: from the click until the Host answers, or its status reads
stopping, the square is replaced by the stopping spinner and a second click does
nothing; a rejected stop gives the square back and says so once in an error toast
naming the server; an answer that arrives after the pane closed reaches nothing.
Without handlers a read-only rail shows the address as text and draws no stop.
Folded, the section shows how many servers are running. The address exists only
while the process runs and is never stored, so an ended, interrupted or restored
row has none.

Quick Notes is not exposed in the activity rail or narrow work-panel fallback.
Its editor and renderer draft lifecycle have been removed; retained Host data
and storage contracts preserve previously saved notes without loading or saving
them from the current interface. The Skills & MCP heading is a section heading
like the others, including hover/focus. Its suggestion action is a borderless text
action (sparkle glyph and the suggestion count, or the extract label while there
are none) opening an anchored suggestion dialog; the section stays so that action
stays reachable, but it alone does not count as content for the empty-rail hint.
With nothing to list it shows no hint paragraph of its own (the dialog keeps its
empty state).
The Overview starts with Needs attention when the owning session has pending
permission/plan approvals, failed activities, timed-out processes or failed/
fallback Goal reports or blocked Goal holds. `task.failed` notifications carrying
`error_code = GOAL_BLOCKED` say Goal blocked, needs attention; no task-completed
notification is produced by a blocked settlement. Each entry opens the relevant group and reveals its target,
including rows past the five-item preview and folded terminal process records.
Generated activity entries scroll/focus their visible row; approval entries return
to the latest transcript and focus the pending approval, without answering it.
Report entries open the owning Goal report without stealing focus back from the
report destination. Target focus follows actual nested disclosure DOM updates,
not a guessed delay.

The rail is a stack of sections separated by one 0.5px hairline (D645): Goal,
Plan, Live status (delegated agents, team members and processes), Servers,
Environment, Context, Artifacts (outputs and sources), Skills & MCP and Changes. A recorded
Goal is listed only under Goal and a plan only under Plan; a section or group
without rows is left out and a rail with nothing else to show keeps Live status
with one hint line. Team members use a distinct
group with recorded role labels; its loading/error state is not mixed into
delegated agents.

Folded, a Goal section that holds exactly one Goal says that Goal's state after its
chevron (D650): the failed-report word in the failure colour, Completed in the
success colour once every step is done or the execution has settled as completed,
otherwise `done/total` steps. A Plan section that holds exactly one plan says that
plan's status. With several items, or while a Goal's steps are not yet known, the
heading keeps its running, failed and timed-out counts. The Goal row and its folded
heading read one shared rule, so they never disagree.

The workspace sections show, read-only, what the composer, the Review tab and the
Extensions page already know (D646); changing any of it stays where it was. Each
appears only when its data exists, and only the visible pane reads it:

- Environment: the session's project (its name over its path, the full path in the
  tooltip) and below it the git branch. A path under the person's home folder is
  written from `~` and keeps its last two folders (`~/Code/PI-Desktop`,
  `~/…/Work/PI-Desktop`); any other path is shortened to its last two folders
  (`…/apps/PI-Desktop`). Home is recognised by layout (`/Users/<name>`,
  `/home/<name>`, `<drive>:\Users\<name>`, never a shared folder such as Shared or
  Public) because the renderer has no home-directory API (D650). Project and branch
  come from the Host-owned git snapshot that the composer's workspace menu reads
  (`useComposerWorkspaceGit`). A snapshot of another project is dropped, so a
  session or project switch never shows another project's branch, and a branch
  switched from the composer's menu is read again. A session without a project,
  or a folder outside git, has no Environment section. Folded, it shows the
  project's name.
- Context: the newest usage-bearing request, derived by the composer inspector's
  own functions and framed by the same used/remaining preference
  (`settings.contextUsageDisplay`): the headline (label and percentage, warning
  at 25% or less remaining and critical at 10% or less, the one rule the
  composer's usage entry shares; in the used framing the label is the rail's own Used,
  已使用 in Simplified Chinese, and the remaining framing keeps the composer's
  word, D650), `~used / window`, one bar split into system, tools
  and messages by the newest request's breakdown (a single used segment until the
  breakdown is known) and a legend row for each part and for the free space, each
  led by an 8px square swatch with a 2px corner (`--radius-4xs`). Chinese locales
  write token counts in 万 (萬 in Traditional Chinese) with at most one decimal
  (`~4万 / 20万`, `1.2万`) and counts under ten thousand in full; every other
  locale keeps the composer's K/M form (D650). The
  breakdown is subscribed to only while the section is open and the pane is
  visible. A Details link opens the context dashboard by the same placement rule
  as the composer inspector's dashboard link (dialog or work-panel tab). The rail
  never manages usage: compaction and the display preference stay in the
  composer. Folded, it shows the label and percentage.
- Changes: the number of recorded changes and the added and removed lines that
  the Review tab lists, summarised by the same functions, with a link that opens
  that tab and reads Review (审查 in Simplified Chinese and 審查 in Traditional
  Chinese, where the tab keeps its own name, D650). The heading cannot fold, and the section is left out while
  nothing is recorded.
- Skills & MCP: every MCP server whose tools the session recorded is one row (in
  the order its tools were first used) carrying its live state at the far edge: a
  quiet Connected when ready, a spinner while connecting (the list is read again
  every two seconds, at most twenty times, until none is connecting), a
  warning-coloured Sign-in needed when an HTTP server asks for authorization and
  sends no `Authorization` header of its own, a failure word in the failure
  colour, and a quiet Idle otherwise; the tooltip adds the server's message. A tool
  whose server is no longer configured, or any tool while the server list cannot
  be read, keeps a row of its own without a state, and skills carry none. Server
  rows wait for the first read so a raw tool name never flashes before it folds
  into its server. A failed server that is not waiting for a sign-in, and so one
  a retry could help, offers Reconnect in the failure word's place: a borderless
  warning-coloured word whose accessible name carries the server and the failure
  ("Reconnect Kaneo (connection failed)"; the failure also stays in the tooltip).
  It calls the existing `testMcpServer` that the Extensions page's Test connection
  uses, at the server's own level and, for a project server, its project: a forced
  handshake that rebuilds the workspace's user-MCP runtime, not a plain retry. The
  row reads as connecting (a spinner, nothing to click) until the Host answers and
  then takes the answer as its state; one request per server and project runs at a
  time, so a second click is ignored; an answer that arrives after the pane left
  that project, or closed, is dropped; and a server that is still down, or a
  request the Host could not take, says so once in an error toast that names the
  server, in the Extensions page's own wording. A server that needs sign-in is not
  offered Reconnect: signing in stays on the Extensions page.

Each section heading ends in a drag grip. Dragging it with a pointer, or pressing
Arrow Up/Arrow Down on the focused grip, moves the section; Escape, a cancelled
pointer or losing the window restores the order the drag started from. The moved
section's grip keeps focus and a polite live region announces its name and
position. While the order differs from the default, Reset order restores it and
returns focus to the first grip. The order is one per-device renderer preference
(`localStorage` key `pi-desktop:activity-section-order:v1`) shared by every
session's rail: unknown or repeated ids are dropped, a section the saved order
does not know lands after its default predecessor, and a section that is not
currently shown keeps its slot. A storage that cannot be read or written leaves
the order in force for the running window and logs only the error name. No Host,
IPC or protocol state is involved.

The pinned session summary (D649) is the one thing above the sections, and it is
not a section: the first child of the rail, above the Needs attention block, with
no grip, no place in the saved section order, no heading to fold and no hairline
of its own. It is a plate (`--ds-bg-hover`, no stroke) holding, on one line, a
sparkle glyph, "Updated YYYY-MM-DD HH:mm" (local time, a `<time>` element carrying
the ISO stamp) and a refresh control, and below that the paragraph the model
wrote, as a text node, clamped to four lines. Expand and Collapse is drawn only
while the text is cut off or open; it is a button that carries `aria-expanded`
and controls the paragraph, and the measurement follows resizes of the pane. The
refresh control, named "Regenerate session summary", forces an update: while one
runs it shows a spinner, the card is `aria-busy`, and the control stays
focusable but inert (`aria-disabled`) so pressing it never drops keyboard focus.

The card exists only while there is a summary to show. It is absent for a
session with no summary yet (the first is written after the next turn ends and
appears when it is ready, with no placeholder), for a summary the session was
rewound past, for a Team member, native or remote session, with an older Host,
and while the Session summary setting is off (a stored summary is kept). Only a
visible rail pane reads or asks. It reads the stored summary when it becomes
visible and asks for a new one when a turn of the shown session ends (`running`
going from true to false), the Host reports at least two messages since the
stored summary and the last attempt is over a minute old. Opening or switching
to a session never calls a model. An answer for another session, a closed pane or
a setting that has since been switched off reaches nothing; a lower revision
never replaces a newer one (another window may have written first, and its note
is what shows); and one request per session runs at a time, so a second press or
turn end joins it. A failed refresh the person asked for says so once in an
error toast; an automatic one stays quiet and keeps the previous text. The text
is model output and is never rendered as HTML or Markdown. The model, the input
budget, the limits and the storage are in
[ADR session-activity-session-summary](../../adr/session-activity-session-summary.md).

Each recorded-activity group uses full Host totals after all revision-consistent
summary pages have loaded. The complete projection is read only while visible,
refreshes after canonical writes and Host restart, and preserves a known full
snapshot on transient errors with an explicit retry. Unsupported Hosts and
initial read failures explicitly mark the loaded-message fallback; only that
fallback uses Only loaded messages, Load earlier and Return to latest notices.
A Host summary limit has a separate notice and is not presented as repairable
by loading earlier renderer messages.

Successful Write/Edit records for the same literal path form one output, grouped
by directory; its tooltip and accessible name carry the write count and the
latest recorded change time/message. Exact
literal paths are preserved without guessing filesystem aliases or case rules.
Additions/deletions appear only when every operation has a matching, complete
Host ReviewChange; binary/truncated, unknown or legacy replacement snippets do
not produce fabricated line totals. Attachments/artifacts sharing a displayed
path do not duplicate its row. Open, locate in transcript and copy path are
independent sibling actions with project/session-owned navigation. Sources are
grouped by safe HTTP(S) hostname; the tooltip and accessible name carry the
captured citation occurrences across the complete canonical transcript, and the
first safe URL remains the opening destination. Loaded-window fallback states preserve the previous evidence rules.

Activity lists initially display five records and provide Show all/Show less.
Expanding for an attention target does not prevent a subsequent manual collapse.
Tail actions overlay the row on hover or keyboard focus, and whenever one of
them holds focus, and remain visible on coarse pointers. Empty groups are left
out rather than explaining themselves; only a rail with nothing at all keeps one
hint line saying that subagents and background processes appear in Live status
as they make progress.
Skill suggestions remain manually generated, show their recorded task-evidence reason as
Why recommended (older suggestions explicitly mark a missing reason), and expose one-click Ignore beside the inline name. Ignore
persists only the existing source-specific renderer preference and keeps failures
visible; it does not install or remove a Skill. Long reference lists also use the
five-row preview.

See [the session activity ADR](../../adr/session-activity-rail-and-managed-background-processes.md).

### Mandatory Expert Team behavior

Selecting Expert Team requires proposed experts and actual delegation, even for
small tasks. Plan research dispatches automatically. Agent execution uses the
existing expert roster review with confirm/launch and cancel. There is no Lead-only confirmation card or opt-out proposal in Team
mode. Standard profile remains the separate single-agent experience. Historical
solo reasons may remain visible as records and never become execution permission.

Expert Team Plan research runs automatically; it does not display a pending
research-roster approval card or stop at a textual staffing proposal. Progress,
actual experts and their findings remain visible. The existing final Plan
approval card and Agent execution roster confirmation are preserved. Automatic
launch audits are history, not user consent.

A current active local Team Lead in Agent mode or an active approved Plan/Goal
execution with a new nonempty pending user-confirmed execution roster automatically opens the existing aggregate Team panel, even
when the Activity tab, a file, panorama or a closed work panel was selected. Automatic
planning audits never display launch approval controls. Unrelated snapshot updates
do not repeatedly steal focus; background, member, unapproved Plan/Goal research
and nonlocal sessions cannot open another session's panel. The displayed contract
mode remains Plan/Goal during approved execution; it is not the runtime mode.
Both automatic reveal and the aggregate review card use the active execution
checkpoint rather than requiring the displayed session mode to be Agent.

The Team snapshot exposes a pending review only while its leadTurnId matches the
current Host-owned strategy scope. A completed Lead turn can still await valid
confirmation; superseded pending reviews stay readable by ID but cannot reopen
the current UI. Existing Team activity revisions refresh the shared reader.

An approved Team Plan/Goal execution stays running while its execution roster
awaits confirmation. Transcript activity, the Goal progress capsule and Overview
display waiting for team
confirmation instead of processing/preparing/running, with a transcript action
that reopens the existing roster review after navigating away. This does not
clear the running execution or authorize experts. The review UI must not imply that the execution already
completed or require a new user request to continue. Confirm resumes the same
execution and Cancel interrupts it without a completed Goal report. Expert
updates and Goal progress remain attached to the original approved execution.

### Progress source clarity (2026-10-08)

Goal execution progress and the session Todo checklist are independent Host
resources and their counts must not be merged. The Goal ring/count is inline
with its title in one shared Button disclosure, labeled Goal progress, with
expanded state and a labeled Goal task list. There is no detached centered
progress capsule. At narrow widths the title wraps onto a second row. The
Overview section explicitly says Session checklist and keeps its independent
inline ordered list. Both lists retain live updates and existing recovery/lifecycle
semantics; this presentation supersedes the earlier centered-capsule geometry.

The Goal disclosure is the first normal-flow child of the chat input card,
above the editor and toolbar. It has no separate card border, corner radius,
background or external gap; one bottom divider separates it from the editor.
The header exposes one visible, live status: loading progress during its first
read, the execution phase with an indeterminate indicator after a successful
read without a snapshot, or the recorded count and execution phase once items
exist. Missing progress never fabricates 0/0 or a percentage. Pending expert
review overrides ordinary progress presentation; read failures stay visible.
True counts remain announced without duplicating the visible state label.
Disclosure, terminal report removal and session isolation retain their current
behavior. Scheduled instruction cards do not mount this Goal disclosure and
keep their existing shell appearance.

Expanded Goal progress leads with the execution's recorded item checklist.
Each row shows the full wrapping item label and an explicit localized status
(pending, in progress, completed or failed); color alone is not the status.
The original Goal description remains available in a secondary, initially
collapsed disclosure after the checklist. Loading, unavailable and unreported
progress have explicit empty states and never substitute the description for
completion evidence. A completed item count does not change the authoritative
execution phase or imply that the final result has been accepted.

### Expert Team settings and reference-aligned Overview (2026-10-08)

Settings exposes an Expert Team destination under Agent configuration. The page
uses user/project scope tabs and six built-in role cards. Each role edits an
optional configured provider/model pair, supported thinking level, assignable
tool subset, and additional instructions. Reset restores inheritance for the
selected scope. Missing/unavailable routes and save conflicts remain visible.
Saved settings affect newly declared preset-bound experts; existing members and
confirmed reviews retain their snapshots.

Team Overview presents numbered tasks in creation order with state glyphs and
owner portrait/role/name below each title. Links open the actual task, board or
Team panorama. The existing session checklist stays in Overview. Artifacts
separate real Spec files, successful Write/Edit paths in the loaded transcript,
and user attachments. This recorded-change list is not a complete Git diff;
unknown line statistics are omitted. Skills/Memory/MCP reference tabs show only
recorded session usage; configured resources do not imply use. Memory without
an authenticated usage record has an explicit empty state.

Team panorama presents one card per actual task, including repeated owners,
and tiers/curved edges follow recorded task dependencies. Lead remains at top.
No synthetic workflow dependencies or fabricated success are introduced.
Pixel portraits, state footers, dotted background and zoom/fit/reset controls
follow the supplied visual reference. Ordinary subagent panorama retains its
existing layout. Live state, stale/error feedback, navigation and per-scope
viewport restoration remain intact.

### Composer metadata and compact agent rows

The workspace strip above the input card shows the current session's project, local/remote host, and known local Git branch; during a run it folds to the branch. Unavailable project/branch metadata is omitted; remote sessions never borrow a local branch. A detached HEAD is named by its short commit (`Detached HEAD · abc1234`), and `No branch` appears only when neither a branch nor a commit is known. Model menus list all models without a search field. The usage entry closes the workspace strip at its right end: the context ring with its Used/Remaining label and percentage, then the session token total after a `·` once the host reports it. Rounds, steps, tokens and cache hit are session totals aggregated by the host from the turn ledger (`session.usageTotals`); the renderer never sums them from the loaded transcript page, and an unavailable host renders an em dash rather than a partial total. The ring keeps describing the newest request and honors the display preference. Clicking the entry opens the context popover: the header reads `Context used N%` with `~used / window`, then a segmented occupancy bar and a fixed three-row legend (system prompt, tool definitions, conversation) whose shares are scaled onto the provider-reported occupancy while each row prints its own estimate; without diagnostics the bar falls back to a single fill. The turn total and generation speed sit side by side, followed by a labelled Session block (rounds · steps, then tokens · cache hit); provider detail, tool summary, and the dashboard entry and compaction controls, side by side, remain in that popover. Subagent entries use transparent gradient-avatar rows with name, task, localized status and measured elapsed time; clicking a row opens read-only details, with no panorama entry. Validate model keyboard selection, workspace metadata, context details and agent navigation in the isolated composer/transcript fixtures, including narrow layouts.

### Recorded outputs, delegate details and project Skill suggestions

Output rows display file basenames with a file-type icon plate and a full-path tooltip. They retain existing file navigation, omit status badges and use the current neutral theme. Delegate details show the recorded agent identity/state, bounded expandable task prompts, and collapsed contiguous thinking/tool groups with real counts. Follow-up turns, Markdown, search and scroll remain available; delegate errors/reviews have no Continue, dismiss or rollback mutation controls.

Self-evolution suggestions are generated only through an explicit action in an idle, local, writable project conversation. The normal session send workflow requests evidence-based reusable lessons as a bounded `skill-suggestions` JSON fence. New drafts include a bounded `reason` string separate from the use-case description; the parser accepts older name/description/body-only records without inventing a reason. Only settled top-level assistant responses are accepted; malformed, oversized, nested and untrusted-role blocks do not become suggestions. Suggestions remain transcript-backed across reloads. Each draft opens the existing Skill editor for review before using `skills.create` at the captured owning project path; it is disabled by default, may be enabled by the reviewer, and never overwrites an existing skill. No project, partial loaded history, running/queued execution, approvals, imported/remote/read-only conversations and Team members disable generation/creation. Session/project changes close the editor and prevent stale saves. Generation uses the configured model when the user explicitly requests it; no background generation occurs.

Acceptance covers file names/navigation, delegate prompt/group disclosure and absence of mutation actions, generation through the real send workflow, review edits, duplicate-save locking, failed-save draft preservation, late generation/save during session switches, parser validation and isolated Host project-Skill creation/list/read/no-overwrite. The reference pinned card is a progress-summary example; it does not imply automatic memory generation. Quick Notes is not exposed in the current UI; previously stored data is retained.

### Skills and MCP sidebar with suggestion dialog

The sidebar uses a flat Skills & MCP heading and a title-only icon list of recorded Skill/MCP references plus pending suggestions. References are removed from the separate Sources list; web sources remain there. Same-kind/name references are deduplicated, and a pending same-name Skill uses one row. The pending count is a compact rectangular action opening an opaque, viewport-bounded anchored dialog headed Self-evolution suggestions. Rows show a name and a two-line description; hover, keyboard focus and touch reveal Create/Ignore actions. Create opens the existing project Skill review editor before saving. Ignore hides only that recorded suggestion in the sidebar/count/dialog. The
sidebar folds an MCP server's tools into one row that carries the server's
connection state (D646).

Ignore preferences are renderer-owned UI preferences under an independent version-1 key, identified by owning session, source message, name and content fingerprint. They survive remount/reload, do not alter task messages or Skill files, and keep only the latest 200 identities. A regenerated source or revised content is independent. Invalid/unavailable storage is visible and failed writes do not remove a row. Escape/outside pointer closes the dialog; Escape returns focus to its count; changing sessions closes it without opening another owner's editor.

Validate count-to-dialog, keyboard/hover actions, project review/save, Ignore/count/list updates, remount persistence, session/content isolation, recorded references and viewport bounds. Preview examples are synthetic.

### Composer workspace menus (Plus)

The workspace strip above the input card exposes three anchored menus, folded to the branch menu during a run, retaining the existing neutral
color tokens and opaque popover surface. Project search matches names and paths;
the current project is checked. Selecting another project or no workspace uses
the existing `newSession` navigation workflow. It never rebinds a populated
conversation. New workspace opens the existing project dialog; Connect SSH opens
Remote Hosts settings without automatically connecting or installing anything.

Local / Worktree describes the actual Git checkout, not the agent/chat/plan
session mode. New Worktree creates a managed linked checkout from committed HEAD,
then opens a session whose `projectPath` is that directory. Source changes stay
in the original checkout. Existing app-managed worktrees can be reopened; Local
returns to the repository's primary checkout. Neither action deletes worktrees
or old sessions. Native/imported, remote and team-member sessions cannot mutate
local checkout state through these controls.

The branch picker searches local branches, checks the actual current branch,
and supports create-and-switch. Dirty checkouts, running tasks, occupied branches,
uncommitted HEADs and stale checkout identities block branch changes. Errors are
visible in the menu. Operation results cannot navigate or overwrite metadata in a
different owning session. Arrow keys, Enter and Escape preserve text editing,
focus return and narrow viewport reachability.

The three menus share one row language (PI-UI-1126, D652). A trigger ends in a
chevron that turns over while its menu is open. While a task runs in the project,
the location and branch triggers show a lock in its place, and their menus open
with a banner that says why nothing can be used, instead of greying the rows out
without a reason; a running task takes the banner before a dirty checkout does,
and a branch held by another checkout carries an *In use* tag only while the list
could otherwise change. Rows are 32px, or 44px with a second line. A project row
is its name over the folder that holds it, with the home folder written `~` and
the path clipped at its start so the folder next to the project stays visible; a
project at the filesystem root has no second line, and the row's accessible name
is the project. The Local and Worktree rows each carry a one-line description. The
current row carries a check and a medium-weight name, never a fill; hover and
keyboard highlight are the only fill, and an inert row reads as unavailable by
ink, not by half opacity. The new-worktree and new-branch views have a back arrow
with the view's title, a labelled field with its hint always visible, and one
compact, right-aligned primary action.

Nested projects retain their relative subdirectory when entering another checkout
or returning to Local. If the corresponding directory is unavailable, navigation
reports failure and keeps the original session; it does not widen the execution
root to the whole repository. A newly created worktree is retained for recovery.

### Team expert success notification exception (WP7)

Ordinary successful Team expert turns no longer create independent Host
`task.completed` notifications. The inbox, bell/Dock/taskbar counts and native
terminal popup therefore omit those new successes consistently; no renderer-only
filter hides a durable row. Expert failure, pending ask/approval, Lead results,
Goal terminal state and non-Team notifications retain their existing paths.
This is based on real Host membership, never an expert-looking title. Existing
historical inbox rows are not deleted. Team reports, turn/phase and transcript
results remain accessible through their normal Team/session views.

## PI-UI-1117 — visible surface pass (2026-11-16)

Renderer styles only; no interaction, contract or i18n change. This block
supersedes the descriptions quoted below.

- **Transcript rhythm.** The hover action toolbar no longer reserves layout
  height: `.message-actions` is absolutely positioned at the foot of
  `.message-col` and paints into the next row's leading padding
  (`.message-row` padding `12px 0`, assistant top padding `12px`,
  `overflow-clip-margin: 16px`, action band 24px). The toolbar is still hidden
  by default and revealed on hover/focus; what changes is that a transcript
  reads as one continuous flow instead of turns separated by a 26px invisible
  band: the 24px band now fits exactly in the 24px gap between rows. Only
  consecutive rows share that gap: the last row of a turn keeps its band in
  flow, because the runtime status lane or a decision card follows it (the
  transcript-status E2E pins that 52px wait gap).
- **Composer card.** `.composer-top-strip` is the header band of the input
  card, not a narrower tab tucked under it: full shell width
  (`margin: 0 0 -12px`), a `color-mix(in oklab, var(--ds-bg-composer) 96%,
  var(--ds-text-primary))` tonal step, inset hairline paint on its top and
  sides so it adds no geometry of its own, and
  `.composer-stack:has(> .composer-top-strip) > .composer-shell` clears its
  top stroke and top radius so the two surfaces read as one card.
- **Settings grouped cards.** A `.settings-panel` whose children are only
  `.settings-row` keeps a single `--ds-tile` plate; rows sit flat inside it
  (`padding: 12px 16px`, no fill or radius of their own) and consecutive rows
  are divided by an inset `--ds-border-subtle` hairline; the first and last
  row carry the plate's `--radius-lg` corners. This supersedes D296's
  row-per-tile rhythm for these panels only (the plugins index keeps D296).
  The hairline partitions rows inside one card, so D297's stroke-free rule
  for page-level surfaces still holds.
- **Onboarding checklist.** `.home-onboarding-checklist` clears its stroke
  colour and fills with `--ds-tile` while keeping its geometry: a card is a
  tonal plate, not an outline on a fill identical to the page (D297, §6.4).
