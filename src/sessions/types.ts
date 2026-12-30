export const SESSION_STATUSES = ['Scheduled', 'Completed', 'Cancelled'] as const

export type SessionStatus = (typeof SESSION_STATUSES)[number]

export type Session = {
  id: string
  title: string
  status: SessionStatus
  /** UTC ISO 8601 */
  startsAt: string
}

export type NewSession = Pick<Session, 'title' | 'startsAt'>
