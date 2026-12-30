# TS-1: Training Sessions Workspace – Requirements

Sources: `TASK.md`, `PASS_CRITERIA.md`

## Goal

A trainer can view training sessions, filter them by status, and create a new session in one small frontend workspace.

## Acceptance Criteria

### List

- **AC-1** Opening the workspace requests sessions from the mock API and shows them in a list.
- **AC-2** Each session shows its title, status, and start date and time.
- **AC-3** While the list request is pending, a loading state is visible.
- **AC-4** If the list request fails, an understandable error message and a retry action are shown instead of the list.
- **AC-5** Retrying sends the request again; if it succeeds, the error disappears and the sessions are shown.

### Filter

- **AC-6** One status filter offers `All` and the available statuses. One option is active at a time, and `All` is the default.
- **AC-7** Selecting a status shows only sessions with that status.
- **AC-8** Selecting `All` shows every loaded session again.

### Create

- **AC-9** The user can open a create form with a title field and a start date and time field.
- **AC-10** The title is trimmed before validation and submission. Lengths of 3 and 80 characters are accepted; 2, 81, and whitespace-only are rejected.
- **AC-11** Date and time are both required and must be later than the moment of submission. A missing, past, or current value is rejected.
- **AC-12** An invalid submission sends no request and shows a message stating what to correct.
- **AC-13** While the create request is pending, further submission attempts send no additional request.
- **AC-14** After a successful request, the created session appears in the visible list, without a page reload, with its trimmed title, status, and chosen start date and time.

## Constraints

- **C-1** Mock data is reached only through an HTTP client or an equivalent replaceable request boundary. No backend service is built.
- **C-2** The existing framework, package manager, and scripts are used. Unrelated code and configuration stay unchanged.
- **C-3** The application starts with a documented repository command.

## Required Evidence

- **E-1** At least one automated behavior-level test covers filtering or successful creation, and it passes.
- **E-2** The list, filter, and create flow is exercised once in a real browser, and what was actually observed is recorded.
- **E-3** Checks that failed or were not performed are reported as such.

## Non-Goals

- Session details, drawers, deep links, editing, or deletion
- Search, multiple filters, or pagination
- Full API contract or scenario matrix
- Exhaustive responsive or accessibility validation, screenshot sets, or full test coverage
- CI, deployment, or a public URL
- Strict TypeScript migration or unrelated refactoring

## Repository Facts

- The repository is a single React, TypeScript, and Vite application; `npm run dev` is the existing start script.
- `package.json` contains no test runner or HTTP mock. `TASK.md` allows MSW or another conventional HTTP mock when none exists. E-1 needs test tooling to be added.

## Assumptions

`TASK.md` does not specify these points. Each default applies unless the developer changes it.

- **A-1** The statuses are `Scheduled`, `Completed`, and `Cancelled`.
- **A-2** A new session is always `Scheduled`; the form has no status field.
- **A-3** If the active filter would hide a newly created session, the filter returns to `All` so that AC-14 holds.
- **A-4** If the create request fails, the form keeps the entered values, shows an error message, and allows resubmission.
- **A-5** Dates and times are entered and displayed in the browser's local time zone.
- **A-6** Created sessions do not need to survive a page reload.

## Open Questions

None blocking. A-1 to A-4 are product choices for the developer to confirm or change.

## Readiness

Ready, based on the assumptions above.
