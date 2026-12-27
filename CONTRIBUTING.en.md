# Contributing

> [简体中文](CONTRIBUTING.md) · [English](CONTRIBUTING.en.md)

Thank you for your interest in Teahouse. This guide covers local setup, multi-client development, validation, and the compatibility constraints every change must preserve.

## Prerequisites

- **Node.js 22.12 or later** for the development toolchain (Vite 8 / Vitest 5). The packaged application runs on Node 24.x embedded in Electron 45.
- npm. The repository `.npmrc` pins the Electron ABI and uses `legacy-peer-deps` intentionally.
- Platform build dependencies are required only when producing installers.

The checked-in `.npmrc` uses npm mirror settings suitable for development in mainland China. You may override them with environment variables in another environment while keeping dependency versions unchanged.

## Quick start

```bash
git clone https://github.com/skyjt/teahouse.git
cd teahouse
npm install
npm run dev
```

## Common commands

```bash
npm run dev          # Development with hot reload
npm run dev:2        # Start two isolated local clients
npm run dev:3        # Start three isolated local clients
npm run build        # Build main, preload, and renderer bundles
npm test             # Vitest unit and loopback integration tests
npm run test:db      # SQLite migration/repository/FTS tests on Electron's real ABI
npm run typecheck    # Node 22 and Chrome 131 type baselines
npm run lint         # oxlint, configured in .oxlintrc.json
npm run format       # oxfmt, configured in .oxfmtrc.json
npm run format:check # Check formatting without writing
npm run smoke        # Build and check the main window, settings IPC and disk database
npm run dist:win     # Windows x64 NSIS and portable packages
npm run dist:linux   # Linux x64 deb and AppImage packages
npm run dist:mac     # macOS arm64 dmg and zip packages
```

## Local multi-client testing

The helper scripts give each instance a separate identity, data directory, and UDP/TCP port pair:

```bash
npm run dev:2
npm run dev:3

# Individual clients in separate terminals
npm run dev:client1  # /tmp/pantry-dev1, ports 17878 / 17879
npm run dev:client2  # /tmp/pantry-dev2, ports 27878 / 27879
npm run dev:client3  # /tmp/pantry-dev3, ports 37878 / 37879
```

Terminate the launcher with `Ctrl+C`.

## Hard constraints

Teahouse targets Windows 10 and later, current Linux desktops, and macOS 12 and later. Preserve these constraints:

