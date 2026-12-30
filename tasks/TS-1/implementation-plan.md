# TS-1: Training Sessions Workspace – Implementation Plan

Inputs: `TASK.md`, `PASS_CRITERIA.md`, `tasks/TS-1/requirements.md`. IDs such as AC-1 and A-3 refer to the requirements file.

## Confirmed Decisions

**D-1: new dev dependencies – confirmed by the developer on 2026-12-30.** The repository has no test runner or HTTP mock, so C-1 and E-1 cannot be met with what is installed. Nothing has been added yet; installation is part of step 1. Approved set:

| Package | Checked version | Purpose |
| --- | --- | --- |
| `msw` | 3.0.13 | HTTP mock for the browser and tests |
| `vitest` | 5.1.2 | Test runner; supports the installed Vite 8 |
| `jsdom` | 31.3.0 | DOM for tests |
| `@testing-library/react` | 16.3.3 | Render and query components |
| `@testing-library/dom` | 10.4.2 | Peer dependency of the above |
| `@testing-library/user-event` | 14.6.15 | Simulate user input |

These versions were tried together in a throwaway project outside the repository, on Node 24.18.0. Relative-URL `fetch` with an abort signal, handler overrides, POST, and `datetime-local` typing all worked in tests. The browser worker was generated but not run.

**D-2: assumptions A-1 to A-6 – confirmed by the developer on 2026-12-30.** The plan uses them as written in the requirements.

## Current And Intended Behavior

- **Now:** `src/App.tsx` renders the Vite starter page. There is no data access and there are no tests. `npm run lint` and `npx tsc -b` pass.
- **After:** the same page is the sessions workspace: list, status filter, and create form, backed by a mocked HTTP API.

## Shared Contracts

The endpoints and fields below are provisional. They exist only for the mock, not as a confirmed backend contract.

```ts
type SessionStatus = 'Scheduled' | 'Completed' | 'Cancelled'
type Session = { id: string; title: string; status: SessionStatus; startsAt: string } // UTC ISO 8601
type NewSession = { title: string; startsAt: string }
```

| Request | Success | Failure |
| --- | --- | --- |
| `GET /api/sessions` | `200`, `Session[]` | any non-2xx or network error |
| `POST /api/sessions` with `NewSession` | `201`, `Session` with status `Scheduled` | any non-2xx or network error |

## Files

| File | Action | Why |
| --- | --- | --- |
| `package.json`, `package-lock.json` | Modify | Dev dependencies from D-1; add script `"test": "vitest run"` |
| `vitest.config.ts` | Create | React plugin and `jsdom` environment; leaves `vite.config.ts` unchanged |
| `public/mockServiceWorker.js` | Generate | Required by MSW in the browser; do not edit by hand |
| `src/sessions/types.ts` | Create | Shared types and the list of statuses |
| `src/sessions/api.ts` | Create | The only place that calls `fetch` (C-1) |
| `src/sessions/validation.ts` | Create | Title and date rules |
| `src/mocks/handlers.ts` | Create | Seed data and the two request handlers |
| `src/mocks/browser.ts` | Create | Browser worker setup |
| `src/sessions/SessionsWorkspace.tsx` | Create | Loading, error, list, and filter |
| `src/sessions/CreateSessionForm.tsx` | Create | Form fields, validation messages, submission |
| `src/sessions/SessionsWorkspace.test.tsx` | Create | Behavior tests |
| `src/main.tsx` | Modify | Start the mock before rendering in development |
| `src/App.tsx`, `src/App.css` | Modify | Replace the starter page and its styles |
| `README.md` | Modify | Document install, start, and test commands (C-3) |

Leave `src/index.css`, `index.html`, the starter assets, and the lint and TypeScript configuration unchanged.

## Steps

### 1. Tooling

- Install the approved packages with npm as dev dependencies and add the `test` script.
- Create `vitest.config.ts`.
- Run `npx msw init public --no-save`. The flag stops it adding an `msw` entry to `package.json`.

### 2. Types, API, and validation

- `api.ts` exposes `listSessions(signal)` and `createSession(input)`. Both throw on a non-2xx response.
- `validation.ts` takes the raw title, the raw date value, and the current time. It returns either a `NewSession` or a message per invalid field.
  - Title: trim first, then require 3 to 80 characters (AC-10).
  - Date: reject a missing or unparseable value, and anything not strictly later than the current time (AC-11).
  - A `datetime-local` value is parsed as local time and sent as UTC ISO (A-5).

