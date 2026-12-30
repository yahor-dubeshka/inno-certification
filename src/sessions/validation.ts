import type { NewSession } from './types'

const TITLE_MIN_LENGTH = 3
const TITLE_MAX_LENGTH = 80

export type SessionFormErrors = { title?: string; startsAt?: string }

type ValidationResult =
  | { ok: true; value: NewSession }
  | { ok: false; errors: SessionFormErrors }

/** `rawStartsAt` is a `datetime-local` value, so it is read as local time. */
export function validateNewSession(
  rawTitle: string,
  rawStartsAt: string,
  now: number,
): ValidationResult {
  const errors: SessionFormErrors = {}

  const title = rawTitle.trim()
  if (title.length < TITLE_MIN_LENGTH || title.length > TITLE_MAX_LENGTH) {
    errors.title = `Enter a title between ${TITLE_MIN_LENGTH} and ${TITLE_MAX_LENGTH} characters.`
  }

  const startsAt = new Date(rawStartsAt)
  if (Number.isNaN(startsAt.getTime())) {
    errors.startsAt = 'Enter a start date and time.'
  } else if (startsAt.getTime() <= now) {
    errors.startsAt = 'Choose a start date and time in the future.'
  }

  if (errors.title !== undefined || errors.startsAt !== undefined) {
    return { ok: false, errors }
  }
  return { ok: true, value: { title, startsAt: startsAt.toISOString() } }
}
