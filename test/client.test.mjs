import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'

class FakeComponent {
  constructor(props) {
    this.props = props
  }
  setState() {}
}

const fakeReact = {
  createElement: () => null,
  useState: () => [undefined, () => {}],
  useEffect: () => {},
  useMemo: (factory) => factory(),
  useCallback: (fn) => fn,
  useRef: () => ({ current: null }),
  Component: FakeComponent,
}

test('the browser module registers its two slots and matching dictionaries', async () => {
  let loaded = null
  globalThis.window = { __ModuleLoader__: { load: (definition) => { loaded = definition } } }
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
  assert.ok(loaded)
  assert.equal(loaded.id, '@wulanzheng-maker/dsh-daily-tasks')

  const plugin = loaded.factory((name) => {
    assert.equal(name, 'react')
    return fakeReact
  })
  assert.deepEqual(plugin.inject, ['slots', 'locale'])

  const dictionaries = []
  const registrations = {}
  const injected = []
  const ctx = {
    effect(work) {
      return work()
    },
    locale: {
      register(namespace, values) {
        dictionaries.push({ namespace, values })
        return () => {}
      },
    },
    slots: {
      inject(name, work) {
        injected.push(name)
        return work()
      },
      register(definition, component) {
        registrations[definition.name] = { definition, component }
        return () => {}
      },
    },
  }
  plugin.apply(ctx)

  assert.deepEqual(injected.sort(), ['main', 'sidebar.panellist'])
  assert.equal(registrations.main.definition.key, 'daily-tasks')
  assert.equal(registrations['sidebar.panellist'].definition.id, 'daily-tasks')
  assert.equal(typeof registrations['sidebar.panellist'].definition.label, 'function')
  assert.equal(dictionaries.length, 1)
  assert.equal(dictionaries[0].namespace, 'daily-tasks')
  const { zh, en } = dictionaries[0].values
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  for (let day = 0; day < 7; day += 1) assert.equal(typeof zh[`weekday.${day}`], 'string')
  for (let month = 0; month < 12; month += 1) assert.equal(typeof zh[`month.${month}`], 'string')
  for (const view of ['today', 'week', 'month']) assert.equal(typeof zh[`view.${view}`], 'string')
})

// The today view renders one row per *daily* task, but its goal sidebar needs
// the whole task list to roll weekly/monthly progress up from subtasks. A
// second `tasks,` shorthand in the same props object silently shadowed
// `tasks: daily` once and handed weekly goals to a day row, which crashed the
// panel on `date.split`. Keep both props distinct.
function topLevelKeys(source, marker) {
  const start = source.indexOf(marker)
  assert.ok(start >= 0, `missing ${marker}`)
  let i = source.indexOf('{', start + marker.length - 1)
  let depth = 0
  let token = ''
  let inValue = false
  const keys = []
  for (; i < source.length; i += 1) {
    const ch = source[i]
    if (ch === "'" || ch === '"' || ch === '`') {
      token = ''
      for (i += 1; i < source.length; i += 1) {
        if (source[i] === '\\') i += 1
        else if (source[i] === ch) break
      }
      continue
    }
    if (ch === '/' && source[i + 1] === '/') {
      token = ''
      i = source.indexOf('\n', i) - 1
      continue
    }
    if (ch === '/' && source[i + 1] === '*') {
      token = ''
      i = source.indexOf('*/', i) + 1
      continue
    }
    if (ch === '{' || ch === '[' || ch === '(') { depth += 1; token = ''; continue }
    if (ch === '}' || ch === ']' || ch === ')') {
      depth -= 1
      token = ''
      if (depth === 0) break
      continue
    }
    if (depth !== 1) continue
    if (ch === ',') {
      if (!inValue && token) keys.push(token)
      token = ''
      inValue = false
      continue
    }
    if (inValue) continue
    if (ch === ':') { if (token) keys.push(token); token = ''; inValue = true; continue }
    if (/[\w$]/.test(ch)) token += ch
    else token = ''
  }
  return keys
}

