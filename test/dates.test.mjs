import assert from 'node:assert/strict'
import test from 'node:test'

import {
  addDays,
  addMonths,
  endOfWeek,
  isDateInMonth,
  isDateInWeek,
  isDateKey,
  isMonthKey,
  monthEnd,
  startOfWeek,
} from '../lib/dates.js'

test('date and month keys are validated as calendar values', () => {
  assert.equal(isDateKey('2026-12-24'), true)
  assert.equal(isDateKey('2026-02-29'), false)
  assert.equal(isDateKey('2028-02-29'), true)
  assert.equal(isDateKey('2026-13-01'), false)
  assert.equal(isMonthKey('2026-12'), true)
  assert.equal(isMonthKey('2026-13'), false)
})

test('weeks run from Monday through Sunday', () => {
  assert.equal(startOfWeek('2026-12-24'), '2026-12-21')
  assert.equal(startOfWeek('2026-12-21'), '2026-12-21')
  assert.equal(startOfWeek('2026-12-27'), '2026-12-21')
  assert.equal(startOfWeek('2026-12-28'), '2026-12-28')
  assert.equal(endOfWeek('2026-12-24'), '2026-12-27')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2026-03-01', -1), '2026-02-28')
})

test('months and period membership handle year and leap boundaries', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01')
  assert.equal(addMonths('2027-01', -1), '2026-12')
  assert.equal(monthEnd('2026-02'), '2026-02-28')
  assert.equal(monthEnd('2028-02'), '2028-02-29')
  assert.equal(isDateInWeek('2026-12-27', '2026-12-21'), true)
  assert.equal(isDateInWeek('2026-12-28', '2026-12-21'), false)
  assert.equal(isDateInMonth('2026-12-31', '2026-12'), true)
  assert.equal(isDateInMonth('2027-01-01', '2026-12'), false)
})
