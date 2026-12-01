# PI-REL-01530 — Publish Pi-Desktop-Plus 0.15.30

Release preparation, tier T2. Target: `SakuraLoveSmile/PI-Desktop` / `main`.
Base: `85413512d93e0bde68780143351c84c963a60a5a`. Previous stable tag: `v0.15.29`.
Branch: `chore/20261201-pi-rel-01530-release-0-15-30`.
Task worktree: `20261201-chore-pi-rel-01530-release-0-15-30` under the registered central root.

The only product change since the previous release is [PR 121](https://github.com/SakuraLoveSmile/PI-Desktop/pull/121).
Its [task record](pi-ui-1131-context-insights-redesign.md) covers the context insights redesign and the usage-axis label fix.
The preparation updates the app version and ships two highlights in each of the nine product locales.
The README release line stays at 0.15.x. The version-history tests include the new first entry and preserve ordering and cutoff checks for earlier releases.

Preparation verification passed the release documentation gate, 28 shared changelog tests and 86 release preflight, Git, asset and publication-script tests.
E2E-067B still describes the release notes dialog and its locale behavior. The cloud workflows own the isolated smoke test and the macOS arm64 package build.
The release uses the repository's unsigned personal-use lane (`ALLOW_UNSIGNED_MACOS_RELEASE=true`): the Release records `signedMacos: false`, is labeled unsigned and not notarized, and users update by downloading the package.
The formal tag is cut from the gated merge. The release carries the installer, updater feed, checksums and a manifest identifying the exact source and Actions run.
Installed-profile upgrades and a physical-device launch are outside this release preparation.

## Publication record

- The annotated tag `v0.15.30` points at `2aef32b48f61260ec42425b148ff1e9dc78e77e9`, the merge of PR 122 into `main`, and was pushed on 2026-12-01.
- Release run [46556154613](https://github.com/SakuraLoveSmile/PI-Desktop/actions/runs/46556154613) (`release.yml`, ref `v0.15.30`) succeeded end to end: validate source, version and signing requirements; JS build / typecheck / lint / architecture / test; Rust host-core format / lint / test; isolated launch smoke; build macOS arm64; verify the installer bundle; publish.
- Published release: [v0.15.30](https://github.com/SakuraLoveSmile/PI-Desktop/releases/tag/v0.15.30) at 2026-12-01T02:03:04Z on channel `latest` with `signedMacos: false`, the unsigned personal-use lane.
- Assets: `Pi-Desktop-Plus-0.15.30-arm64-mac.zip` (136,596,310 B) and its blockmap, `Pi-Desktop-Plus-0.15.30-arm64.dmg` (139,022,514 B) and its blockmap, `latest-mac.yml`, `release-manifest.json`, `SHA256SUMS`.
- `release-manifest.json` records source `2aef32b48…`, run 46556154613 and the SHA256 of every asset; `latest-mac.yml` advertises `0.15.30` with the same sizes.
- The documentation site is deployed manually in Vercel and the CNB mirror workflow runs only on the upstream repository, so neither changes this fork release.
