# TS-1: Verification Report

**Verdict: PASS for the automated checks.** Lint, build, and all 14 tests pass, with one lint warning.

**Still required before onboarding can pass:** the manual browser check (E-2). It was not performed here, and the workflow log has no observation yet.

- **Run on:** 2026-12-30, 14:35 (UTC+3)
- **Environment:** macOS, Node 24.18.0, npm 11.16.0
- **Directory:** repository root

## Results

| Check | Command | Exit code | Result |
| --- | --- | --- | --- |
| Lint | `npm run lint` | 0 | Pass: 0 errors, 1 warning |
| Type check and build | `npm run build` | 0 | Pass |
| Tests | `npm test` | 0 | Pass: 14 of 14 |
| Application starts | `npm run dev -- --port 5199 --strictPort` | Stopped after the check | Pass: page and modules served |

The commands ran at the same time. A separate port was used so the check could not collide with a server already running.

There is no formatting or end-to-end test script in `package.json`, so those checks do not apply.

## Command Output

### `npm run lint`

```text
> eslint .

/Users/user/Projects/test/inno-certification/public/mockServiceWorker.js
  1:1  warning  Unused eslint-disable directive (no problems were reported)

✖ 1 problem (0 errors, 1 warning)
  0 errors and 1 warning potentially fixable with the `--fix` option.
```

### `npm run build`

```text
> tsc -b && vite build

vite v8.4.6 building client environment for production...
transforming...
✓ 25 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.46 kB │ gzip:  0.30 kB
dist/assets/index-DhekmCM5.css    2.94 kB │ gzip:  1.17 kB
dist/assets/index-Dwf-EfPx.js   224.97 kB │ gzip: 70.91 kB

✓ built in 342ms
```

### `npm test`

```text
> vitest run

 RUN  v5.1.2 /Users/user/Projects/test/inno-certification

 Test Files  2 passed (2)
      Tests  14 passed (14)
   Start at  14:35:11
   Duration  1.32s (environment 57%, tests 32%, import 9%, transform 1%)
```

### `npm run dev`

```text
> vite --port 5199 --strictPort

2:35:12 PM [vite] (client) Re-optimizing dependencies because lockfile has changed

  VITE v8.4.6  ready in 479 ms

  ➜  Local:   http://localhost:5199/
```

Responses requested from the command line:

```text
200 text/html /
200 text/javascript /src/main.tsx
200 text/javascript /src/mocks/browser.ts
200 text/javascript /src/sessions/SessionsWorkspace.tsx
200 text/javascript /mockServiceWorker.js
```

This shows that the server starts and serves the files. It does not show that the page renders or that the mock API answers in a browser.

## Warnings And Failures

- **Failures:** none.
- **Lint warning:** an unused `eslint-disable` comment in `public/mockServiceWorker.js`. MSW generates that file, and the plan says to report the warning rather than edit the file.

## Requirements Evidence

| Requirement | Evidence from this run |
| --- | --- |
| AC-1 to AC-8: list, loading, error and retry, filter | Automated tests pass |
| AC-9 to AC-14: create form, validation, duplicate prevention, visible result | Automated tests pass |
| C-1, C-2: request boundary, existing stack | Not rechecked; see `code-review.md` |
| C-3: documented start command | `npm run dev` is in `README.md` and the server starts |
| E-1: behavior-level test | Met: 14 tests pass, including filtering and creation |
| E-2: manual browser check | **Not performed** |
| E-3: honest reporting | Unchecked items are listed below |

The tests run in jsdom with a mocked API, not in a real browser.

## Not Checked

- The list, filter, and create flow in a real browser (E-2)
- The mock service worker answering `/api/sessions` in a browser
- The native date picker, including while a save is pending
- Keyboard focus in a browser, including after a failed save (review note N-1)
- Layout, dark mode, responsive behavior, and browser console output
- `npm run preview`, which is expected to show the request error because the mock is development-only

## Open Items In The Workflow Log

`workflow-log.md` was read but not changed. At the time of this check:

- the `Manual Browser Observation` and `Completion` sections still contain placeholders;
- the first row of the role table is still the unfilled template row;
- there is no row for this `verify` step yet.

## Scope

- Checksums taken before and after the checks showed no project file changed. Generated output in `dist/` and `node_modules/` was not compared; the build rewrites `dist/`, which git ignores.
- The repository has no commits, so there is no diff to report.
