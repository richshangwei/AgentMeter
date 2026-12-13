# AgentMeter

AgentMeter is a Windows desktop and paired-tablet quota monitor. The default desktop workflow uses live collection paths rather than asking users for report paths or Billing configuration. Clean-VM installation, public release readiness and physical-tablet validation remain separate gates.

## Android 手機與平板快速連線

1. **接線**。在 Android「開發人員選項」開啟「USB 偵錯」，用可傳輸資料的 USB 線連接電腦。解鎖手機，只在信任的電腦上允許偵錯。
2. **連線**。在桌面按「平板連線」。只有一台可用的實體裝置時會自動選好。確認型號後，按「啟動服務並建立 USB 連線」。服務已啟動時按「建立 USB 連線」即可。
3. **開啟**。按「在平板開啟」。若網頁要求配對，回到桌面按「產生配對碼」，在兩分鐘內於手機輸入 8 位數字，按「安全配對」。請勿分享配對碼或截圖。

**下次使用**，接線後從「平板連線」繼續。若顯示已連接，直接按「在平板開啟」。同一瀏覽器與網址可恢復配對。拔線後若顯示中斷，重新接線並按「復原連線」。

**找不到手機**，先解鎖並允許偵錯，再按「重新偵測裝置」。模擬器和無線裝置無法使用。若提示找不到 ADB，請安裝 Android SDK Platform-Tools，或展開「手動設定」貼入 adb.exe 完整路徑，例如 `C:\platform-tools\adb.exe`，再重新偵測。

**更換畫面**，更新桌面程式後重新載入手機網頁，在「設定 → 外觀主題」選「貓抓老鼠」。桌面與浮動視窗共用設定，手機可單獨選擇主題、倉鼠品種及省電動畫。各裝置根據收到的額度紀錄推估消耗，第一次開啟時需等待後續更新。偵測到消耗後貓咪會追老鼠，閒置時各自睡覺或吃點心。

## Current desktop workflow

See [the implemented automatic-quota desktop and release evidence](docs/evidence/automatic-quota-desktop-2026-09-10.md) for the current build and verified scope.

Open AgentMeter after signing in to the official tools. It discovers them automatically and refreshes quota cards; background updates continue from the system tray. No quota source paths, account slugs or Billing endpoints are required.

- Codex: official App Server rate limits.
- Copilot: official CLI `account.getQuota`, with the active GitHub CLI account as a fallback. Premium interactions are not AI credits; reset time is not assumed trustworthy.
- Claude: automatic official `/usage` terminal reading. First use may require clicking **啟用 Claude 讀取**, which trusts only AgentMeter's dedicated workspace. No model tools are enabled. Terminal parsing remains experimental.
- Antigravity: bundled official CLI 1.5.22 queries `/usage` for the Gemini and Claude/GPT quota windows reported by the account. An epoch reset means the reset time is unknown. Text-format compatibility remains experimental.
- Grok: an installed, signed-in Grok CLI with `usage --json` reports the plan's usage percentage and reset time. The CLI may start its background service; older CLI versions without this command are not supported.

The desktop and tablet share observations and refresh handling. Failed refreshes preserve the previous quota with an explicit stale marker; missing values are never replaced with a fabricated zero or full allowance. Tablet settings let you choose and reorder monitors, display up to four cards per page, and select a theme independently of the desktop. Legacy experiment commands below remain for historical regression coverage, not the default UI.

### Floating quota window

In **設定 → 流量浮動視窗**, enable the compact panel and choose **顯示螢幕**. Hold and drag the panel to move it, including across monitors; its position is saved locally and restored on restart. **重設至螢幕右下角** returns it to the selected monitor's work area. Use **重新整理螢幕** after connecting or disconnecting a display. When a saved position is no longer on an available monitor, the panel returns to a visible work area. Background opacity changes leave text opaque.

**設定 → 外觀主題 → 可愛動物** shows a running cat, dog, rabbit or hamster per provider in the dashboard and the compact panel; it runs faster as quota is consumed faster, sleeps when nothing is consumed and tires when the quota is used up. Animations stop when Windows asks for reduced motion.

**設定 → 外觀主題 → 倉鼠樂園** gives each provider its own hamster, chosen from eight breeds. Every circular quota gauge becomes a hamster wheel whose rim shows the remaining quota: the hamster runs inside while that quota is being consumed and otherwise strolls, eats, rests or sleeps beside it. The compact panel follows the same theme and hamsters. **省電動畫** replaces smooth motion with four poses per second and keeps resting animals still. The resource row also shows AgentMeter's own CPU and memory across its process tree.

