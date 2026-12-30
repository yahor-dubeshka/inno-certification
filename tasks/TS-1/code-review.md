# TS-1: Code Review

**Current verdict: PASS** (re-review, 2026-12-30). F-1, F-2, and F-3 are resolved with no regressions found. F-4, F-5, and F-6 remain deferred. The required manual browser check (E-2) is still outstanding.

The re-review comes first. The initial review below it is kept as written, so its line references and test counts describe the code before the fixes.

## Re-Review: F-1 To F-3

### Scope

- **Reviewed:** only the fixes in `CreateSessionForm.tsx`, `SessionsWorkspace.tsx`, `SessionsWorkspace.test.tsx`, and the new `validation.test.ts`, all in `src/sessions/`.
- **Base:** a copy of `src/` taken during the initial review, before the fixes. Compared with it, only these four files differ.
- **Independence:** as before, the same assistant session wrote and reviewed the code.

### Status Of Findings

| ID | Status | Evidence |
| --- | --- | --- |
| F-1 | Resolved | Focus moves to the title field on open (`CreateSessionForm.tsx:18-20`) and to the `Create session` button after saving (`SessionsWorkspace.tsx:51-63`). Tested. |
| F-2 | Resolved | Both inputs are read-only while the request is pending (`CreateSessionForm.tsx:71`, `:88`) and editable again after a failure. Tested. |
| F-3 | Resolved | Committed tests now cover every case listed in the finding. |
| F-4 | Deferred, untouched | `vitest.config.ts` still omits the React Compiler. |
| F-5 | Deferred, untouched | The form still has no cancel action. |
| F-6 | Deferred, untouched | The worker script is still in `public/`. |

### New Finding

**N-1 (Note, optional): focus may also be lost after a failed save.** `src/sessions/CreateSessionForm.tsx:104`

The submit button is disabled while saving. Browsers can drop focus from a button when it becomes disabled, and nothing restores it if the request fails. A keyboard user might then have to navigate back to retry. This was already the case before the fixes and has not been confirmed in a browser.

F-1 also mentioned that saving is not announced to screen readers. The agreed fix covered focus only, so there is still no explicit announcement. This is optional too.

### Checks

| Check | Result |
| --- | --- |
| `npm run lint` | 0 errors, and the same warning in the generated worker file |
| `npm run build` | Passed |
| `npm test` | 14 of 14 passed |
| All 14 tests with the React Compiler enabled, on a copy | Passed |
| Nine deliberate breakages of the focus, read-only, validation-limit, and retry behavior, on a copy | Each one made at least one test fail, as it should |

### Not Verified

Focus and read-only behavior were tested only in jsdom. Confirm them in a real browser, especially the date picker while a save is pending.

## Initial Review

**Verdict: PASS.** There are no blocking or should-fix findings. Six optional findings are listed below. The required manual browser check (E-2) is still outstanding.

### Scope

- **Reviewed:** every file created or modified for TS-1, against AC-1 to AC-14, C-1 to C-3, the non-goals, and the repository review rules. The generated `public/mockServiceWorker.js` and `package-lock.json` were not read line by line.
- **Base:** the repository has no commits, so there is no diff. The file list comes from the implementation plan and the coder's report.
- **Independence:** the same assistant session wrote and reviewed this code. A second reviewer would give a more independent view.

### Severity Scale

| Severity | Meaning | Optional? |
| --- | --- | --- |
| Blocker | Breaks a requirement or the main flow | No |
| Should fix | Likely defect in required behavior | No |
| Minor | Real but limited impact; requirements still met | Yes |
| Note | Small improvement or cleanup | Yes |

### Findings

| ID | Severity | Optional | Summary |
| --- | --- | --- | --- |
| F-1 | Minor | Yes | Keyboard focus is lost when the create form opens and closes |
| F-2 | Minor | Yes | Edits made while saving are silently discarded |
| F-3 | Minor | Yes | Some validation limits and the failed-create path have no committed test |
| F-4 | Note | Yes | Tests do not run through the React Compiler, but the app does |
| F-5 | Note | Yes | An open create form cannot be closed without saving |
| F-6 | Note | Yes | The mock worker script is copied into the production build |

