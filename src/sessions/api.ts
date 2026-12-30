import { SESSION_STATUSES, type NewSession, type Session } from './types'

const SESSIONS_URL = '/api/sessions'

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false
  const { id, title, status, startsAt } = value as Record<string, unknown>
  return (
    typeof id === 'string' &&
    typeof title === 'string' &&
    SESSION_STATUSES.some((known) => known === status) &&
    typeof startsAt === 'string' &&
    !Number.isNaN(Date.parse(startsAt))
  )
}

async function requestJson(init?: RequestInit): Promise<unknown> {
  const response = await fetch(SESSIONS_URL, init)
  if (!response.ok) {
    throw new Error(`Sessions request failed with status ${response.status}`)
  }
  return response.json()
}

export async function listSessions(signal: AbortSignal): Promise<Session[]> {
  const data = await requestJson({ signal })
  if (!Array.isArray(data) || !data.every(isSession)) {
    throw new Error('Unexpected sessions response')
  }
  return data
}

export async function createSession(input: NewSession): Promise<Session> {
  const data = await requestJson({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!isSession(data)) {
    throw new Error('Unexpected created session response')
  }
  return data
}