While quota is being consumed continuously, every theme shows an estimated depletion time. The estimate uses only the remaining-percentage readings of the current cycle (at least two observed drops over five minutes), compares it with the reset time, and is hidden when data is stale or consumption stops. Up to six hours of readings are kept locally; percentages are never converted into Token counts.

### Signed GitHub updates

The desktop checks for signed GitHub releases at startup and every six hours without blocking monitoring. Settings persist separate automatic-check (default on) and automatic-download (default off) preferences. Downloads report progress and must pass signature verification before becoming ready; installation always requires explicit confirmation. Failed checks retry after 30 minutes. Verified downloads are held in memory and must be downloaded again after exiting.

```powershell
# After supplying signing environment securely and updating release metadata:
powershell -ExecutionPolicy Bypass -File scripts/build-signed-update.ps1 -Version 0.2.0
```

See [Windows signed-update release instructions](docs/signed-updates.md) for the pinned repository, required keys, local draft generation and authorized publication. The script never publishes or installs. Builds without the compile-time public key and endpoint cannot update; existing unconfigured previews require one manual installation of an enabled build. Download/signature and pre-shutdown installation-preparation failures remain retryable; the SDK cannot recover this process after handing off to the Windows installer. Real signed-update installation in an isolated Windows environment remains a release gate.

Build-time preparation (developers only; the packaged app includes its runtime):

```powershell
node scripts/prepare-quota-smoke.mjs # first preparation only; refuses overwrite
./scripts/prepare-desktop-quota.ps1
```

The bundled first-party Node/ConPTY helper is a deliberate implementation departure from ADR 0006's all-Rust collectors, following the verified live approach. It accepts only a fixed provider identifier and an app-owned workspace, not arbitrary user scripts or commands.

## Build and test

Run the complete local regression checks with `./scripts/verify-local.ps1` in PowerShell. This includes the separate desktop crate and browser logic tests; it does not replace real-account, physical-device or clean-VM acceptance.

```powershell
cargo build --offline --locked
cargo test --offline --locked
```

The dependencies are pinned in `Cargo.lock`. Remove `--offline` only when a dependency refresh is intentional.

Build the real Tauri P0 desktop lifecycle shell separately:

```powershell
cargo build --manifest-path desktop-p0/Cargo.toml --offline
```

The shell identifies build `0.1.0`, closes to the system tray, uses the single-instance plugin first, supports `--hidden` startup, and provides reversible `--startup-enable` / `--startup-disable` commands. Clean-VM installer validation is still a separate release gate.

## Run the Codex experiment

Use the current user's Codex installation:

```powershell
cargo run --offline --locked --bin agentmeter-p0 -- codex collect
```

Use a sanitized transcript to reproduce normalization without a live account:

```powershell
cargo run --offline --locked --bin agentmeter-p0 -- codex collect --fixture tests/fixtures/codex/success.jsonl
```

The command writes one versioned JSON collection report to standard output. A live run with exit code `0` means a trustworthy Observation was produced; a fixture run is explicitly marked `source.mode = fixture_replay`, `source.replay = true`, `data_quality = local_observed`, and `freshness = unknown`, so it is regression evidence rather than provider proof. Exit code `1` means collection failed and the JSON contains a distinct `failure_code`; `observation` remains `null`. Exit code `2` means the command arguments are invalid.

The collector masks account email addresses in successful output and never copies Codex credentials. `account/usage/read` is probed only to record whether the installed app-server supports it; an unsupported method is reported rather than retried.

## P0 completion state

The auditable capability matrix is in `docs/evidence/p0-capability-gate-2026-09-06.md`. Production release remains gated on real Provider Account runs, a clean Windows/Tauri package run, and an authenticated physical Android tablet run. Each experiment has a matching evidence file under `docs/evidence/` with its reproduction command and remaining operator steps.

## Work handoffs

The [guided setup and Claude integration handoff](docs/handoffs/2026-09-09-claude-setup-flow.md) records automatic local setup checks, preview/backup/enable/restore actions, the built-in receiver, verification and the remaining installer/real-account limits. It follows the [automatic source discovery batch](docs/handoffs/2026-09-09-source-discovery.md).

The [startup diagnostics and WebView2 contract handoff](docs/handoffs/2026-09-09-startup-diagnostics-webview.md) records native startup-failure reporting, packaged diagnostic markers, exact installer runtime branches and two newly completed checklist items.

The [dynamic tablet monitors, silent collection and signed updates handoff](docs/handoffs/2026-09-10-tablet-dynamic-monitors-and-silent-updates.md) records the new fullscreen/data-first tablet view, expandable monitor slots, invisible background collection and release signing boundary.

The [packaged updater startup fix handoff](docs/handoffs/2026-09-10-updater-startup-config-fix.md) records the reproduced `desktop_startup_failed`, its non-WebView root cause, release-process proof and replacement installer hash.

