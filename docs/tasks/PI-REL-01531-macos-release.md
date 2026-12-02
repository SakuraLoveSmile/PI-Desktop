# PI-REL-01531 — Pi-Desktop-Plus 0.15.31

Tier T2. Target `SakuraLoveSmile/PI-Desktop`, branch `main`, stable channel.
Base `5723b023497fc8ba2e7cb45cd2348a06b0565d9f`, previous tag `v0.15.30`.
Request branch `chore/20261202-pi-rel-01531-macos-release` in the registered worktree `20261202-chore-pi-rel-01531-macos-release`.

## Scope and acceptance

- Ship the sidebar performance improvement (#124), composer menus and Goal timeline (#125), settled Goal indicator fix (#126), Expert Team workbench (#127), and Magpie reasoning effort display (#128). PR #123 records the previous publication.
- Prepare the app manifests, Cargo workspace and lockfile, shared app version, nine localized changelogs and both READMEs. Pin the new first entry and retain the complete prior history in both catalog tests.
- Verify the release documentation, locale histories, release tooling, and isolated candidate smoke test. The hosted macOS arm64 release must pass artifact verification before publishing the installer and stable updater feed. Check the published manifest against the tag, SHA256SUMS and feed.

## Verification

The version-surface gate passed. Both catalog suites passed all 28 cases, the release tooling passed 86 cases, and the desktop updater passed eight cases. The test-quality gate, generated scenario index and documentation checks passed. An isolated macOS Electron renderer mounted the production Release notes dialog with the candidate catalog. All nine locales displayed 0.15.31 first, its current-version marker, four highlights and the release date. Escape closed the dialog.

E2E-067B still covers this dialog. A physical installation and upgrade from a previous installed profile are outside this verification. The repository permits the ad-hoc personal-use macOS arm64 lane.

The local smoke run exercised app and host startup, session completion, host recovery, approval and restart with isolated fixture data. The [release page](https://github.com/SakuraLoveSmile/PI-Desktop/releases/tag/v0.15.31) carries the build manifest and checksums after the tag workflow succeeds.