### 3. Mock boundary

- `handlers.ts` holds seed sessions covering all three statuses. `POST` returns a new `id` and status `Scheduled`, and adds the session to the in-memory data.
- Add a short delay to the browser responses so loading and pending states can be seen. Tests should not depend on that delay.
- Label the file as a provisional mock.
- `main.tsx` dynamically imports and starts the worker only when `import.meta.env.DEV` is true, and renders after it is ready.
- In MSW 3, import `http` and `HttpResponse` from `msw/http`, `setupWorker` from `msw/browser`, and `setupServer` from `msw/node`.

### 4. List and filter

- `SessionsWorkspace` owns the request state (loading, error, or loaded sessions), the selected filter, and whether the form is open. Derive the visible sessions; do not store them separately.
- **Loading:** show a loading message (AC-3).
- **Error:** show a readable message and a `Try again` button in place of the list. Retry returns to loading and sends the request again (AC-4, AC-5).
- **Loaded:** show the filter, the `Create session` button, and the list. Offering create only in this state avoids a pending list response overwriting a new session.
- The filter is one labelled `<select>` with `All` and the three statuses, defaulting to `All` (AC-6 to AC-8).
- Each item shows title, status, and local start date and time (AC-2).
- Abort the list request on cleanup and ignore abort errors, because `StrictMode` runs effects twice in development.

### 5. Create form

- Use labelled title and `datetime-local` inputs. Set `noValidate` on the form so the app's own messages appear (AC-9, AC-12).
- Validate on submit using the time at that moment. If invalid, show messages beside the fields and send nothing.
- While pending, disable the submit button and also guard the handler, so repeated submissions send one request (AC-13).
- On success, add the session returned by the API to the list and close the form. If the active filter would hide it, reset the filter to `All` (AC-14, A-3).
- On failure, keep the entered values, show an error, and allow resubmission (A-4).

### 6. Page, styles, and README

- Render `SessionsWorkspace` from `App.tsx`. Replace the starter rules in `App.css` with minimal styles that use the existing CSS variables.
- Add `npm install`, `npm run dev`, and `npm test` to `README.md`. State that the mock API runs only in development.

**Order:** step 1 comes first, then step 2. Steps 3 and 4 can then proceed independently. Step 5 follows step 4, and step 6 comes last. Write each test with the step it covers.

## Essential Tests

All in `SessionsWorkspace.test.tsx`, using `setupServer` with test-specific handlers. Import Vitest functions explicitly, and call Testing Library's `cleanup` and `server.resetHandlers()` after each test.

| Test | Covers |
| --- | --- |
| Shows loading, then sessions; selecting a status narrows the list; `All` restores it | AC-1 to AC-3, AC-6 to AC-8 |
| Failed list request shows the error; `Try again` loads the sessions | AC-4, AC-5 |
| With a filter that would hide it, a valid session with a padded title is created once and becomes visible with its trimmed title, status, and start time | AC-9, AC-10, AC-13, AC-14, A-3 |
| A short title and a past date show messages and send no request | AC-10 to AC-12 |

For the third test, hold the `POST` response open while attempting a second submission, then assert that one request was received.

**Optional, not needed to finish TS-1:** exact title limits (2, 3, 80, 81), start time equal to the current time, and a failed create request (A-4).

## Verification

| Check | Command or action | Status |
| --- | --- | --- |
| Lint | `npm run lint` | Exists |
| Type check and build | `npm run build` | Exists |
| Tests | `npm test` | Available after step 1 |
| Manual flow | `npm run dev`, then list, filter, and create once in a browser | Required by E-2 |

Record the actual results, including failures and anything not checked (E-3). The automated test covers the error state, so the manual check does not need to force it.

## Risks

- **`npm run preview` has no API.** The mock is development-only, so a production build shows the request-error state. This is expected because no backend is in scope.
- **The browser worker is untested here.** Confirm in the manual check that `/api/sessions` is answered by the mock.
- **Lint may warn about the generated worker file.** Report the warning; do not edit the file or the lint configuration to hide it.

No feature flag or special rollback is needed.

## Readiness

Ready for implementation. D-1 and D-2 are confirmed.
