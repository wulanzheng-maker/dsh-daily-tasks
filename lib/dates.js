/**
 * Calendar-date helpers.
 *
 * A date in this plugin is a local calendar day (`YYYY-MM-DD`), never a UTC
 * timestamp. A week starts on Monday; a month is `YYYY-MM`.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const MONTH_RE = /^(\d{4})-(\d{2})$/
const DAY_MS = 86_400_000

function parseDateParts(value) {
  if (typeof value !== 'string') return null
  const match = DATE_RE.exec(value)
  if (match === null) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

function formatUtcParts(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function isDateKey(value) {
  return parseDateParts(value) !== null
}

export function isMonthKey(value) {
  if (typeof value !== 'string') return false
  const match = MONTH_RE.exec(value)
  if (match === null) return false
  const year = Number(match[1])
  const month = Number(match[2])
  return year >= 1000 && year <= 9999 && month >= 1 && month <= 12
}

export function localDateKey(date = new Date()) {
  return formatUtcParts(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

export function monthOf(dateKey) {
  return isDateKey(dateKey) ? dateKey.slice(0, 7) : null
}

export function addDays(dateKey, amount) {
  if (!isDateKey(dateKey)) throw new TypeError(`Invalid date: ${dateKey}`)
  const { year, month, day } = parseDateParts(dateKey)
  const next = new Date(Date.UTC(year, month - 1, day) + amount * DAY_MS)
  return formatUtcParts(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate())
}

/** Monday of the ISO-style week containing `dateKey`. */
export function startOfWeek(dateKey) {
  if (!isDateKey(dateKey)) throw new TypeError(`Invalid date: ${dateKey}`)
  const { year, month, day } = parseDateParts(dateKey)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  const daysSinceMonday = (weekday + 6) % 7
  return addDays(dateKey, -daysSinceMonday)
}

export function endOfWeek(dateKey) {
  return addDays(startOfWeek(dateKey), 6)
}

export function addWeeks(dateKey, amount) {
  return addDays(startOfWeek(dateKey), amount * 7)
}

export function monthStart(monthKey) {
  if (!isMonthKey(monthKey)) throw new TypeError(`Invalid month: ${monthKey}`)
  return `${monthKey}-01`
}

export function monthEnd(monthKey) {
  if (!isMonthKey(monthKey)) throw new TypeError(`Invalid month: ${monthKey}`)
  const [year, month] = monthKey.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return `${monthKey}-${String(lastDay).padStart(2, '0')}`
}

export function addMonths(monthKey, amount) {
  if (!isMonthKey(monthKey)) throw new TypeError(`Invalid month: ${monthKey}`)
  const [year, month] = monthKey.split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1 + amount, 1))
  return `${String(next.getUTCFullYear()).padStart(4, '0')}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Whether `dateKey` falls inside a weekly parent's Monday–Sunday period. */
export function isDateInWeek(dateKey, weekStartKey) {
  return isDateKey(dateKey) && isDateKey(weekStartKey) &&
    dateKey >= weekStartKey && dateKey <= addDays(weekStartKey, 6)
}

export function isDateInMonth(dateKey, monthKey) {
  return isDateKey(dateKey) && isMonthKey(monthKey) && dateKey.startsWith(`${monthKey}-`)
}

export { parseDateParts }
