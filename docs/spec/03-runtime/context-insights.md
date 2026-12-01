# Context Insights

## User surfaces

Context Insights ports the context-observation workflows of
[dsh-context](https://github.com/bowenliang123/dsh-context), using native
PI-Desktop data and UI. The plugin-first assessment is recorded in
[the ADR](../../adr/context-insights-native-port.md).

- The sidebar's Context Insights destination shows usage KPIs, a daily usage
  chart, a 12-week activity heatmap and a searchable/filterable sortable session table.
- The session-owned Work Panel offers Context alongside existing native and
  plugin tools. The Composer usage inspector links to the same dashboard.
- `/context` opens a dialog for the active session, or the overview from home.
  Opening or refreshing an inspection never submits a user turn or model call.
- Session views use validated device-local preferences for trend controls and
  panel/dialog placement. They remain independent of provider configuration and
  context-management settings; there is no separate defaults panel.

## Data contract and authority

`packages/shared/src/context-insights.ts` owns the exported version-1 contract.
`contextInsightsGet` is a sender-validated, read-only IPC operation for a
Desktop session. `sessionId` is required; `includeContent: false` strips large
contents for overview reads; `requestId` restricts a selected-content read.
Unknown/deleted sessions fail through the existing error contract. Native Pi
and remote sessions must not be presented as captured local Desktop sessions.

The runtime captures the logical Pi system prompt, model-facing tool schemas
and message entries for each provider request. When an adapter exposes its
`onPayload` callback, a separately labelled provider payload is captured after
existing extension transformations. `captureSource` and `contentRevision`
identify this distinction; category estimates never claim to be wire-byte
composition. Opaque plugin-owned adapters without this callback remain
explicitly Pi-context-only. It records request
identity, turn/step, model/provider, mode, model window, start/settlement times,
status and reported usage where available. Capture never changes the context,
model options, provider headers, cancellation signal or tool execution.

Seven content categories are exposed: system, tools, user, injected, skill,
assistant and tool result. Content is plain text/JSON rendered safely; images
carry metadata without binary payloads. Header credentials are never collected. Provider-payload authentication fields
and Gemini/Anthropic/OpenAI/Bedrock image binary representations are replaced
with redaction or metadata. The wire payload shares the request content budget.
Runtime usage-calibrated prompt estimates and uncalibrated content estimates
are distinct quantities, so the category sum is not asserted to equal actual
provider usage or calibrated occupancy.

The Host owns durable diagnostics under the existing persistence boundary.
Retention is bounded to 40 requests, 160 events, 120,000 captured characters
per request and 1,200,000 per session. Whole requests are retired when the total
budget is exceeded. Dropped request/event counts and per-entry/content truncation
flags are visible. Metadata omission is distinct from capture truncation.
Deleting a session retires its diagnostics; reads and late writes cannot recreate
a deleted session. Restart preserves retained captures without changing schema
or replaying interrupted provider requests.

The existing Host usage history remains billing authority independently of
diagnostic retention. Overview KPIs and the usage chart read that history only;
the session table's context, composition, requests and cost identify their
retained-diagnostic coverage. Missing usage, cost, timing and window metadata are
unknown, not synthetic zero reports.

## Inspection behavior

The session dashboard leads with context occupancy, estimated composition,
request trend, current-request facts and retained session totals. Token counts
use locale-independent K/M notation; reported and estimated quantities carry
separate labels and unknown values remain unknown rather than zero. Conditional
notices explain missing actual usage, truncation, omission and retention;
persistent methodology lives in an expandable data-notes section.

A single request bar replaces the request selector, trend pin toggle and
return-to-latest control. Previous/next steps, click-to-pin and hover preview all
use the same captured identities; preview takes precedence over a pin, and a pin
takes precedence over the latest request. Pinning binds a durable request
identity. Step/turn selection and total/signed-delta trends use captured requests.
Content is loaded on demand; content revisions invalidate older hydration. Post-persistence
acknowledgements trigger visible reads, so settlement cannot be missed because
an earlier runtime event arrived before its write. Stale replies from previous sessions or selections cannot
replace the current view. Missing/retired captures have an explicit state.

The context browser groups collapsible content by category, supports search,
tool sorting and assistant-kind filtering, and offers safe raw/Markdown reading.
The composition shows estimated content alongside runtime occupancy and
provider-reported prompt/output/cache figures. Captured changes distinguish
compaction, pruning, model, mode and injection facts; events are never fabricated
merely to populate a chart. Original context-management behavior is preserved.

The Work Panel exposes Composition, Content and Activity tabs. All three views
stay mounted while inactive tabs are hidden, preserving filters and loaded
content. The dialog shows composition and content side by side with activity
below. A header control moves the same session dashboard between these surfaces
without changing the persisted placement format.

File activity and a single Agents section share the Activity view. Subagents
offer context inspection and their existing external-open action; team sessions
exclude the current session and open through ordinary session selection. File
activity and agent relationships use recorded PI tools/delegations and existing
session/team ownership. Refresh reloads both the diagnostic snapshot and file
activity. Paths open through the existing Work Panel file boundary. Request
metadata is not authority to read arbitrary filesystem content.
Operation/timing statistics identify retained/transcript coverage.

The overview range is 7 days, 30 days or All. A single day is entered from a
heatmap cell, a chart bar or Pick a day, and shows as a clearable chip that returns
to the previous range.

Overview KPIs read usage history only: total, input, output, cache hit rate =
cacheRead / (input + cacheRead), and turns. Cost is not charted.

One usage chart stacks input, cache read and output: daily for 7 and 30 days,
weekly for All. The heatmap covers the last 12 weeks. Local-calendar day buckets
follow the existing Host usage history's time convention, including local
midnight rather than UTC date truncation.

Sessions are a table of latest context, composition, requests, cost and updated
time. Columns sort; latest context, requests and cost sort within the page's
retained samples and are marked *. The token-sample sort is removed. Project and
search filters, bounded metadata reads and paging remain available. Opening a
session follows the ordinary session-selection path before opening that session's
dashboard.

## Compatibility and verification

Earlier requests did not retain assembled contexts and cannot be backfilled
exactly. Empty historical sessions remain readable and explicitly uncaptured.
No transcript deletion, model/provider default change, plugin grant expansion
or automatic compaction/pruning is part of this port. DSH-specific PTC presets,
balance credentials and image-token formulas are not PI execution contracts;
the port displays only available PI facts and labels unknown values.

Validate with isolated provider fixtures, Host persistence/restart/deletion
tests, component interaction tests and a targeted native/browser acceptance
journey. Static checks and fixture tests do not constitute real-provider billing,
physical-device or published-release evidence.
