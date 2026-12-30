// Provisional mock: these endpoints and fields are not a confirmed backend contract.
import { delay } from 'msw'
import { http, HttpResponse } from 'msw/http'
import type { NewSession, Session } from '../sessions/types'

const RESPONSE_DELAY_MS = 600
const DAY_MS = 24 * 60 * 60 * 1000

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString()
}

let sessions: Session[] = [
  {
    id: 'seed-1',
    title: 'React Fundamentals',
    status: 'Scheduled',
    startsAt: daysFromNow(3),
  },
  {
    id: 'seed-2',
    title: 'Accessible Forms Workshop',
    status: 'Scheduled',
    startsAt: daysFromNow(10),
  },
  {
    id: 'seed-3',
    title: 'TypeScript Basics',
    status: 'Completed',
    startsAt: daysFromNow(-7),
  },
  {
    id: 'seed-4',
    title: 'Testing Clinic',
    status: 'Cancelled',
    startsAt: daysFromNow(5),
  },
]

export const handlers = [
  http.get('/api/sessions', async () => {
    await delay(RESPONSE_DELAY_MS)
    return HttpResponse.json(sessions)
  }),
  http.post<never, NewSession>('/api/sessions', async ({ request }) => {
    const { title, startsAt } = await request.json()
    await delay(RESPONSE_DELAY_MS)
    const created: Session = {
      id: crypto.randomUUID(),
      title,
      status: 'Scheduled',
      startsAt,
    }
    sessions = [...sessions, created]
    return HttpResponse.json(created, { status: 201 })
  }),
]
