# PI-UI-1133 — Retain projects in the sidebar

Status: 待体验. Tier: T2 for compatibility with existing renderer preferences.
Target: `origin/main`. Base revision `a5bdba7b3216e332883e1d9770831e54275093e6`.
Branch: `fix/20261130-pi-ui-1133-sidebar-project-ownership`.
Worktree under the registered project root: `20261130-fix-pi-ui-1133-sidebar-project-ownership`.

## Behavior

The user approved hiding old work directories of unknown ownership by default.
The sidebar uses Host-verified project identity, explicit folder groups, or the
user's explicit open. For earlier preferences, a saved pin or rename counts as
a user choice. A folder name, a session count, and tab history alone do not.
The archive keeps the project and its conversations. Reading a conversation
temporarily reveals its row. Choosing Open retains the project across restart.
Closing its tab clears that choice and skips unowned paths when selecting the
next workspace. Explicit multi-folder groups keep their name and secondary
folders together even without Git memory metadata.

The new optional `projectMeta[path].explicitlyOpened` preference is local to
the renderer. Older records load without it. Older clients ignore it and may
drop it on their next preference write. Host roots, session execution paths,
project archive records, repository memory and transcripts stay under their
existing owners. No database migration or data cleanup is involved.

## Implementation and evidence

- `memory-projects.ts` and `sidebar-session-groups.ts` resolve the display row and default visibility.
- `sidebar-preferences.ts`, the project/session store slices and `ProjectsPage.tsx` record explicit opens, distinguish session navigation, and provide recovery.
- Before implementing the change the new tests reproduced six top-level rows instead of two and two rows for one named, two-folder group. A regression also covers explicit close and automatic workspace navigation.
- The existing pin/fold and layout fixtures now mark deliberately opened fixture projects. Their previous visibility, keyboard, layout and row-count assertions remain in place.
- The desktop renderer built and typechecked. The focused sidebar, project, session refresh and navigation suites passed all 262 tests. Style tokens, scenario index, source-test quality, agent policy and documentation checks passed.
- Electron Project Edit passed the existing folder-edit journey against its IPC fixture. The three-column Electron suite used the real renderer, local Host, throwaway profile, synthetic sessions and test directories. All 219 checks passed, including one empty named project spanning two non-Git directories, default visibility for an old checkout, reading its historical conversation, switching away, and explicitly reopening across reload.

## PR 119 review fixes

- The regression suite initially reproduced a hidden secondary root becoming
  active, a close that could not handle both roots, missing historical owners,
  and loss of visibility after restoring an archived legacy tab.
- Close and archive use the checkouts held by the sidebar row in Settings and
  the sidebar. Navigation selects one remaining visible checkout, or clears the
  workspace. A newer navigation cancels an outstanding close.
- A saved memory identity without a current Host project has a searchable
  conversation-only section. Selecting a task temporarily shows that session.
  The stored source path, session binding, and Host action scopes are preserved.
- Explicit restoration and new imports retain archived legacy tabs. An import
  restores the open roots of the matching row, including when only its secondary
  root received a session. Old identities at reused paths stay separate.

### Review validation

On the refreshed candidate based on `a5bdba7b3`, all 270 focused desktop
tests and all 32 locale tests passed. The desktop renderer typechecked and
built. The real Electron layout suite passed 222/222 checks against the local
Host in a disposable profile, including a fixture with a saved session binding
and no live owner. The Electron project editor suite exercised archive/restore
through the secondary folder, close with both folders open, and the existing
edit journey against its IPC fixture. Architecture, style, agent policy,
source-test quality, scenario index, documentation and whitespace checks passed.

## Delivery

The user requested a pull request targeting `main`. The task checkout stays
available for review until integration and post-merge cleanup.
Installed-profile verification and hosted release validation were not run.