#### F-1: Keyboard focus is lost when the form opens and closes

`src/sessions/SessionsWorkspace.tsx:98-105`

The focused button is removed when the form opens, and the form is removed after a successful save. Both times, focus falls back to the page body (confirmed in jsdom). A keyboard user has to navigate again from there, and a screen-reader user gets no announcement that the session was created.

**Suggestion:** move focus to the title field on open, and to the `Create session` button or the new session after saving.

#### F-2: Edits made while saving are silently discarded

`src/sessions/CreateSessionForm.tsx:62-86`

Only the submit button is disabled during the request. If the user changes the title after pressing `Save session`, the original title is saved and the form closes, losing the change.

**Suggestion:** make the inputs read-only while the request is pending.

#### F-3: Gaps in committed tests

`src/sessions/SessionsWorkspace.test.tsx:121-141`

The suite does not cover:

- titles of exactly 3, 80, or 81 characters, or whitespace only (AC-10);
- a missing date, or one equal to the current time (AC-11);
- a failed create request followed by a successful retry (A-4).

The current code handled all of these correctly in temporary tests, but a later regression would go unnoticed. The plan lists most of them as optional.

#### F-4: Tests do not run through the React Compiler

`vitest.config.ts:5`

`vite.config.ts` applies the React Compiler, but the test configuration does not, so a compiler-specific problem would not show up in `npm test`. The four tests passed when run once with the compiler enabled, so there is no known problem today.

#### F-5: An open form cannot be closed without saving

`src/sessions/SessionsWorkspace.tsx:98-105`

A user who opens the form by mistake must save a session or reload the page. No requirement asks for a cancel action, so adding one is a scope decision for the developer.

#### F-6: The mock worker script ships in the production build

`public/mockServiceWorker.js`

Vite copies everything in `public/` to `dist/`. The script is never started in production, so the effect is one unused 20 kB file. This matters only if the app is deployed, which is a non-goal.

### Requirements Check

"Test" means a committed test covers it. "Probe" means it was checked only with a temporary test on a copy outside the repository.

| Requirement | Result | Evidence |
| --- | --- | --- |
| AC-1 to AC-3: load, item fields, loading state | Met | Test |
| AC-4, AC-5: request error and retry | Met | Test |
| AC-6 to AC-8: status filter | Met | Test |
| AC-9: create form | Met | Test |
| AC-10: title rules | Met | Test for trimming and a 2-character title; probe for 3, 80, 81, and whitespace only |
| AC-11: future date and time | Met | Test for a past date; probe for missing and current values |
| AC-12: invalid input sends no request | Met | Test |
| AC-13: no duplicate submission | Met | Test |
| AC-14: created session is visible | Met | Test, including the filter reset (A-3) |
| C-1: replaceable request boundary | Met | Only `src/sessions/api.ts` calls `fetch`; there is no backend |
| C-2: existing stack, unrelated files unchanged | Met, by inspection | Only approved dependencies were added; there is no baseline commit to compare against |
| C-3: documented start command | Met | `README.md` documents `npm run dev`; it was not run in this review |
| Non-goals | Respected | No search, pagination, details, editing, or deletion |

### Checks Run

| Check | Result |
| --- | --- |
| `npm run lint` | 0 errors, 1 warning: an unused `eslint-disable` in the generated worker file, as the plan expected |
| `npx tsc -b` | Passed |
| `npm test` | 4 of 4 passed |
| Temporary tests with the React Compiler enabled | Passed, along with the 4 committed tests |
| Deliberately removing the duplicate-submit guard, on a copy | The create test failed, as it should |
| Deliberately sending a request on invalid input, on a copy | The validation test failed, as it should |

### Code Quality

- State has a single owner, and the visible list is derived rather than stored twice.
- The list request is cancelled on cleanup, so late responses cannot overwrite newer state.
- API responses are checked before use.
- The code is small, with no unneeded abstractions or libraries.

### Not Verified

- The app was not opened in a browser, so the mock worker, date picker, layout, and visual states are unconfirmed (E-2).
- `npm run build` was not rerun in this review.