The [desktop repeated-process lifecycle handoff](docs/handoffs/2026-09-09-desktop-process-lifecycle.md) records five real second-launch dispatches, one resident primary, bounded full exit, cross-desktop fail-closed scope and the reclosed single-instance tick.

The [live Provider readiness handoff](docs/handoffs/2026-09-09-live-provider-readiness.md) records the latest real Codex app-server handshake/authentication result and the local absence of runnable Claude, Copilot and Antigravity CLIs without changing credentials or settings.

The [desktop selected-device USB integration handoff](docs/handoffs/2026-09-09-desktop-usb-integration.md) records Tauri ADB controls, mapping ownership/recovery behavior, transport-generation Session revocation, current online semantics and the rebuilt NSIS artifact.

The [desktop TabletServer integration handoff](docs/handoffs/2026-09-09-desktop-tablet-integration.md) records explicit loopback lifecycle controls, DPAPI-backed pairing, ephemeral desktop code display, full-exit teardown and the rebuilt NSIS artifact.

The [tablet secret-surface handoff](docs/handoffs/2026-09-09-tablet-secret-surface.md) records query rejection, server-side no-store responses, sentinel non-disclosure tests and the remaining real-browser evidence boundary.

The [installer upgrade-runner handoff](docs/handoffs/2026-09-09-installer-upgrade-runner.md) records the all-or-none two-package upgrade contract, pre-mutation identity/version guards and still-unexecuted real upgrade boundary.

The [desktop readiness-probe handoff](docs/handoffs/2026-09-09-desktop-readiness-probe.md) records the side-effect-free single-instance readiness signal, five-minute resource sampling contract and rebuilt package evidence.

The [Claude test-isolation handoff](docs/handoffs/2026-09-09-claude-test-isolation.md) records the reproduced Windows temporary-path collision, atomic uniqueness fix, parallel regression test and 30-run post-fix proof.

The [installer lifecycle-runner handoff](docs/handoffs/2026-09-09-installer-lifecycle-runner.md) records the hash-pinned, mutation-gated clean-VM preserve/purge runner, its versioned JSON evidence and the still-unexecuted acceptance boundary.

The [NSIS explicit-purge handoff](docs/handoffs/2026-09-09-nsis-explicit-purge.md) records current-user packaging, opt-in `/PURGE`, update-safe legacy cleanup and the rebuilt installer.

The [startup/uninstall contract handoff](docs/handoffs/2026-09-09-startup-uninstall-contract.md) records the fixed Run-key mismatch, legacy cleanup, identifier-based data policy and rebuilt NSIS evidence.

The [NSIS static-inspection handoff](docs/handoffs/2026-09-09-nsis-static-inspection.md) records non-executing archive/version/hash/signature checks and the safe reusable inspection script.

The [NSIS bundle handoff](docs/handoffs/2026-09-09-nsis-bundle.md) records the first generated x64 setup artifact, hash/size, official Tauri CLI version, unsigned status and remaining clean-VM gate.

The [desktop bundle-preflight handoff](docs/handoffs/2026-09-09-desktop-bundle-preflight.md) records active NSIS/WebView2 configuration, downgrade protection, offline contract tests and the remaining missing Tauri CLI/clean-VM gate.

The [USB recovery-control handoff](docs/handoffs/2026-09-09-usb-recovery-control.md) records owned/missing/changed inspection, safe missing-only recovery and external-mapping refusal tests.

The [authenticated transport status handoff](docs/handoffs/2026-09-09-authenticated-transport-status.md) records the safe separation between browser launch and actual authenticated Tablet Session/request evidence.

The [runnable USB host controller handoff](docs/handoffs/2026-09-09-usb-host-controller.md) records the optional selected-device ADB integration, separate browser launch state and ownership-safe mapping teardown.

The [ADB command-layer handoff](docs/handoffs/2026-09-09-adb-command-layer.md) records the real bounded ADB process boundary, explicit physical-device selection, no-rebind verification and ownership-safe teardown tests.

The [authenticated browser end-to-end handoff](docs/handoffs/2026-09-09-browser-e2e.md) records actual mock-only pairing, four-card rendering, SSE revision advance, reload recovery and host-disconnect behavior.

The [consolidated verification handoff](docs/handoffs/2026-09-09-local-verification.md) records the current combined local checks and their acceptance limits.

The [real-process cancellation handoff](docs/handoffs/2026-09-08-cancellation-process-proof.md) records an actual idle subprocess cancellation and Windows resource-release test.

The [collector cancellation handoff](docs/handoffs/2026-09-08-collector-cancellation.md) records cancellable response waits and coordinated explicit desktop exit, with remaining process-ownership limits.