test('the today view keeps today’s rows and the full task list on separate props', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const start = source.indexOf('h(DailyView, {')
  const end = source.indexOf('h(GoalBoard, {', start)
  assert.ok(start > 0 && end > start, 'Panel should render DailyView for the today view')
  const call = source.slice(start, end)
  const keys = topLevelKeys(source, 'h(DailyView, {')
  const duplicates = keys.filter((key, index) => keys.indexOf(key) !== index)
  assert.deepEqual(duplicates, [], `duplicate props on DailyView: ${duplicates.join(', ')}`)
  assert.match(call, /\btasks: daily,/)
  assert.match(call, /\ballTasks: tasks,/)
  assert.match(source, /h\(GoalSide, \{ kind: 'weekly', goals: weekGoals, tasks: allTasks,/)
  assert.match(source, /h\(GoalSide, \{ kind: 'monthly', goals: monthGoals, tasks: allTasks,/)
})

test('the calendar sits at the bottom of the side and metrics cover the whole month', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const aside = source.slice(source.indexOf("h('aside', { className: 'dt-side' }"), source.indexOf('function GoalBoard('))
  const order = ['h(CapacityCard, {', "h(GoalSide, { kind: 'weekly'", "h(GoalSide, { kind: 'monthly'", 'h(CalendarCard, {']
    .map((marker) => aside.indexOf(marker))
  assert.ok(order.every((index) => index >= 0), 'right column should keep all four cards')
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'cards should be capacity, weekly, monthly, calendar')
  assert.doesNotMatch(aside, /dt-side-tip/, 'the old tip under the goals is gone; the calendar takes that slot')
  assert.doesNotMatch(source, /dt-calendar-dots|dt-calendar-dot\b/, 'old dot markers are replaced by done/total counts')

  // The calendar must never replace the selected date when only browsing months.
  const calendar = source.slice(source.indexOf('function CalendarCard('), source.indexOf('function DailyView('))
  assert.doesNotMatch(calendar, /onPick\((?:month|todayMonth)/, 'month navigation must not pick a date')
  assert.match(calendar, /calendarMonthStats\(month, tasks, todayKey, nowMinutes\)/)
  assert.match(calendar, /\$\{doneCount\}\/\$\{dayTasks\.length\}/)

  // Month stats: done/total over every daily task dated in the month (future
  // included), overdue by the same status rule as the rows, perfect days only
  // when the day has tasks and every one is done.
  const version = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version
  const hostSource = await readFile(new URL('../index.js', import.meta.url), 'utf8')
  assert.equal(version, hostSource.match(/const VERSION = '([^']+)'/)[1])
})

// The calendar math is defined inside the browser factory, so evaluate the
// smallest closed set of real functions from the source in a VM context.
function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`)
  assert.ok(start >= 0, `missing function ${name}`)
  let i = source.indexOf('{', start)
  let depth = 0
  for (; i < source.length; i += 1) {
    const ch = source[i]
    if (ch === "'" || ch === '"' || ch === '`') {
      for (i += 1; i < source.length; i += 1) {
        if (source[i] === '\\') i += 1
        else if (source[i] === ch) break
      }
      continue
    }
    if (ch === '/' && source[i + 1] === '/') { i = source.indexOf('\n', i) - 1; continue }
    if (ch === '/' && source[i + 1] === '*') { i = source.indexOf('*/', i) + 1; continue }
    if (ch === '{') depth += 1
    else if (ch === '}') {
      depth -= 1
      if (depth === 0) return source.slice(start, i + 1)
    }
  }
  throw new Error(`unterminated function ${name}`)
}

