import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { createSession } from './api'
import type { Session } from './types'
import { validateNewSession, type SessionFormErrors } from './validation'

type CreateSessionFormProps = {
  onCreated: (session: Session) => void
}

export function CreateSessionForm({ onCreated }: CreateSessionFormProps) {
  const titleRef = useRef<HTMLInputElement>(null)
  const startsAtRef = useRef<HTMLInputElement>(null)
  const isPendingRef = useRef(false)
  const [isPending, setIsPending] = useState(false)
  const [errors, setErrors] = useState<SessionFormErrors>({})
  const [hasRequestError, setHasRequestError] = useState(false)

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isPendingRef.current) return

    const result = validateNewSession(
      titleRef.current?.value ?? '',
      startsAtRef.current?.value ?? '',
      Date.now(),
    )
    setHasRequestError(false)

    if (!result.ok) {
      setErrors(result.errors)
      const firstInvalid =
        result.errors.title !== undefined ? titleRef : startsAtRef
      firstInvalid.current?.focus()
      return
    }

    setErrors({})
    isPendingRef.current = true
    setIsPending(true)

    let created: Session
    try {
      created = await createSession(result.value)
    } catch {
      isPendingRef.current = false
      setIsPending(false)
      setHasRequestError(true)
      return
    }
    onCreated(created)
  }

  return (
    <form
      className="session-form"
      aria-label="Create session"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="field">
        <label htmlFor="session-title">Title</label>
        <input
          ref={titleRef}
          id="session-title"
          name="title"
          type="text"
          readOnly={isPending}
          autoComplete="off"
          aria-invalid={errors.title !== undefined}
          aria-describedby="session-title-error"
        />
        <p id="session-title-error" className="error" aria-live="polite">
          {errors.title}
        </p>
      </div>

      <div className="field">
        <label htmlFor="session-starts-at">Start date and time</label>
        <input
          ref={startsAtRef}
          id="session-starts-at"
          name="startsAt"
          type="datetime-local"
          readOnly={isPending}
          autoComplete="off"
          aria-invalid={errors.startsAt !== undefined}
          aria-describedby="session-starts-at-error"
        />
        <p id="session-starts-at-error" className="error" aria-live="polite">
          {errors.startsAt}
        </p>
      </div>

      {hasRequestError ? (
        <p className="error" role="alert">
          The session could not be created. Try again.
        </p>
      ) : null}

      <button type="submit" disabled={isPending}>
        {isPending ? 'Saving…' : 'Save session'}
      </button>
    </form>
  )
}
