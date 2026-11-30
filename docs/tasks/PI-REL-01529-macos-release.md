# PI-REL-01529 — Publish Pi-Desktop-Plus 0.15.29

Release preparation, tier T2. Target: `SakuraLoveSmile/PI-Desktop` / `main`.
Base: `3aa42fc35a85c230b9d685870472aa21ea5d80e1`. Previous stable tag: `v0.15.28`.
Branch: `chore/20261130-pi-rel-01529-release-0-15-29`.
Task worktree: `20261130-chore-pi-rel-01529-release-0-15-29` under the registered central root.

The only product change since the previous release is [PR 119](https://github.com/SakuraLoveSmile/PI-Desktop/pull/119).
Its [task record](pi-ui-1133-sidebar-project-ownership.md) covers sidebar ownership, multi-folder actions and historical conversations.
The preparation updates the app version and ships two highlights in each of the nine product locales.
The README release line stays at 0.15.x. The version-history tests include the new first entry and preserve ordering and cutoff checks for earlier releases.

Preparation verification passed the release documentation gate, 28 shared changelog tests and 38 release preflight, Git and asset tests.
E2E-067B still describes the release notes dialog and its locale behavior. The cloud workflows own the isolated smoke test and the macOS arm64 package build.
The formal tag is cut from the gated merge. The [release](https://github.com/SakuraLoveSmile/PI-Desktop/releases/tag/v0.15.29) carries the installer, updater feed, checksums and a manifest identifying the exact source and Actions run.
Installed-profile upgrades and a physical-device launch are outside this release preparation.
