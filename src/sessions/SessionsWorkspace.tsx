import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { listSessions } from './api'
import { CreateSessionForm } from './CreateSessionForm'
import { SESSION_STATUSES, type Session } from './types'

const FILTER_OPTIONS = ['All', ...SESSION_STATUSES] as const

type Filter = (typeof FILTER_OPTIONS)[number]

type RequestState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | { phase: 'loaded'; sessions: Session[] }

const startFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function SessionsWorkspace() {
  const [request, setRequest] = useState<RequestState>({ phase: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [filter, setFilter] = useState<Filter>('All')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const createButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    listSessions(controller.signal).then(
      (sessions) => {
        if (!controller.signal.aborted) setRequest({ phase: 'loaded', sessions })
      },
      () => {
        if (!controller.signal.aborted) setRequest({ phase: 'error' })
      },
    )
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setRequest({ phase: 'loading' })
    setAttempt((current) => current + 1)
  }

  function changeFilter(value: string) {
    const next = FILTER_OPTIONS.find((option) => option === value)
    if (next !== undefined) setFilter(next)
  }

  function handleCreated(created: Session) {
    // Flush so the create button is back in the page before it takes focus.
    flushSync(() => {
      setRequest((current) =>
        current.phase === 'loaded'
          ? { phase: 'loaded', sessions: [...current.sessions, created] }
          : current,
      )
      // Keep the new session visible even if the active filter would hide it.
      setFilter((current) => (current === created.status ? current : 'All'))
      setIsFormOpen(false)
    })
    createButtonRef.current?.focus()
  }

  function renderContent() {
    if (request.phase === 'loading') {
      return <p role="status">Loading sessions…</p>
    }

    if (request.phase === 'error') {
      return (
        <div className="request-error" role="alert">
          <p>Sessions could not be loaded. Check your connection and try again.</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      )
    }

    const visibleSessions =
      filter === 'All'
        ? request.sessions
        : request.sessions.filter((session) => session.status === filter)

    return (
      <>
        <div className="toolbar">
          <label>
            Status
            <select
              name="status"
              value={filter}
              onChange={(event) => changeFilter(event.target.value)}
            >
              {FILTER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          {isFormOpen ? null : (
            <button
              ref={createButtonRef}
              type="button"
              onClick={() => setIsFormOpen(true)}
            >
              Create session
            </button>
          )}
        </div>

        {isFormOpen ? <CreateSessionForm onCreated={handleCreated} /> : null}

        {visibleSessions.length === 0 ? (
          <p>No sessions to show.</p>
        ) : (
          <ul className="session-list" aria-label="Sessions">
            {visibleSessions.map((session) => (
              <li key={session.id}>
                <h2>{session.title}</h2>
                <p>{session.status}</p>
                <time dateTime={session.startsAt}>
                  {startFormat.format(new Date(session.startsAt))}
                </time>
              </li>
            ))}
          </ul>
        )}
      </>
    )
  }

  return (
    <main className="workspace">
      <h1>Training sessions</h1>
      {renderContent()}
    </main>
  )
}
