import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, expect, test } from 'vitest'
import { SessionsWorkspace } from './SessionsWorkspace'
import type { NewSession, Session } from './types'

const sessions: Session[] = [
  { id: '1', title: 'Alpha', status: 'Scheduled', startsAt: '2099-03-01T09:00:00.000Z' },
  { id: '2', title: 'Bravo', status: 'Completed', startsAt: '2020-03-01T09:00:00.000Z' },
  { id: '3', title: 'Charlie', status: 'Cancelled', startsAt: '2099-04-01T09:00:00.000Z' },
]

const server = setupServer(
  http.get('/api/sessions', () => HttpResponse.json(sessions)),
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())

async function findTitles() {
  const list = await screen.findByRole('list', { name: 'Sessions' })
  return within(list)
    .getAllByRole('heading')
    .map((heading) => heading.textContent)
}

test('loads sessions and filters them by status', async () => {
  const user = userEvent.setup()
  render(<SessionsWorkspace />)

  expect(screen.getByText('Loading sessions…')).toBeTruthy()
  expect(await findTitles()).toEqual(['Alpha', 'Bravo', 'Charlie'])
  expect(screen.queryByText('Loading sessions…')).toBeNull()

  const firstItem = within(screen.getAllByRole('listitem')[0])
  expect(firstItem.getByText('Scheduled')).toBeTruthy()
  expect(firstItem.getByText(/2099/)).toBeTruthy()

  const filter = screen.getByLabelText<HTMLSelectElement>('Status')
  expect(filter.value).toBe('All')

  await user.selectOptions(filter, 'Completed')
  expect(await findTitles()).toEqual(['Bravo'])

  await user.selectOptions(filter, 'All')
  expect(await findTitles()).toEqual(['Alpha', 'Bravo', 'Charlie'])
})

test('recovers from a failed list request', async () => {
  server.use(
    http.get('/api/sessions', () => new HttpResponse(null, { status: 500 }), {
      once: true,
    }),
  )
  const user = userEvent.setup()
  render(<SessionsWorkspace />)

  expect((await screen.findByRole('alert')).textContent).toContain(
    'Sessions could not be loaded',
  )
  expect(screen.queryByRole('list')).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await findTitles()).toEqual(['Alpha', 'Bravo', 'Charlie'])
  expect(screen.queryByRole('alert')).toBeNull()
})

test('creates a session once and keeps it visible', async () => {
  const received: NewSession[] = []
  let respond = () => {}
  const held = new Promise<void>((resolve) => {
    respond = resolve
  })
  server.use(
    http.post<never, NewSession>('/api/sessions', async ({ request }) => {
      const input = await request.json()
      received.push(input)
      await held
      return HttpResponse.json(
        { ...input, id: 'new', status: 'Scheduled' },
        { status: 201 },
      )
    }),
  )
  const user = userEvent.setup()
  render(<SessionsWorkspace />)

  const filter = await screen.findByLabelText<HTMLSelectElement>('Status')
  await user.selectOptions(filter, 'Completed')
  await user.click(screen.getByRole('button', { name: 'Create session' }))
  const titleInput = screen.getByLabelText<HTMLInputElement>('Title')
  const startsAtInput = screen.getByLabelText<HTMLInputElement>('Start date and time')
  expect(document.activeElement).toBe(titleInput)
  await user.type(titleInput, '  Delta  ')
  await user.type(startsAtInput, '2099-01-02T10:30')
  await user.click(screen.getByRole('button', { name: 'Save session' }))

  const pendingButton = await screen.findByRole<HTMLButtonElement>('button', {
    name: 'Saving…',
  })
  expect(pendingButton.disabled).toBe(true)
  expect(startsAtInput.readOnly).toBe(true)
  await user.type(titleInput, 'edited')
  expect(titleInput.value).toBe('  Delta  ')
  // Submit the form directly to bypass the disabled button.
  fireEvent.submit(screen.getByRole('form', { name: 'Create session' }))
  respond()

  const title = await screen.findByRole('heading', { name: 'Delta' })
  const startsAt = new Date('2099-01-02T10:30').toISOString()
  expect(received).toEqual([{ title: 'Delta', startsAt }])
  expect(filter.value).toBe('All')
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Create session' }),
  )

  const item = title.closest('li')!
  expect(within(item).getByText('Scheduled')).toBeTruthy()
  expect(item.querySelector('time')?.dateTime).toBe(startsAt)
  expect(within(item).getByText(/2099/)).toBeTruthy()
})

test('rejects invalid input without sending a request', async () => {
  let requestCount = 0
  server.use(
    http.post('/api/sessions', () => {
      requestCount += 1
      return new HttpResponse(null, { status: 500 })
    }),
  )
  const user = userEvent.setup()
  render(<SessionsWorkspace />)

  await user.click(await screen.findByRole('button', { name: 'Create session' }))
  await user.type(screen.getByLabelText('Title'), ' ab ')
  await user.type(screen.getByLabelText('Start date and time'), '2020-01-02T10:30')
  await user.click(screen.getByRole('button', { name: 'Save session' }))

  expect(screen.getByText('Enter a title between 3 and 80 characters.')).toBeTruthy()
  expect(screen.getByText('Choose a start date and time in the future.')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Save session' })).toBeTruthy()
  expect(requestCount).toBe(0)
})

test('keeps entered values after a failed create and allows a retry', async () => {
  let requestCount = 0
  server.use(
    http.post<never, NewSession>('/api/sessions', async ({ request }) => {
      requestCount += 1
      if (requestCount === 1) return new HttpResponse(null, { status: 500 })
      const input = await request.json()
      return HttpResponse.json(
        { ...input, id: 'new', status: 'Scheduled' },
        { status: 201 },
      )
    }),
  )
  const user = userEvent.setup()
  render(<SessionsWorkspace />)

  await user.click(await screen.findByRole('button', { name: 'Create session' }))
  const titleInput = screen.getByLabelText<HTMLInputElement>('Title')
  const startsAtInput = screen.getByLabelText<HTMLInputElement>('Start date and time')
  await user.type(titleInput, 'Delta')
  await user.type(startsAtInput, '2099-01-02T10:30')
  await user.click(screen.getByRole('button', { name: 'Save session' }))

  expect((await screen.findByRole('alert')).textContent).toContain(
    'The session could not be created',
  )
  expect(titleInput.value).toBe('Delta')
  expect(startsAtInput.value).toBe('2099-01-02T10:30')
  expect(titleInput.readOnly).toBe(false)
  expect(startsAtInput.readOnly).toBe(false)

  await user.click(screen.getByRole('button', { name: 'Save session' }))

  expect(await screen.findByRole('heading', { name: 'Delta' })).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(requestCount).toBe(2)
})
