import { expect, test } from 'vitest'
import { validateNewSession } from './validation'

const now = new Date('2030-01-01T10:00').getTime()
const futureStart = '2030-01-01T10:01'

const titleError = 'Enter a title between 3 and 80 characters.'
const missingStartError = 'Enter a start date and time.'
const pastStartError = 'Choose a start date and time in the future.'

test.each([
  ['3 characters', 'abc'],
  ['80 characters', 'a'.repeat(80)],
  ['80 characters after trimming', ` ${'a'.repeat(80)} `],
])('accepts a title of %s', (_case, title) => {
  expect(validateNewSession(title, futureStart, now)).toEqual({
    ok: true,
    value: { title: title.trim(), startsAt: new Date(futureStart).toISOString() },
  })
})

test.each([
  ['2 characters', 'ab'],
  ['81 characters', 'a'.repeat(81)],
  ['only whitespace', '     '],
])('rejects a title of %s', (_case, title) => {
  expect(validateNewSession(title, futureStart, now)).toEqual({
    ok: false,
    errors: { title: titleError },
  })
})

test.each([
  ['missing', '', missingStartError],
  ['in the past', '2030-01-01T09:59', pastStartError],
  ['equal to the current time', '2030-01-01T10:00', pastStartError],
])('rejects a start that is %s', (_case, startsAt, message) => {
  expect(validateNewSession('abc', startsAt, now)).toEqual({
    ok: false,
    errors: { startsAt: message },
  })
})