1. **Electron stays at the current npm `latest`, currently `45.8.2`.** When upgrading, pin the same exact version in `package.json`, `build.electronVersion`, and the `.npmrc` `target`; never add a semver range.
2. **Main and preload code target Node 24** (build target `node22`), matching Electron 45's embedded runtime.
3. **Renderer code targets Chromium 156** (build target `chrome131`), matching the embedded Chromium.
4. **Dependencies use exact versions.** Install additions with `npm i -E` only after checking their engine support. `better-sqlite3` is the sole permitted native module and must be rebuilt for the current Electron ABI.
5. **The security baseline is fixed.** Keep `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, blocked navigation, blocked `window.open`, strict CSP, and local-only renderer resources.
6. **Runtime operation is LAN-only.** Do not add telemetry, analytics, update checks, CDN fonts, remote images, third-party APIs, or any other Internet request.
7. **Inbound messages use allowlist validation.** Validate message type, length, and fields. Ignore unknown message types to preserve forward compatibility.
8. **Layer boundaries are enforced.** Renderer capabilities go through `window.pantry`; `net/` and `store/` remain Electron-free and independent; IPC handlers validate and forward; services own business orchestration.

The build targets are pinned in `electron.vite.config.ts`; syntax beyond them fails at compile time.

Repository automation checkouts may provide additional local agent policy. Public contributors should treat this guide and the canonical design documents as the maintained constraints.

## Code style and static checks

Formatting and linting use two Rust tools, **oxfmt** and **oxlint**, configured in `.oxfmtrc.json` and `.oxlintrc.json`. Both are pinned devDependencies.

```bash
npm run lint         # Report only; errors gate delivery and CI
npm run lint:fix     # Apply automatic fixes
npm run format       # Format in place per .oxfmtrc.json
npm run format:check # Check formatting without writing
```

The committed style is: no semicolons, single quotes, two-space indent, `printWidth` 100, `trailingComma: none`, `arrowParens: always`, LF line endings. `sortPackageJson` and `sortImports` are disabled so `package.json` key order and import order stay hand-maintained.

**Formatting and linting do not run in CI yet**, because a one-shot full reformat would rewrite line wrapping in hundreds of files and needs its own commit. For day-to-day work, run `npx oxfmt <file>` and `npx oxlint <file>` on the files you touched rather than formatting the whole repository.

## Validation before delivery

Run the five standard checks in order:

```bash
npm test
npm run test:db
npm run typecheck
npm run build
npm run smoke
```

Network tests must bind to `127.0.0.1` with empty broadcast targets. Tests must never emit traffic onto the real LAN.

Documentation-localization changes should also run:

```bash
npm run check:docs
```

## Project layout

```text
pantry/
├─ src/
│  ├─ main/        # Main process: networking, SQLite, services, windows
│  ├─ preload/     # contextBridge boundary
│  ├─ renderer/    # Vue 3 and Pinia UI targeting Chrome 131
│  └─ shared/      # Dependency-free shared types and constants
├─ build/          # Icons and installer resources
├─ docs/           # Chinese canonical design documents and English current-state translations
├─ references/     # Local reference checkouts; external source trees are ignored
└─ scripts/        # Build, release, validation, and local-client helpers
```

For a detailed code map and data flows, see the [Development guide](DEVELOPMENT.en.md).

## Documentation policy

Simplified Chinese documents at their established paths are the canonical product and design records. English documents provide a maintained current-state translation. When a change affects documented behavior:

1. update the relevant Chinese source and append the next decision/change record where required;
2. update its English counterpart in the same commit;
3. preserve the bidirectional language links; and
4. run `npm run check:docs`.

Public user-facing and developer-facing English must read naturally and match actual behavior. Avoid placeholders and untranslated normative sections.

## Versioning and commits

Every complete increment updates the repository version:

- Features: increment the minor version and reset patch to zero.
- Fixes, documentation, and small refinements: increment the patch version.

Keep `package.json`, the root and top-level versions in `package-lock.json`, the release tag, and artifact names consistent. Commit subjects use a conventional prefix (`feat`, `fix`, `docs`, `refactor`, `test`, or `chore`) followed by a Simplified Chinese description.

## Packaging and releases

In GitHub Actions, select **构建发布包 → Run workflow** and choose the branch to test. The default `all` builds every target. To test one operating system, choose `linux` (Debian 10 / UOS 20 x64 and arm64), `windows` (x64) or `macos` (Apple Silicon and Intel). Once a job passes, sign in to GitHub and use the link in the run summary to download its packages and SHA-256 manifest. Single-platform runs never publish a release.

To build just the Windows packages on the current branch after pushing it, run the following from the repository root.

```bash
gh workflow run release.yml --ref "$(git branch --show-current)" -f platform=windows
```

Pushes to `main` and `v*` tags build every target. Publishing requires 10 packages and 5 matching SHA-256 manifests. A push to `main` creates an annotated tag from the package version unless that tag already exists, in which case publication is skipped. Version tags must match the package version. A full manual build on a version tag can create or update that release. The Neiwangtong test branch retains its separate prerelease process.

Smoke-test the packages on the target systems, especially Windows 10/11, Debian 10 and UOS 20.

## Troubleshooting

If `npm install` on macOS reports `Electron failed to install correctly`, npm may have mishandled symlinks in the Electron archive. Extract the cached Electron 45.8.2 arm64 zip with `ditto` inside `node_modules/electron`, then write the executable path without a trailing newline:

```bash
ditto -xk ~/Library/Caches/electron/<cache-directory>/electron-v45.8.2-darwin-arm64.zip dist/
printf "Electron.app/Contents/MacOS/Electron" > path.txt
```