test('calendarMonthStats counts every daily task in the month and reuses the overdue rule', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const context = vm.createContext({})
  vm.runInContext([
    extractFunction(source, 'timeToMinutes'),
    extractFunction(source, 'chainCompare'),
    extractFunction(source, 'blockedTaskIds'),
    extractFunction(source, 'dailyStatus'),
    'function percent(done, total) { return total > 0 ? Math.round((done / total) * 100) : 0 }',
    extractFunction(source, 'calendarMonthStats'),
  ].join('\n'), context)

  const tasks = [
    { kind: 'daily', date: '2026-12-01', done: true },
    { kind: 'daily', date: '2026-12-02', done: true },
    { kind: 'daily', date: '2026-12-02', done: true },
    { kind: 'daily', date: '2026-12-28', done: false },
    { kind: 'daily', date: '2026-12-29', done: false, startTime: '08:40', endTime: '09:00' },
    { kind: 'daily', date: '2026-12-29', done: false, startTime: '09:00', endTime: '11:00' },
    { kind: 'daily', date: '2026-12-30', done: false },
    { kind: 'daily', date: '2027-01-01', done: false },
    { kind: 'weekly', date: '2026-12-20', weekStart: '2026-12-14', done: false },
  ]
  const stats = vm.runInContext('calendarMonthStats("2026-12", tasks, "2026-12-29", 570)', Object.assign(context, { tasks }))
  // Two all-done days: Dec 1 (1/1) and Dec 2 (2/2). Dec 29 is not perfect.
  assert.deepEqual({ ...stats }, { total: 7, done: 3, overdue: 2, rate: 43, activeDays: 5, perfectDays: 2 })

  // 09:00 end at 09:00 sharp is already overdue (same as dailyStatus rows).
  Object.assign(context, { tasks })
  assert.equal(vm.runInContext('calendarMonthStats("2026-12", tasks, "2026-12-29", 539).overdue', context), 1)
  assert.equal(vm.runInContext('calendarMonthStats("2026-12", tasks, "2026-12-29", 540).overdue', context), 2)
  const todayOnly = [{ kind: 'daily', date: '2026-12-29', done: false, startTime: '08:40', endTime: '09:00' }]
  Object.assign(context, { tasks: todayOnly })
  assert.equal(vm.runInContext('calendarMonthStats("2026-12", tasks, "2026-12-29", 539).overdue', context), 0)
  assert.equal(vm.runInContext('calendarMonthStats("2026-12", tasks, "2026-12-29", 540).overdue', context), 1)
  Object.assign(context, { tasks })

  // Empty month: zero everything, no NaN.
  const empty = vm.runInContext('calendarMonthStats("2026-11", tasks, "2026-12-29", 570)', Object.assign(context, { tasks }))
  assert.deepEqual({ ...empty }, { total: 0, done: 0, overdue: 0, rate: 0, activeDays: 0, perfectDays: 0 })
})

test('sequential steps, skipped tasks, and overdue recovery follow the new rules', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const context = vm.createContext({})
  vm.runInContext([
    extractFunction(source, 'timeToMinutes'),
    extractFunction(source, 'chainCompare'),
    extractFunction(source, 'blockedTaskIds'),
    extractFunction(source, 'dailyStatus'),
    'function percent(done, total) { return total > 0 ? Math.round((done / total) * 100) : 0 }',
    extractFunction(source, 'goalProgressOf'),
    extractFunction(source, 'calendarMonthStats'),
  ].join('\n'), context)

  const tasks = [
    { id: 'goal', kind: 'weekly', weekStart: '2026-12-21', sequential: true, done: false },
    { id: 's1', kind: 'daily', parentId: 'goal', date: '2026-12-23', order: 1, done: true },
    { id: 's2', kind: 'daily', parentId: 'goal', date: '2026-12-24', order: 2, done: false },
    { id: 's3', kind: 'daily', parentId: 'goal', date: '2026-12-25', order: 3, done: false },
    { id: 'dropped', kind: 'daily', parentId: 'goal', date: '2026-12-24', order: 4, done: false, skipped: true, skipKind: 'dropped' },
  ]
  Object.assign(context, { tasks })
  assert.deepEqual([...vm.runInContext('Array.from(blockedTaskIds(tasks)).sort()', context)], ['s3'])
  assert.equal(vm.runInContext('dailyStatus(tasks[2], "2026-12-26", 600, blockedTaskIds(tasks))', context), 'overdue')
  assert.equal(vm.runInContext('dailyStatus(tasks[3], "2026-12-26", 600, blockedTaskIds(tasks))', context), 'blocked')
  assert.equal(vm.runInContext('dailyStatus(tasks[4], "2026-12-26", 600, blockedTaskIds(tasks))', context), 'skipped')
  assert.equal(
    vm.runInContext('dailyStatus({ kind: "daily", date: "2026-12-24", done: false, skipped: true, skipKind: "missed" }, "2026-12-26", 600, new Set())', context),
    'missed',
  )
  assert.deepEqual({ ...vm.runInContext('goalProgressOf(tasks[0], tasks)', context) }, { done: 1, total: 3 })
  assert.deepEqual(
    { ...vm.runInContext('calendarMonthStats("2026-12", tasks, "2026-12-26", 600)', context) },
    { total: 3, done: 1, overdue: 1, rate: 33, activeDays: 3, perfectDays: 1 },
  )

  assert.match(source, /function OverdueSection\(/)
  assert.match(source, /onReschedule: rescheduleTask/)
  assert.match(source, /onSkip: skipTask/)
  assert.match(source, /onRestore: restoreTask/)
  assert.match(source, /dt-chain-banner/)
  assert.match(source, /data-on': sequential \? '1' : '0'/)
})