The [actual browser smoke handoff](docs/handoffs/2026-09-08-browser-smoke.md) records real page loading, validation and reload checks, and explicitly excludes authenticated-flow certification.

The [browser pair recovery handoff](docs/handoffs/2026-09-08-browser-pair-recovery.md) covers persistent cookie attributes, session restoration and remaining real-browser verification.

The [stable tablet origin handoff](docs/handoffs/2026-09-08-stable-tablet-origin.md) documents explicit host port selection and restart/conflict tests.

The [tablet stream resilience handoff](docs/handoffs/2026-09-08-tablet-stream-resilience.md) records watchdog, snapshot ordering and fragmented-event parsing tests.

The [tablet browser client handoff](docs/handoffs/2026-09-08-tablet-client.md) covers the pairing/Dashboard page, authenticated POST read routes, SSE recovery implementation and outstanding browser/device verification.

The [runnable tablet host handoff](docs/handoffs/2026-09-08-tablet-host.md) provides the mock-provider host command and real-process startup/shutdown test evidence; its browser client remains unfinished.

The [full regression audit](docs/handoffs/2026-09-08-full-regression-audit.md) records all 32 remaining gates, missing host/client implementation and the 80-test root-suite result after correcting test deadline races.

The [source settings handoff](docs/handoffs/2026-09-08-source-settings.md) covers explicit Claude path persistence and restore/forget behavior with storage tests.

The [single-instance repair handoff](docs/handoffs/2026-09-08-single-instance-fix.md) records the confirmed cross-desktop IPC cause, local dependency patch and real-process regression results.

The [Claude monitoring handoff](docs/handoffs/2026-09-08-claude-watch.md) records automatic local-report monitoring, cancellation/retry tests and a reproduced Windows single-instance failure.

The [desktop source integration handoff](docs/handoffs/2026-09-08-desktop-sources.md) covers Codex executable discovery, manual Claude report import, verification and the remaining authentication/UI gates.

The [desktop Dashboard handoff](docs/handoffs/2026-09-08-desktop-dashboard.md) documents the new four-card desktop preview, actual Codex refresh integration, UI verification and remaining live-source work. This batch was completed in single-agent mode.

Completed work batches have handoffs under [docs/handoffs](docs/handoffs). The latest [2026-09-09 Copilot live-evidence runner handoff](docs/handoffs/2026-09-09-copilot-live-runner.md) records the opt-in PowerShell runner, six-request matrix coverage, sanitized evidence contract, and honest 50/79 checked / 29 open boundary. The preceding [2026-09-09 persistent Copilot settings handoff](docs/handoffs/2026-09-09-desktop-copilot-settings.md) records schema-v2 save/restore/forget behavior, v1 migration, the current rebuilt NSIS identity, and direct launch. The [desktop Copilot integration handoff](docs/handoffs/2026-09-09-desktop-copilot-integration.md) records the shared collector module and functional card; its package hash is historical. The [Copilot live-contract handoff](docs/handoffs/2026-09-09-copilot-live-contract.md) records the six-endpoint process seam and Antigravity fail-closed decision. The [startup/WebView handoff](docs/handoffs/2026-09-09-startup-diagnostics-webview.md) records the two most recently closed acceptance ticks. The [2026-09-07 batch handoff](docs/handoffs/2026-09-07-p0-batch.md) retains the broader original work map. Write a new dated handoff after each subsequent batch and link its verification evidence.

## Design skill

[`skills/agentmeter-design/`](skills/agentmeter-design/SKILL.md) packages AgentMeter's logic rules and design decisions (domain vocabulary, collector rules, fail-closed principles, tablet security, desktop lifecycle, layout and verification) as a reusable Agent Skill, with a dependency-free Dashboard Snapshot checker. To use it, copy the folder into `~/.claude/skills/` (or a project's `.claude/skills/`). Verify the checker with `node --test skills/agentmeter-design/scripts/check-snapshot.test.mjs`.

## Privacy and evidence redaction

This repository is public. Evidence documents under `docs/evidence` record the
schema, provider, status and reason of real collection runs, but personal
account usage values (remaining percentages, used/entitlement counts, reset
times) and machine identifiers (process IDs, local absolute paths) are redacted.
Developer screenshots and verification logs are kept out of version control
entirely — see `.gitignore`.

Signing material is never stored in this repository. The updater private key
lives only as Windows CurrentUser DPAPI ciphertext under
`%USERPROFILE%\.agentmeter-signing\`, and the public key and endpoint are
injected at build time through environment variables. See
[docs/signed-updates.md](docs/signed-updates.md).

## Third-party components

The Windows installer bundles a Node.js runtime and the official Antigravity
CLI as the quota-helper resource. These are not redistributed through Git and
remain under their respective upstream licenses.

## License

[MIT](LICENSE).
