window.__ModuleLoader__.load({
  id: '@wulanzheng-maker/dsh-daily-tasks',

  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useCallback, useRef } = React

    const SLOT_ID = 'daily-tasks'
    const LOCALE_NS = 'daily-tasks'
    const API = 'api/daily-tasks'
    const SUNDAY_RESET_HOUR = 20
    let activeLang = 'zh'

    // ------------------------------------------------------------------ copy

    const zh = {
      'entry.label': '日常任务',
      'brand.subtitle': '把周目标、月目标拆成每天的小事',
      'view.today': '今天',
      'view.week': '本周',
      'view.month': '本月',
      'nav.prev': '上一个',
      'nav.next': '下一个',
      'nav.today': '今天',
      'nav.thisWeek': '本周',
      'nav.thisMonth': '本月',
      'view.kicker.today': '今天 · {weekday}',
      'view.kicker.day': '每日计划 · {weekday}',
      'view.kicker.week': '本周目标',
      'view.kicker.otherWeek': '周目标',
      'view.kicker.month': '本月目标',
      'view.kicker.otherMonth': '月目标',
      'weekday.0': '周日',
      'weekday.1': '周一',
      'weekday.2': '周二',
      'weekday.3': '周三',
      'weekday.4': '周四',
      'weekday.5': '周五',
      'weekday.6': '周六',
      'month.0': '1月',
      'month.1': '2月',
      'month.2': '3月',
      'month.3': '4月',
      'month.4': '5月',
      'month.5': '6月',
      'month.6': '7月',
      'month.7': '8月',
      'month.8': '9月',
      'month.9': '10月',
      'month.10': '11月',
      'month.11': '12月',
      'action.refresh': '刷新',
      'action.retry': '重新加载',
      'action.edit': '编辑',
      'action.delete': '删除',
      'action.confirmDelete': '确认删除',
      'action.drop': '放弃',
      'action.reschedule': '改期',
      'action.restore': '恢复',
      'action.cancel': '取消',
      'action.save': '保存',
      'action.add': '添加',
      'action.addTask': '添加任务',
      'action.addGoalWeek': '添加周目标',
      'action.addGoalMonth': '添加月目标',
      'action.addSubtask': '拆解',
      'action.goDecompose': '去拆解',
      'action.markDone': '标为完成',
      'action.reopen': '取消完成',
      'action.close': '关闭',
      'loading': '正在读取你的任务…',
      'loading.errorTitle': '任务没有加载出来',
      'loading.refreshErrorTitle': '刷新失败，正在显示上次加载的数据',
      'saving': '正在保存…',
      'refreshing': '正在刷新…',
      'error.network': '连接不到日常任务服务，请确认插件已启用。',
      'error.badResponse': '日常任务服务返回了无法识别的内容。',
      'error.unknown': '操作失败，请稍后重试。',
      'error.invalid': '操作内容不符合要求，请检查后再试。',
      'error.notFound': '没有找到这条任务，可能已经被删除或刷新了。',
      'error.conflict': '任务状态发生了冲突，请刷新后再试。',
      'error.forbidden': '当前页面无法访问本机的日常任务。',
      'error.tooLarge': '提交的内容太大了。',
      'error.corrupt': '任务文件读取失败，原数据没有被覆盖。',
      'error.internal': '保存失败，请稍后重试。',
      'error.recurrenceClosed': '本周的循环时段已结束，请周一重新设置；也可以改用长期循环。',
      'error.recurrenceOutsideWeek': '本周循环只能设在本周的任务上；想从以后的日期开始重复，请选长期循环。',
      'error.recurrencePast': '长期循环不能设在过去日期的任务上；补记的旧任务可以选不循环或本周循环。',
      'error.blocked': '前一步还没完成，请先完成上一步。',
      'a11y.markDone': '标为完成：{title}',
      'a11y.reopen': '重新打开：{title}',
      'a11y.editTask': '编辑任务：{title}',
      'a11y.deleteTask': '删除任务：{title}',
      'a11y.editGoal': '编辑目标：{title}',
      'a11y.deleteGoal': '删除目标：{title}',
      'a11y.childDate': '查看「{title}」的任务（{date}）',
      'overview.today.kicker': '今日进度',
      'overview.week.kicker': '本周进度',
      'overview.month.kicker': '本月进度',
      'overview.title.empty': '还没有任务，先写下第一件小事',
      'overview.title.done': '今天的安排都完成了',
      'overview.title.remaining': '今天还有 {n} 件小事',
      'overview.title.remainingDay': '还有 {n} 件小事待完成',
      'overview.sub.today': '已完成 {done}/{total} · {percent}%',
      'overview.week.empty': '还没有周目标',
      'overview.week.done': '本周目标全部完成',
      'overview.week.title': '本周目标 {done}/{total} 已完成',
      'overview.month.empty': '还没有月目标',
      'overview.month.done': '本月目标全部完成',
      'overview.month.title': '本月目标 {done}/{total} 已完成',
      'overview.sub.goals': '已拆解 {subTotal} 个子任务 · 完成 {subDone} 个',
      'overview.stats.day': '今日任务',
      'overview.stats.dayOther': '当日任务',
      'overview.stats.week': '本周目标',
      'overview.stats.month': '本月目标',
      'add.placeholder': '写一件小事…',
      'add.link': '关联到',
      'add.independent': '独立任务',
      'add.hint': '关联到周 / 月目标后，子任务进度会自动同步。',
      'add.noGoals': '还没有可关联的目标，可以先新建一个：',
      'add.goWeek': '新建周目标',
      'add.goMonth': '新建月目标',
      'add.reopenHint': '选中的目标已完成，添加子任务后会重新打开它。',
      'add.aria.title': '每日任务标题',
      'add.aria.link': '关联到周或月目标',
      'add.aria.date': '日期',
      'placeholder.goal.week': '这个周想完成什么？',
      'placeholder.goal.month': '这个月想完成什么？',
      'placeholder.subtask': '写要拆出来的小任务…',
      'add.aria.goalWeek': '周目标标题',
      'add.aria.goalMonth': '月目标标题',
      'add.aria.subtask': '子任务标题',
      'add.aria.subtaskDate': '子任务日期',
      'section.todo': '待办',
      'section.done': '已完成',
      'section.skipped': '已跳过',
      'section.overdue': '逾期待处理',
      'section.count': '{n} 项',
      'status.open': '未完成',
      'status.overdue': '已逾期',
      'status.done': '已完成',
      'status.skipped': '已跳过',
      'status.missed': '漏做',
      'status.blocked': '等待上一步',
      'overdue.hint': '这些任务已经过期，还没有完成。可以顺延到今天、改期或放弃。',
      'overdue.today': '顺延到今天',
      'overdue.tomorrow': '顺延到明天',
      'overdue.shiftChain': '顺延整条链',
      'overdue.reschedule': '改期',
      'overdue.confirm': '确定',
      'overdue.cancel': '取消',
      'overdue.drop': '放弃',
      'overdue.original': '原定 {date}',
      'overdue.deferred': '已顺延 {n} 次',
      'task.blockedHint': '完成或跳过上一步后解锁这条任务。',
      'task.skippedNote': '已跳过，不计入目标进度。',
      'task.deleteConfirmDrop': '放弃这条任务？',
      'editor.title': '标题',
      'editor.time': '时间段（可选）',
      'editor.start': '开始时间',
      'editor.end': '结束时间',
      'editor.clearTime': '清除时间段',
      'editor.hint': '时间段可选；填好后会按结束时间判断是否逾期。',
      'editor.recurrence': '循环',
      'editor.recurrenceHint': '循环只在设置当周有效，周日 20:00 自动清除；改回不循环或删除任一条会停止整组后续循环。',
      'editor.recurrenceLongHint': '长期循环不会到期，会从这条任务起按周期自动生成下一天；改回不循环或删除任一条会停止整组后续循环。',
      'editor.timeBoth': '开始时间和结束时间要一起填写。',
      'editor.timeOrder': '结束时间要晚于开始时间。',
      'editor.titleRequired': '标题不能为空。',
      'a11y.timeRange': '时间段：{start} 到 {end}',
      'recurrence.none': '不循环',
      'recurrence.workdays': '工作日循环',
      'recurrence.daily': '每日循环',
      'recurrence.long-workdays': '长期 · 工作日',
      'recurrence.long-daily': '长期 · 每天',
      'daily.empty.title': '这一天还没有安排',
      'daily.empty.desc': '先写一件小事，或者从周 / 月目标拆一条过来。',
      'badge.week': '周目标',
      'badge.month': '月目标',
      'parentOption.week': '本周目标 · {title}',
      'parentOption.month': '本月目标 · {title}',
      'parentOption.done': '已完成',
      'task.editPlaceholder': '编辑标题',
      'task.deleteConfirm': '删除这条任务？',
      'task.deleteRecurringConfirm': '删除这条循环任务会停止这一组后续循环，确定删除？',
      'task.edit': '编辑任务',
      'task.delete': '删除任务',
      'goal.edit': '编辑目标',
      'goal.delete': '删除目标',
      'goal.deleteConfirm': '删除这个目标及其 {n} 个子任务？',
      'goal.deleteConfirmEmpty': '删除这个目标？',
      'goal.progress': '已完成 {done}/{total} 个子任务',
      'goal.rollupProgress': '已完成 {done}/{total} 项（含周目标）',
      'goal.parentMonth': '所属月目标',
      'goal.noMonth': '独立周目标（不归属月目标）',
      'goal.weekCount': '含 {n} 个周目标',
      'goal.moveParentHint': '把周目标归入一个时间上有交集的月目标，月目标会汇总它的进度。',
      'goal.noChildren': '还没有拆解子任务',
      'goal.manual': '可直接勾选完成',
      'goal.childDate': '查看 {date} 的任务',
      'goal.toggleWithChildren': '完成目标：{title}（会勾选全部 {n} 个子任务）',
      'goal.toggleReopenWithChildren': '重新打开目标：{title}（会重开全部 {n} 个子任务）',
      'goal.toggleAllDoneHint': '完成「{title}」会同时勾选它下面全部 {n} 个子任务。',
      'goal.toggleReopenHint': '重新打开「{title}」会同时取消它下面全部 {n} 个子任务的完成状态。',
      'goal.toggleAllDone': '全部标记完成',
      'goal.reopenAll': '重新打开全部',
      'goal.emptyTitleWeek': '还没有周目标',
      'goal.emptyTitleMonth': '还没有月目标',
      'goal.emptyDesc': '写一个目标，然后把它拆成每天的小任务。',
      'goal.addChildDate': '拆到',
      'goal.addChild': '拆解',
      'goal.sequential': '按顺序执行',
      'goal.sequentialHint': '按顺序执行：完成或跳过上一步后，下一步才会解锁。',
      'goal.step': '第 {n} 步',
      'goal.chainOverdue': '第 {n} 步「{title}」已逾期',
      'goal.chainShiftOne': '只顺延这步',
      'goal.skipStep': '跳过这步',
      'goal.dropGoal': '放弃目标',
      'goal.dropConfirm': '放弃这个目标及其未完成子任务？循环会一并停止。',
      'goal.skippedNote': '目标已放弃，不再计入统计。',
      'a11y.dropTask': '放弃任务：{title}',
      'a11y.restoreTask': '恢复任务：{title}',
      'a11y.sequential': '切换顺序执行：{title}',
      'side.week': '本周目标',
      'side.month': '本月目标',
      'side.emptyWeek': '暂无周目标',
      'side.emptyMonth': '暂无月目标',
      'side.openWeek': '去拆解',
      'side.openMonth': '去拆解',
      'side.addWeek': '去添加目标',
      'side.addMonth': '去添加目标',
      'side.tip': '目标会自动汇总每天的子任务进度。',
      'toast.deleted': '已删除',
      'confirm.delete': '确认删除',
      'capacity.title': '可用时段',
      'capacity.edit': '编辑',
      'capacity.cancel': '取消',
      'capacity.save': '保存',
      'capacity.saving': '保存中…',
      'capacity.hint': '{date}已排 {scheduled}，可用 {available}',
      'capacity.todayLabel': '今天',
      'capacity.remaining': '还剩 {minutes}',
      'capacity.over': '超出 {minutes}',
      'capacity.full': '已排满',
      'capacity.workday': '工作日',
      'capacity.weekend': '周末',
      'capacity.dayRange': '{start}–{end}',
      'capacity.remove': '移除这两个时段',
      'capacity.add': '添加时段',
      'capacity.unsaved': '有未保存的改动',
      'capacity.error.save': '可用时段保存失败，请重试。',
      'capacity.error.invalid': '每个时段的结束时间要晚于开始时间，且开始和结束都要填写。',
      'capacity.error.many': '每组最多 12 个时段。',
      'capacity.empty': '这一天没有可用时段，点击编辑来设置。',
      'capacity.hintShort': '按每天的可用时段统计已排时间；落在时段外的不计入，已完成的也计入。',
      'capacity.saved': '已保存',
      'calendar.title': '任务日历',
      'calendar.today': '回到今天',
      'calendar.prevMonth': '上个月',
      'calendar.nextMonth': '下个月',
      'calendar.pickDay': '查看 {date} 的任务',
      'calendar.daySummary': '已完成 {done}/{total}',
      'calendar.legend': '格子里是当天已完成 / 任务数；绿色全部完成，红色有逾期，黄色待办。',
      'calendar.empty': '这一天没有任务',
      'stats.title': '月度统计',
      'stats.rate': '完成率',
      'stats.overdue': '逾期',
      'stats.perfect': '全部完成',
      'stats.taskUnit': '项',
      'stats.dayUnit': '天',
      'stats.note': '统计当月每日任务；逾期指过了截止时间仍未完成。',
    }

    const en = {
      'entry.label': 'Daily tasks',
      'brand.subtitle': 'Turn weekly and monthly goals into small daily steps',
      'view.today': 'Today',
      'view.week': 'This week',
      'view.month': 'This month',
      'nav.prev': 'Previous',
      'nav.next': 'Next',
      'nav.today': 'Today',
      'nav.thisWeek': 'This week',
      'nav.thisMonth': 'This month',
      'view.kicker.today': 'Today · {weekday}',
      'view.kicker.day': 'Daily plan · {weekday}',
      'view.kicker.week': 'This week’s goals',
      'view.kicker.otherWeek': 'Weekly goals',
      'view.kicker.month': 'This month’s goals',
      'view.kicker.otherMonth': 'Monthly goals',
      'weekday.0': 'Sun',
      'weekday.1': 'Mon',
      'weekday.2': 'Tue',
      'weekday.3': 'Wed',
      'weekday.4': 'Thu',
      'weekday.5': 'Fri',
      'weekday.6': 'Sat',
      'month.0': 'Jan',
      'month.1': 'Feb',
      'month.2': 'Mar',
      'month.3': 'Apr',
      'month.4': 'May',
      'month.5': 'Jun',
      'month.6': 'Jul',
      'month.7': 'Aug',
      'month.8': 'Sep',
      'month.9': 'Oct',
      'month.10': 'Nov',
      'month.11': 'Dec',
      'action.refresh': 'Refresh',
      'action.retry': 'Try again',
      'action.edit': 'Edit',
      'action.delete': 'Delete',
      'action.confirmDelete': 'Delete',
      'action.drop': 'Drop',
      'action.reschedule': 'Reschedule',
      'action.restore': 'Restore',
      'action.cancel': 'Cancel',
      'action.save': 'Save',
      'action.add': 'Add',
      'action.addTask': 'Add task',
      'action.addGoalWeek': 'Add weekly goal',
      'action.addGoalMonth': 'Add monthly goal',
      'action.addSubtask': 'Add step',
      'action.goDecompose': 'Break down',
      'action.markDone': 'Mark done',
      'action.reopen': 'Reopen',
      'action.close': 'Close',
      'loading': 'Loading your tasks…',
      'loading.errorTitle': 'Couldn’t load your tasks',
      'loading.refreshErrorTitle': 'Refresh failed; showing your last loaded data',
      'saving': 'Saving…',
      'refreshing': 'Refreshing…',
      'error.network': 'Can’t reach the daily tasks service. Check that the plugin is enabled.',
      'error.badResponse': 'The daily tasks service returned something unexpected.',
      'error.unknown': 'Something went wrong. Try again.',
      'error.invalid': 'That change isn’t valid. Check it and try again.',
      'error.notFound': 'That task could not be found. It may have been deleted or refreshed.',
      'error.conflict': 'That task conflicts with the current state. Refresh and try again.',
      'error.forbidden': 'This page can’t access local daily tasks.',
      'error.tooLarge': 'That submission is too large.',
      'error.corrupt': 'The task file couldn’t be read. Your original data was not overwritten.',
      'error.internal': 'Saving failed. Try again.',
      'error.recurrenceClosed': 'This week’s recurrence window has ended. Set it again on Monday, or switch to a long-term repeat.',
      'error.recurrenceOutsideWeek': 'This week’s repeat can only be set on tasks in the current week. To start repeating from a later date, choose a long-term repeat.',
      'error.recurrencePast': 'A long-term repeat cannot start on a past task. Pick no repeat or a this-week repeat for a backfilled task.',
      'error.blocked': 'Finish the previous step first.',
      'a11y.markDone': 'Mark done: {title}',
      'a11y.reopen': 'Reopen: {title}',
      'a11y.editTask': 'Edit task: {title}',
      'a11y.deleteTask': 'Delete task: {title}',
      'a11y.editGoal': 'Edit goal: {title}',
      'a11y.deleteGoal': 'Delete goal: {title}',
      'a11y.childDate': 'View “{title}” tasks on {date}',
      'overview.today.kicker': 'Today’s progress',
      'overview.week.kicker': 'This week’s progress',
      'overview.month.kicker': 'This month’s progress',
      'overview.title.empty': 'No tasks yet. Write down your first small step.',
      'overview.title.done': 'Everything for today is done',
      'overview.title.remaining': 'Today has {n} task(s) left',
      'overview.title.remainingDay': '{n} task(s) still to go',
      'overview.sub.today': '{done}/{total} done · {percent}%',
      'overview.week.empty': 'No weekly goals yet',
      'overview.week.done': 'All of this week’s goals are done',
      'overview.week.title': '{done}/{total} weekly goals done',
      'overview.month.empty': 'No monthly goals yet',
      'overview.month.done': 'All of this month’s goals are done',
      'overview.month.title': '{done}/{total} monthly goals done',
      'overview.sub.goals': '{subTotal} daily steps · {subDone} done',
      'overview.stats.day': 'Today',
      'overview.stats.dayOther': 'Day',
      'overview.stats.week': 'Week',
      'overview.stats.month': 'Month',
      'add.placeholder': 'Write a small task…',
      'add.link': 'Link to',
      'add.independent': 'Standalone task',
      'add.hint': 'Link it to a weekly or monthly goal to keep progress in sync.',
      'add.noGoals': 'No goals to link yet. Create one first:',
      'add.goWeek': 'New weekly goal',
      'add.goMonth': 'New monthly goal',
      'add.reopenHint': 'The selected goal is done; adding a step will reopen it.',
      'add.aria.title': 'Daily task title',
      'add.aria.link': 'Link to a weekly or monthly goal',
      'add.aria.date': 'Date',
      'placeholder.goal.week': 'What do you want to finish this week?',
      'placeholder.goal.month': 'What do you want to finish this month?',
      'placeholder.subtask': 'Add a smaller step…',
      'add.aria.goalWeek': 'Weekly goal title',
      'add.aria.goalMonth': 'Monthly goal title',
      'add.aria.subtask': 'Subtask title',
      'add.aria.subtaskDate': 'Subtask date',
      'section.todo': 'To do',
      'section.done': 'Done',
      'section.skipped': 'Skipped',
      'section.overdue': 'Overdue',
      'section.count': '{n}',
      'status.open': 'Open',
      'status.overdue': 'Overdue',
      'status.done': 'Done',
      'status.skipped': 'Skipped',
      'status.missed': 'Missed',
      'status.blocked': 'Waiting for previous step',
      'overdue.hint': 'These tasks are overdue. Move them to today, reschedule, or drop them.',
      'overdue.today': 'Move to today',
      'overdue.tomorrow': 'Move to tomorrow',
      'overdue.shiftChain': 'Shift whole chain',
      'overdue.reschedule': 'Pick a date',
      'overdue.confirm': 'Apply',
      'overdue.cancel': 'Cancel',
      'overdue.drop': 'Drop',
      'overdue.original': 'Originally {date}',
      'overdue.deferred': 'Moved {n}×',
      'task.blockedHint': 'Finish or skip the previous step to unlock this task.',
      'task.skippedNote': 'Skipped; excluded from goal progress.',
      'task.deleteConfirmDrop': 'Drop this task?',
      'editor.title': 'Title',
      'editor.time': 'Time range (optional)',
      'editor.start': 'Start',
      'editor.end': 'End',
      'editor.clearTime': 'Clear time',
      'editor.hint': 'Optional. Overdue is based on the end time.',
      'editor.recurrence': 'Repeat',
      'editor.recurrenceHint': 'Recurrence lasts only this week and clears Sunday at 20:00; setting it back to no repeat or deleting any occurrence stops the rest of the series.',
      'editor.recurrenceLongHint': 'A long-term repeat never expires: it creates the next occurrence from this task’s date onward. Setting it back to no repeat or deleting any occurrence stops the rest of the series.',
      'editor.timeBoth': 'Fill in both start and end times.',
      'editor.timeOrder': 'The end time must be later than the start time.',
      'editor.titleRequired': 'Title cannot be empty.',
      'a11y.timeRange': 'Time range: {start} to {end}',
      'recurrence.none': 'No repeat',
      'recurrence.workdays': 'Weekdays',
      'recurrence.daily': 'Every day',
      'recurrence.long-workdays': 'Long-term · weekdays',
      'recurrence.long-daily': 'Long-term · every day',
      'daily.empty.title': 'Nothing scheduled for this day',
      'daily.empty.desc': 'Add a small task, or break one out of a weekly or monthly goal.',
      'badge.week': 'Weekly',
      'badge.month': 'Monthly',
      'parentOption.week': 'Weekly goal · {title}',
      'parentOption.month': 'Monthly goal · {title}',
      'parentOption.done': 'Done',
      'task.editPlaceholder': 'Edit title',
      'task.deleteConfirm': 'Delete this task?',
      'task.deleteRecurringConfirm': 'Deleting this recurring task will stop future occurrences in this series. Delete it?',
      'task.edit': 'Edit task',
      'task.delete': 'Delete task',
      'goal.edit': 'Edit goal',
      'goal.delete': 'Delete goal',
      'goal.deleteConfirm': 'Delete this goal and its {n} step(s)?',
      'goal.deleteConfirmEmpty': 'Delete this goal?',
      'goal.progress': '{done}/{total} steps done',
      'goal.rollupProgress': '{done}/{total} items done (incl. weekly goals)',
      'goal.parentMonth': 'Monthly goal',
      'goal.noMonth': 'Standalone weekly goal (no monthly parent)',
      'goal.weekCount': 'with {n} weekly goal(s)',
      'goal.moveParentHint': 'Attach this weekly goal to a monthly goal whose dates overlap; the month will roll up its progress.',
      'goal.noChildren': 'No steps yet',
      'goal.manual': 'Can be checked directly',
      'goal.childDate': 'View tasks for {date}',
      'goal.toggleWithChildren': 'Complete goal: {title} (will check all {n} steps)',
      'goal.toggleReopenWithChildren': 'Reopen goal: {title} (will reopen all {n} steps)',
      'goal.toggleAllDoneHint': 'Completing “{title}” will also check all {n} of its steps.',
      'goal.toggleReopenHint': 'Reopening “{title}” will also reopen all {n} of its steps.',
      'goal.toggleAllDone': 'Mark all done',
      'goal.reopenAll': 'Reopen all',
      'goal.emptyTitleWeek': 'No weekly goals yet',
      'goal.emptyTitleMonth': 'No monthly goals yet',
      'goal.emptyDesc': 'Write a goal, then break it into small daily steps.',
      'goal.addChildDate': 'For',
      'goal.addChild': 'Add step',
      'goal.sequential': 'Run in order',
      'goal.sequentialHint': 'Run in order: a step unlocks after the previous one is done or skipped.',
      'goal.step': 'Step {n}',
      'goal.chainOverdue': 'Step {n} “{title}” is overdue',
      'goal.chainShiftOne': 'Shift this step',
      'goal.skipStep': 'Skip this step',
      'goal.dropGoal': 'Drop goal',
      'goal.dropConfirm': 'Drop this goal and its unfinished steps? Recurrence will stop too.',
      'goal.skippedNote': 'Goal dropped; excluded from stats.',
      'a11y.dropTask': 'Drop task: {title}',
      'a11y.restoreTask': 'Restore task: {title}',
      'a11y.sequential': 'Toggle run in order: {title}',
      'side.week': 'This week’s goals',
      'side.month': 'This month’s goals',
      'side.emptyWeek': 'No weekly goals yet',
      'side.emptyMonth': 'No monthly goals yet',
      'side.openWeek': 'Break down',
      'side.openMonth': 'Break down',
      'side.addWeek': 'Add a goal',
      'side.addMonth': 'Add a goal',
      'side.tip': 'Goals roll up progress from their daily steps.',
      'toast.deleted': 'Deleted',
      'confirm.delete': 'Delete',
      'capacity.title': 'Available hours',
      'capacity.edit': 'Edit',
      'capacity.cancel': 'Cancel',
      'capacity.save': 'Save',
      'capacity.saving': 'Saving…',
      'capacity.hint': '{date}: {scheduled} scheduled · {available} available',
      'capacity.todayLabel': 'Today',
      'capacity.remaining': '{minutes} left',
      'capacity.over': '{minutes} over',
      'capacity.full': 'Fully booked',
      'capacity.workday': 'Weekdays',
      'capacity.weekend': 'Weekends',
      'capacity.dayRange': '{start}–{end}',
      'capacity.remove': 'Remove these hours',
      'capacity.add': 'Add hours',
      'capacity.unsaved': 'Unsaved changes',
      'capacity.error.save': 'Available hours were not saved. Please try again.',
      'capacity.error.invalid': 'Each window needs both times and an end later than its start.',
      'capacity.error.many': 'At most 12 windows per group.',
      'capacity.empty': 'No available hours on this day. Edit to set them.',
      'capacity.hintShort': 'Scheduled time counts only the overlap with each day’s available hours; completed tasks still count.',
      'capacity.saved': 'Saved',
      'calendar.title': 'Task calendar',
      'calendar.today': 'Back to today',
      'calendar.prevMonth': 'Previous month',
      'calendar.nextMonth': 'Next month',
      'calendar.pickDay': 'Open tasks for {date}',
      'calendar.daySummary': '{done}/{total} done',
      'calendar.legend': 'Each cell shows done / total tasks. Green: all done; red: overdue; amber: open.',
      'calendar.empty': 'No tasks on this day',
      'stats.title': 'Month stats',
      'stats.rate': 'Done rate',
      'stats.overdue': 'Overdue',
      'stats.perfect': 'All done',
      'stats.taskUnit': 'tasks',
      'stats.dayUnit': 'days',
      'stats.note': 'Based on this month’s daily tasks. Overdue means past its deadline and still open.',
    }

    const DICTS = { zh, en }

    function translate(lang, key, params) {
      let out = DICTS[lang]?.[key] ?? DICTS.zh[key] ?? key
      for (const [name, value] of Object.entries(params ?? {})) {
        out = out.replaceAll(`{${name}}`, String(value))
      }
      return out
    }

    function resolveLang(ctx) {
      try {
        const snapshot = ctx.locale?.getLocale?.() ?? ctx.locale?.getSnapshot?.()
        const raw = snapshot?.active ?? snapshot?.locale ?? snapshot?.id ?? snapshot?.language ?? snapshot?.current ?? ''
        const text = typeof raw === 'string' ? raw.toLowerCase() : ''
        if (text.startsWith('zh')) return 'zh'
        if (text.startsWith('en')) return 'en'
      } catch {
        /* use the next fallback */
      }
      return typeof navigator !== 'undefined' && /^zh/i.test(navigator.language ?? '') ? 'zh' : 'en'
    }

    // ------------------------------------------------------------- date helpers

    const pad2 = (value) => String(value).padStart(2, '0')

    function localDateKey(date = new Date()) {
      return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    }

    function dateParts(key) {
      const [year, month, day] = key.split('-').map(Number)
      return { year, month, day }
    }

    function dateToUtc(key) {
      const { year, month, day } = dateParts(key)
      return new Date(Date.UTC(year, month - 1, day))
    }

    function addDaysKey(key, amount) {
      const next = new Date(dateToUtc(key).getTime() + amount * 86_400_000)
      return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}-${pad2(next.getUTCDate())}`
    }

    function startOfWeekKey(key) {
      const date = dateToUtc(key)
      const daysSinceMonday = (date.getUTCDay() + 6) % 7
      return addDaysKey(key, -daysSinceMonday)
    }

    function addMonthsKey(month, amount) {
      const [year, number] = month.split('-').map(Number)
      const next = new Date(Date.UTC(year, number - 1 + amount, 1))
      return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}`
    }

    function monthEndKey(month) {
      const [year, number] = month.split('-').map(Number)
      const lastDay = new Date(Date.UTC(year, number, 0)).getUTCDate()
      return `${month}-${pad2(lastDay)}`
    }

    function weekdayKey(key) {
      return dateToUtc(key).getUTCDay()
    }

    function formatDateFull(key, lang, t) {
      const { year, month, day } = dateParts(key)
      if (lang === 'zh') return `${year}年${month}月${day}日`
      return `${t(`month.${month - 1}`)} ${day}, ${year}`
    }

    function formatMonthDay(key, lang, t) {
      const { month, day } = dateParts(key)
      if (lang === 'zh') return `${month}月${day}日`
      return `${t(`month.${month - 1}`)} ${day}`
    }

    function formatShortPill(key) {
      return `${Number(key.slice(5, 7))}/${Number(key.slice(8, 10))}`
    }

    function formatWeekRange(start, end, lang, t) {
      const a = dateParts(start)
      const b = dateParts(end)
      if (lang === 'zh') {
        const left = `${a.year}年${a.month}月${a.day}日`
        const right = a.year === b.year
          ? `${b.month}月${b.day}日`
          : `${b.year}年${b.month}月${b.day}日`
        return `${left} – ${right}`
      }
      const left = `${t(`month.${a.month - 1}`)} ${a.day}`
      const right = `${t(`month.${b.month - 1}`)} ${b.day}`
      return a.year === b.year
        ? `${left} – ${right}, ${a.year}`
        : `${left}, ${a.year} – ${right}, ${b.year}`
    }

    function formatMonthLabel(monthKey, lang, t) {
      const { year, month } = dateParts(`${monthKey}-01`)
      if (lang === 'zh') return `${year}年${month}月`
      return `${t(`month.${month - 1}`)} ${year}`
    }

    function percent(done, total) {
      return total > 0 ? Math.round((done / total) * 100) : 0
    }

    function sortByCreated(a, b) {
      return String(a.createdAt).localeCompare(String(b.createdAt)) || String(a.id).localeCompare(String(b.id))
    }

    function compareDailyTime(a, b) {
      const aStart = timeToMinutes(a.startTime)
      const bStart = timeToMinutes(b.startTime)
      if (aStart !== null && bStart !== null) {
        if (aStart !== bStart) return aStart - bStart
        const aEnd = timeToMinutes(a.endTime)
        const bEnd = timeToMinutes(b.endTime)
        if (aEnd !== null && bEnd !== null && aEnd !== bEnd) return aEnd - bEnd
        return 0
      }
      if (aStart !== null) return -1
      if (bStart !== null) return 1
      return 0
    }

    function sortDaily(a, b) {
      return Number(a.done) - Number(b.done) ||
        compareDailyTime(a, b) ||
        sortByCreated(a, b)
    }

    function sortGoals(a, b) {
      return Number(a.done) - Number(b.done) || sortByCreated(a, b)
    }

    function chainCompare(a, b) {
      return (a.order ?? 0) - (b.order ?? 0) ||
        String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')) ||
        String(a.id).localeCompare(String(b.id))
    }

    /**
     * Steps of a sequential goal unlock one at a time: after the first
     * unfinished step, every later unfinished step waits for its predecessor.
     */
    function blockedTaskIds(tasks) {
      const blocked = new Set()
      const childrenByParent = new Map()
      const byId = new Map(tasks.map((task) => [task.id, task]))
      for (const task of tasks) {
        if (task.kind !== 'daily' || task.parentId === null || task.parentId === undefined) continue
        if (!childrenByParent.has(task.parentId)) childrenByParent.set(task.parentId, [])
        childrenByParent.get(task.parentId).push(task)
      }
      for (const [parentId, children] of childrenByParent) {
        const parent = byId.get(parentId)
        if (parent === undefined || parent.sequential !== true || parent.skipped) continue
        const ordered = children.slice().sort(chainCompare)
        let locked = false
        for (const child of ordered) {
          if (child.skipped) continue
          if (locked) {
            if (!child.done) blocked.add(child.id)
            continue
          }
          if (!child.done) locked = true
        }
      }
      return blocked
    }

    function timeToMinutes(value) {
      if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null
      const [hours, minutes] = value.split(':').map(Number)
      return hours * 60 + minutes
    }

    function formatTimeRange(task) {
      return task.startTime && task.endTime ? `${task.startTime}–${task.endTime}` : ''
    }

    /**
     * A daily task is overdue only when its end moment has actually passed.
     * A task without a time range stays open through its whole date.
     */
    function dailyStatus(task, todayKey, nowMinutes, blockedIds) {
      if (task.done) return 'done'
      if (task.skipped) return task.skipKind === 'missed' ? 'missed' : 'skipped'
      if (blockedIds !== undefined && blockedIds !== null && blockedIds.has(task.id)) return 'blocked'
      if (task.date < todayKey) return 'overdue'
      if (task.date === todayKey && task.endTime) {
        const end = timeToMinutes(task.endTime)
        if (end !== null && nowMinutes >= end) return 'overdue'
      }
      return 'open'
    }

    function goalStatus(goal, children, todayKey, nowMinutes, blockedIds) {
      if (goal.done) return 'done'
      if (goal.skipped) return 'skipped'
      const deadline = goal.kind === 'weekly' ? addDaysKey(goal.weekStart, 6) : monthEndKey(goal.month)
      if (todayKey > deadline) return 'overdue'
      if (children.some((child) => dailyStatus(child, todayKey, nowMinutes, blockedIds) === 'overdue')) return 'overdue'
      return 'open'
    }

    /** Roll a month up from direct daily tasks plus its weekly goals. */
    function goalProgressOf(goal, tasks) {
      if (goal.kind === 'daily') return { done: goal.done ? 1 : 0, total: 1 }
      const directDaily = tasks.filter((item) => item.parentId === goal.id && item.kind === 'daily' && !item.skipped)
      let done = directDaily.filter((item) => item.done).length
      let total = directDaily.length
      if (goal.kind === 'weekly') return { done, total }
      for (const week of tasks.filter((item) => item.parentId === goal.id && item.kind === 'weekly' && !item.skipped)) {
        const sub = goalProgressOf(week, tasks)
        if (sub.total === 0) {
          total += 1
          done += week.done ? 1 : 0
        } else {
          done += sub.done
          total += sub.total
        }
      }
      return { done, total }
    }

    function goalRollupStatus(goal, tasks, todayKey, nowMinutes) {
      if (goal.done) return 'done'
      if (goal.skipped) return 'skipped'
      const deadline = goal.kind === 'weekly' ? addDaysKey(goal.weekStart, 6) : monthEndKey(goal.month)
      if (todayKey > deadline) return 'overdue'
      const blockedIds = blockedTaskIds(tasks)
      const daily = tasks.filter((item) => item.parentId === goal.id && item.kind === 'daily')
      if (daily.some((item) =>
        dailyStatus(item, todayKey, nowMinutes, blockedIds) === 'overdue')) return 'overdue'
      if (goal.kind === 'monthly') {
        const weeks = tasks.filter((item) => item.parentId === goal.id && item.kind === 'weekly')
        if (weeks.some((week) => goalRollupStatus(week, tasks, todayKey, nowMinutes) === 'overdue')) return 'overdue'
      }
      return 'open'
    }

    function countDescendants(goal, tasks) {
      let count = 0
      for (const item of tasks) {
        if (item.parentId !== goal.id) continue
        count += 1 + countDescendants(item, tasks)
      }
      return count
    }

    function weekOverlapsMonthKey(weekStart, month) {
      const end = addDaysKey(weekStart, 6)
      return weekStart.slice(0, 7) === month || end.slice(0, 7) === month
    }

    // ---------------------------------------------------------- capacity helpers

    const CAPACITY_MAX_WINDOWS = 12
    const DEFAULT_CAPACITY = {
      workday: [
        { start: '09:00', end: '12:00' },
        { start: '14:30', end: '18:00' },
        { start: '20:15', end: '23:00' },
      ],
      weekend: [
        { start: '09:00', end: '12:00' },
        { start: '14:00', end: '18:00' },
        { start: '20:15', end: '23:00' },
      ],
    }

    function cloneCapacity(source) {
      const base = source ?? DEFAULT_CAPACITY
      const out = {}
      for (const group of ['workday', 'weekend']) {
        out[group] = (Array.isArray(base[group]) ? base[group] : DEFAULT_CAPACITY[group])
          .map((window) => ({ start: window.start, end: window.end }))
      }
      return out
    }

    function normalizeCapacityForSave(input) {
      const result = {}
      for (const group of ['workday', 'weekend']) {
        const list = input?.[group]
        if (!Array.isArray(list)) throw new Error('invalid')
        if (list.length > CAPACITY_MAX_WINDOWS) throw new Error('many')
        const ranges = list.map((item) => {
          const start = typeof item?.start === 'string' ? item.start.trim() : ''
          const end = typeof item?.end === 'string' ? item.end.trim() : ''
          if (timeToMinutes(start) === null || timeToMinutes(end) === null) throw new Error('invalid')
          if (timeToMinutes(end) <= timeToMinutes(start)) throw new Error('invalid')
          return { start, end }
        })
        ranges.sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start) || timeToMinutes(a.end) - timeToMinutes(b.end))
        const merged = []
        for (const range of ranges) {
          const last = merged[merged.length - 1]
          if (last !== undefined && timeToMinutes(range.start) <= timeToMinutes(last.end)) {
            if (timeToMinutes(range.end) > timeToMinutes(last.end)) last.end = range.end
          } else {
            merged.push({ ...range })
          }
        }
        result[group] = merged
      }
      return result
    }

    function capacityGroupKey(dateKey) {
      const day = weekdayKey(dateKey)
      return day === 0 || day === 6 ? 'weekend' : 'workday'
    }

    function capacityWindowsForDay(capacity, dateKey) {
      const base = capacity ?? DEFAULT_CAPACITY
      const group = capacityGroupKey(dateKey)
      const source = Array.isArray(base[group]) ? base[group] : DEFAULT_CAPACITY[group]
      return source.map((window) => ({ start: window.start, end: window.end }))
    }

    function capacitySummary(capacity, dateKey, tasks) {
      const windows = capacityWindowsForDay(capacity, dateKey)
      let available = 0
      for (const window of windows) {
        available += timeToMinutes(window.end) - timeToMinutes(window.start)
      }
      let scheduled = 0
      for (const task of tasks) {
        if (task.kind !== 'daily' || task.date !== dateKey || !task.startTime || !task.endTime) continue
        const start = timeToMinutes(task.startTime)
        const end = timeToMinutes(task.endTime)
        if (start === null || end === null || end <= start) continue
        for (const window of windows) {
          const overlap = Math.min(end, timeToMinutes(window.end)) - Math.max(start, timeToMinutes(window.start))
          if (overlap > 0) scheduled += overlap
        }
      }
      return {
        windows,
        tasks: tasks
          .filter((task) => task.kind === 'daily' && task.date === dateKey && task.startTime && task.endTime)
          .sort(sortByCreated),
        available,
        scheduled,
        overflow: Math.max(0, scheduled - available),
        remaining: Math.max(0, available - scheduled),
      }
    }

    function formatMinutesRange(minutes, lang) {
      const en = lang === 'en'
      if (!(minutes > 0)) return en ? '0 min' : '0分钟'
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      if (en) {
        if (hours > 0 && rest > 0) return `${hours} h ${rest} min`
        if (hours > 0) return `${hours} h`
        return `${rest} min`
      }
      if (hours > 0 && rest > 0) return `${hours}小时${rest}分钟`
      if (hours > 0) return `${hours}小时`
      return `${rest}分钟`
    }

    /**
     * Calendar metrics for one month of daily tasks. The denominator is every
     * daily task dated in that month (future ones included), so the rate is a
     * plain done/total ratio as of now. Overdue follows the same status rule
     * as the task rows: past its deadline and still open.
     */
    function calendarMonthStats(monthKey, tasks, todayKey, nowMinutes) {
      const blockedIds = blockedTaskIds(tasks)
      const inMonth = tasks.filter((task) =>
        task.kind === 'daily' && !task.skipped && typeof task.date === 'string' && task.date.startsWith(`${monthKey}-`))
      const done = inMonth.filter((task) => task.done).length
      const overdue = inMonth.filter((task) =>
        dailyStatus(task, todayKey, nowMinutes, blockedIds) === 'overdue').length
      const byDate = new Map()
      for (const task of inMonth) {
        if (!byDate.has(task.date)) byDate.set(task.date, [])
        byDate.get(task.date).push(task)
      }
      let perfectDays = 0
      for (const list of byDate.values()) {
        if (list.every((task) => task.done)) perfectDays += 1
      }
      return {
        total: inMonth.length,
        done,
        overdue,
        rate: percent(done, inMonth.length),
        activeDays: byDate.size,
        perfectDays,
      }
    }

    // ------------------------------------------------------------------- icons

    function Icon({ name, size = 16, strokeWidth = 1.55 }) {
      const common = {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      }
      if (name === 'chevronLeft') return h('svg', common, h('path', { d: 'M10 3.3 5.4 8 10 12.7' }))
      if (name === 'chevronRight') return h('svg', common, h('path', { d: 'M6 3.3 10.6 8 6 12.7' }))
      if (name === 'plus') return h('svg', common, h('path', { d: 'M8 3v10M3 8h10' }))
      if (name === 'check') return h('svg', common, h('path', { d: 'm3.2 8.2 3.1 3.1 6.5-6.7' }))
      if (name === 'pencil') {
        return h('svg', common,
          h('path', { d: 'M10.8 2.7 13.3 5.2 5.7 12.8 2.8 13.3 3.3 10.4z' }),
          h('path', { d: 'm9.4 4.1 2.5 2.5' }),
        )
      }
      if (name === 'trash') {
        return h('svg', common,
          h('path', { d: 'M2.8 4.4h10.4M6.1 4.4V2.7h3.8v1.7M4.3 4.4l.6 8.6h6.2l.6-8.6M6.6 7v3.5M9.4 7v3.5' }),
        )
      }
      if (name === 'refresh') {
        return h('svg', common,
          h('path', { d: 'M13 8a5 5 0 1 1-1.5-3.5' }),
          h('path', { d: 'M13 2.8v2.9h-2.9' }),
        )
      }
      if (name === 'clock') {
        return h('svg', common,
          h('circle', { cx: '8', cy: '8', r: '5.4' }),
          h('path', { d: 'M8 4.8v3.4l2.2 1.4' }),
        )
      }
      if (name === 'repeat') {
        return h('svg', common,
          h('path', { d: 'M3 6.4h8.3M9.1 4.2l2.2 2.2-2.2 2.2' }),
          h('path', { d: 'M13 9.6H4.7M6.9 7.4 4.7 9.6l2.2 2.2' }),
        )
      }
      if (name === 'calendar') {
        return h('svg', common,
          h('rect', { x: '2.5', y: '3.5', width: '11', height: '10', rx: '2' }),
          h('path', { d: 'M2.5 6.5h11M5.5 2.2v2.6M10.5 2.2v2.6' }),
        )
      }
      if (name === 'target') {
        return h('svg', common,
          h('circle', { cx: '8', cy: '8', r: '5.3' }),
          h('circle', { cx: '8', cy: '8', r: '2.2' }),
        )
      }
      if (name === 'arrowRight') return h('svg', common, h('path', { d: 'M3 8h10M9.5 4.5 13 8l-3.5 3.5' }))
      if (name === 'x') return h('svg', common, h('path', { d: 'm4 4 8 8M12 4l-8 8' }))
      return h('svg', common, h('circle', { cx: '8', cy: '8', r: '5.5' }))
    }

    function Logo({ size = 24, strokeWidth = 1.7 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('rect', { x: '4', y: '4.5', width: '16', height: '16', rx: '4.5' }),
        h('path', { d: 'm8.1 11.3 2.7 2.7 5.2-6.2' }),
        h('path', { d: 'M8 16.5h8' }),
      )
    }

    // ------------------------------------------------------------------- styles

    const CSS = `
.dt-root { height: 100%; min-height: 0; overflow: auto; box-sizing: border-box;
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
  font-size: 14px; line-height: 1.55; }
.dt-root *, .dt-root *::before, .dt-root *::after { box-sizing: border-box; }
.dt-root :focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dt-shell { width: 100%; max-width: 1180px; margin: 0 auto; padding: 28px 32px 56px; }
.dt-topbar { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px 24px;
  flex-wrap: wrap; margin-bottom: 24px; }
.dt-brand { display: flex; align-items: center; gap: 12px; min-width: 250px; }
.dt-brandmark { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 44px; height: 44px; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
.dt-brand-title { margin: 0; font-size: 21px; line-height: 1.3; font-weight: 680; letter-spacing: .01em; }
.dt-brand-sub { margin: 2px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.5; }
.dt-top-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; align-self: center; }
.dt-tabs { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
.dt-tab { appearance: none; border: 0; border-radius: 9px; background: transparent; color: var(--dsw-alias-label-secondary);
  min-height: 30px; padding: 5px 15px; font: inherit; font-size: 13px; font-weight: 550; cursor: pointer;
  white-space: nowrap; }
.dt-tab:hover { color: var(--dsw-alias-label-primary); }
.dt-tab[aria-pressed="true"] { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary);
  box-shadow: 0 0 0 1px var(--dsw-alias-border-l2); font-weight: 650; }
.dt-iconbtn, .dt-navbtn, .dt-check { appearance: none; font: inherit; cursor: pointer; }
.dt-iconbtn { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 32px; height: 32px; padding: 0; border-radius: 9px; border: 1px solid transparent;
  background: transparent; color: var(--dsw-alias-label-secondary); }
.dt-iconbtn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1); }
.dt-iconbtn:disabled { opacity: .45; cursor: not-allowed; }
.dt-view-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 14px 20px;
  flex-wrap: wrap; margin-bottom: 14px; }
.dt-kicker { margin-bottom: 3px; color: var(--dsw-alias-brand-primary); font-size: 12px; line-height: 1.5;
  font-weight: 650; letter-spacing: .06em; }
.dt-title { margin: 0; font-size: 28px; line-height: 1.25; font-weight: 680; letter-spacing: -.015em; }
.dt-period-nav { display: flex; align-items: center; gap: 5px; }
.dt-navbtn { display: inline-flex; align-items: center; justify-content: center; min-width: 32px; height: 32px;
  padding: 0 8px; border: 1px solid transparent; border-radius: 9px; background: transparent;
  color: var(--dsw-alias-label-secondary); }
.dt-navbtn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1); }
.dt-navbtn[data-primary="1"] { padding: 0 12px; border-color: var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; }
.dt-navbtn[data-primary="1"]:disabled { color: var(--dsw-alias-label-secondary); cursor: default; }
.dt-overview { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 16px 24px; align-items: center;
  margin-bottom: 18px; padding: 18px 20px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 16px;
  background: var(--dsw-alias-bg-layer-1); }
.dt-overview-kicker { margin-bottom: 4px; color: var(--dsw-alias-label-secondary); font-size: 11.5px;
  font-weight: 650; letter-spacing: .07em; }
.dt-overview-title { margin: 0 0 3px; font-size: 19px; line-height: 1.4; font-weight: 650; }
.dt-overview-sub { margin: 0 0 12px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.dt-progress { height: 7px; overflow: hidden; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); }
.dt-progress > span { display: block; height: 100%; border-radius: inherit; background: var(--dsw-alias-brand-primary);
  transition: width .25s ease; }
.dt-overview-stats { display: flex; align-items: stretch; gap: 8px; }
.dt-stat { min-width: 92px; padding: 9px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px;
  background: var(--dsw-alias-bg-base); }
.dt-stat-label { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; }
.dt-stat-value { margin-top: 1px; font-size: 16px; font-weight: 650; line-height: 1.4; font-variant-numeric: tabular-nums; }
.dt-layout { display: grid; grid-template-columns: minmax(0, 1fr) 292px; gap: 18px; align-items: start; }
.dt-main { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dt-side { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.dt-add-card { display: flex; flex-direction: column; gap: 9px; padding: 13px 14px; border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.dt-add-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.dt-input, .dt-select, .dt-date { min-width: 0; min-height: 34px; padding: 6px 10px; font: inherit; font-size: 13px;
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 9px; }
.dt-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 1; }
.dt-input:focus, .dt-select:focus, .dt-date:focus { border-color: var(--dsw-alias-brand-primary); }
.dt-input:disabled, .dt-select:disabled, .dt-date:disabled { opacity: .55; }
.dt-add-title { flex: 1 1 210px; }
.dt-select { flex: 0 1 190px; }
.dt-date { flex: 0 0 132px; }
.dt-add-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; }
.dt-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  min-height: 34px; padding: 0 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px;
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px;
  font-weight: 600; cursor: pointer; white-space: nowrap; }
.dt-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); }
.dt-btn:disabled { opacity: .5; cursor: not-allowed; }
.dt-btn-primary { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); background: transparent; }
.dt-btn-soft { background: var(--dsw-alias-bg-layer-1); }
.dt-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); background: transparent; }
.dt-btn-sm { min-height: 27px; padding: 0 8px; font-size: 12px; }
.dt-link { appearance: none; display: inline; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-brand-primary);
  font: inherit; cursor: pointer; text-align: left; text-decoration: underline; text-underline-offset: 2px; }
.dt-link:hover { text-decoration-thickness: 2px; }
.dt-section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 5px 2px 0; }
.dt-section-name { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 650;
  color: var(--dsw-alias-label-secondary); }
.dt-section-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--dsw-alias-brand-primary); }
.dt-section-dot[data-muted="1"] { background: var(--dsw-alias-label-secondary); }
.dt-section-count { color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-variant-numeric: tabular-nums; }
.dt-list { display: flex; flex-direction: column; gap: 7px; }
.dt-task[data-status="open"], .dt-goal-card[data-status="open"], .dt-child[data-status="open"], .dt-side-goal[data-status="open"], .dt-subgoal[data-status="open"] { --dt-status-color: var(--dsw-alias-state-warn-primary); }
.dt-task[data-status="overdue"], .dt-goal-card[data-status="overdue"], .dt-child[data-status="overdue"], .dt-side-goal[data-status="overdue"], .dt-subgoal[data-status="overdue"] { --dt-status-color: var(--dsw-alias-state-error-primary); }
.dt-task[data-status="done"], .dt-goal-card[data-status="done"], .dt-child[data-status="done"], .dt-side-goal[data-status="done"], .dt-subgoal[data-status="done"] { --dt-status-color: var(--dsw-alias-state-success-primary); }
.dt-task { display: flex; flex-direction: column; gap: 0; padding: 0; overflow: hidden; min-width: 0;
  border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dt-status-color, var(--dsw-alias-border-l1));
  border-radius: 12px; background: var(--dsw-alias-bg-layer-1);
  background: color-mix(in srgb, var(--dt-status-color, var(--dsw-alias-bg-layer-1)) 7%, var(--dsw-alias-bg-layer-1)); }
.dt-task:hover { border-color: var(--dsw-alias-border-l2); border-left-color: var(--dt-status-color, var(--dsw-alias-border-l2)); }
.dt-task[data-done="1"] .dt-task-title { color: var(--dsw-alias-label-secondary); text-decoration: line-through; }
.dt-task-main { display: flex; align-items: flex-start; gap: 10px; padding: 11px 10px 11px 10px; min-width: 0; }
.dt-check { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 19px; height: 19px;
  margin: 1px 0 0; padding: 0; border: 1.5px solid var(--dt-status-color, var(--dsw-alias-border-l2)); border-radius: 50%;
  background: transparent; color: var(--dsw-alias-bg-layer-1); }
.dt-check:hover { border-color: var(--dt-status-color, var(--dsw-alias-brand-primary)); }
.dt-check[aria-checked="true"] { border-color: var(--dt-status-color, var(--dsw-alias-state-success-primary)); background: var(--dt-status-color, var(--dsw-alias-state-success-primary)); }
.dt-check:disabled { cursor: not-allowed; opacity: .5; }
.dt-task-body { flex: 1 1 auto; min-width: 0; }
.dt-task-main.has-time .dt-task-body { flex: 1 1 0; }
.dt-task-title { margin: 0; font-size: 13.5px; line-height: 1.55; font-weight: 500; overflow-wrap: anywhere; }
.dt-task-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 5px; }
.dt-status-chip { display: inline-flex; align-items: center; gap: 4px; padding: 0 7px; white-space: nowrap; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  border: 1px solid color-mix(in srgb, var(--dt-status-color, var(--dsw-alias-border-l2)) 42%, var(--dsw-alias-border-l1));
  background: var(--dsw-alias-bg-base);
  background: color-mix(in srgb, var(--dt-status-color, var(--dsw-alias-border-l2)) 9%, var(--dsw-alias-bg-base));
  color: var(--dt-status-color, var(--dsw-alias-label-secondary)); font-size: 10.5px; line-height: 18px; font-weight: 650; }
.dt-status-chip::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex: 0 0 auto; }
.dt-time-slot { display: flex; align-items: flex-start; justify-content: center; flex: 0 0 auto; padding-top: 1px; }
.dt-task-main.has-time .dt-time-slot { flex: 1 1 0; min-width: 0; }
.dt-time-chip { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 2px 9px; white-space: nowrap;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary); font-size: 11.5px; line-height: 1.6; font-variant-numeric: tabular-nums; }
.dt-time-chip svg { color: var(--dsw-alias-brand-primary); flex: 0 0 auto; }
.dt-repeat-chip { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; padding: 0 7px; white-space: nowrap;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 18px; font-weight: 600; }
.dt-repeat-chip svg { color: var(--dsw-alias-brand-primary); flex: 0 0 auto; }
.dt-repeat-chip[data-long="1"] { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); background: transparent; }
.dt-repeat-chip-sm { gap: 3px; padding: 0 5px; font-size: 9.5px; line-height: 16px; }
.dt-badge { display: inline-flex; align-items: center; gap: 4px; max-width: 230px; padding: 1px 7px;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 18px; white-space: nowrap; overflow: hidden;
  text-overflow: ellipsis; }
.dt-badge[data-kind="week"] { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.dt-badge[data-kind="month"] { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.dt-task-actions { display: flex; align-items: center; gap: 1px; flex: 0 0 auto; opacity: .4; transition: opacity .15s ease; }
.dt-task:hover .dt-task-actions, .dt-task:focus-within .dt-task-actions { opacity: 1; }
.dt-task-actions .dt-iconbtn { width: 28px; height: 28px; border-radius: 7px; }
.dt-task-editor { display: flex; flex-direction: column; gap: 10px; padding: 12px 12px 12px 39px;
  border-top: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); }
.dt-editor-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.dt-editor-label { color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 600; }
.dt-editor-title { width: 100%; }
.dt-editor-time-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; }
.dt-time-field { display: flex; flex-direction: column; gap: 3px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.dt-time-field .dt-date { width: 116px; flex: 0 0 auto; }
.dt-recurrence-field .dt-recurrence-select { width: 150px; max-width: 100%; flex: 0 0 auto; align-self: flex-start;
  height: 34px; min-height: 34px; padding: 4px 8px; }
.dt-time-sep { align-self: flex-end; padding-bottom: 7px; color: var(--dsw-alias-label-secondary); }
.dt-editor-hint, .dt-editor-error { margin: 0; font-size: 11.5px; line-height: 1.5; }
.dt-editor-hint { color: var(--dsw-alias-label-secondary); }
.dt-editor-error { color: var(--dsw-alias-state-error-primary); }
.dt-editor-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 6px; }
.dt-edit-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dt-edit-row .dt-input { flex: 1 1 170px; min-height: 30px; padding: 4px 8px; }
.dt-confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; padding: 7px 8px;
  border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 8px; color: var(--dsw-alias-state-error-primary);
  font-size: 12px; }
.dt-confirm[data-neutral="1"] { border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
.dt-confirm span { flex: 1 1 150px; }
.dt-empty { padding: 34px 22px; text-align: center; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
.dt-empty-title { margin: 0 0 4px; color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 600; }
.dt-empty-desc { margin: 0; font-size: 12.5px; }
.dt-side-card { padding: 14px 15px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1); }
.dt-side-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 9px; }
.dt-side-title { margin: 0; font-size: 13px; font-weight: 650; }
.dt-side-link { appearance: none; display: inline-flex; align-items: center; gap: 3px; padding: 2px 0; border: 0;
  background: transparent; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 12px; cursor: pointer; }
.dt-side-link:hover { text-decoration: underline; }
.dt-side-goal { margin-top: 11px; }
.dt-side-goal:first-of-type { margin-top: 3px; }
.dt-side-goal-title { display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
  font-size: 12.5px; line-height: 1.5; }
.dt-side-goal-title > span:first-child { min-width: 0; overflow-wrap: anywhere; }
.dt-side-goal-count { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); font-size: 11.5px;
  font-variant-numeric: tabular-nums; }
.dt-side-progress { height: 4px; margin-top: 5px; }
.dt-side-goal .dt-progress > span { background: var(--dt-status-color, var(--dsw-alias-brand-primary)); }
.dt-side-empty { margin: 3px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dt-side-goals { display: flex; flex-direction: column; max-height: 96px; overflow-y: auto; overflow-x: hidden;
  overscroll-behavior: contain; scrollbar-width: thin; margin-right: -4px; padding-right: 4px; }
.dt-capacity-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
.dt-capacity-title { display: inline-flex; align-items: center; gap: 7px; margin: 0; font-size: 13px; font-weight: 650; }
.dt-capacity-head-actions { display: inline-flex; align-items: center; gap: 4px; }
.dt-capacity-usage { margin: 3px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.6; }
.dt-capacity-usage.over { color: var(--dsw-alias-state-error-primary); font-weight: 600; }
.dt-capacity-usage.full { color: var(--dsw-alias-state-success-primary); }
.dt-capacity-bar { margin-top: 6px; }
.dt-capacity-bar.over > span { background: var(--dsw-alias-state-error-primary); }
.dt-capacity-days { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: 10px; }
.dt-capacity-day { border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; padding: 6px 8px;
  background: var(--dsw-alias-bg-base); font-size: 11.5px; line-height: 1.5; min-width: 0; }
.dt-capacity-day[data-today="1"] { border-color: var(--dsw-alias-brand-primary); }
.dt-capacity-day-head { display: flex; align-items: center; justify-content: space-between; gap: 6px;
  color: var(--dsw-alias-label-secondary); font-size: 11px; }
.dt-capacity-day[data-today="1"] .dt-capacity-day-head { color: var(--dsw-alias-brand-primary); font-weight: 650; }
.dt-capacity-day-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.dt-capacity-chip { display: inline-flex; align-items: center; padding: 0 5px; border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary);
  font-size: 10.5px; line-height: 17px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.dt-capacity-editor { display: flex; flex-direction: column; gap: 12px; }
.dt-capacity-group { display: flex; flex-direction: column; gap: 5px; }
.dt-capacity-group-title { margin: 0; font-size: 12px; font-weight: 650; color: var(--dsw-alias-label-secondary); }
.dt-capacity-row { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
.dt-capacity-row .dt-date { width: 86px; height: 30px; min-height: 30px; padding: 2px 5px; font-size: 12px; flex: 0 0 auto; }
.dt-capacity-row .dt-iconbtn { width: 26px; height: 26px; }
.dt-capacity-row-sep { color: var(--dsw-alias-label-secondary); }
.dt-capacity-editor-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }
.dt-capacity-editor-error { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 11.5px; line-height: 1.5; }
.dt-capacity-editor-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.dt-capacity-editor-actions .dt-btn { min-height: 28px; }
.dt-capacity-editor-actions .dt-capacity-unsaved { margin-right: auto; color: var(--dsw-alias-state-error-primary); font-size: 11px; }
.dt-calendar-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dt-calendar-title { display: inline-flex; align-items: center; gap: 7px; margin: 0; font-size: 12.5px; font-weight: 650; }
.dt-calendar-nav { display: inline-flex; align-items: center; gap: 2px; }
.dt-cal-iconbtn { appearance: none; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px;
  padding: 0; border: 1px solid transparent; border-radius: 7px; background: transparent;
  color: var(--dsw-alias-label-secondary); font: inherit; cursor: pointer; }
.dt-cal-iconbtn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); }
.dt-calendar-monthrow { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 5px 1px 2px; }
.dt-calendar-month { font-size: 15px; font-weight: 650; line-height: 1.4; font-variant-numeric: tabular-nums; }
.dt-calendar-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; margin-top: 6px; }
.dt-calendar-weekday { text-align: center; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 18px; padding-bottom: 1px; }
.dt-calendar-weekday.we { opacity: .65; }
.dt-calendar-day { appearance: none; display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-width: 0; min-height: 40px; padding: 2px 1px 3px; border: 1px solid transparent; border-radius: 8px; gap: 1px;
  background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 11px; line-height: 1.4;
  cursor: pointer; font-variant-numeric: tabular-nums; }
.dt-calendar-day:hover { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); }
.dt-calendar-day.blank { visibility: hidden; cursor: default; }
.dt-calendar-day.today { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); font-weight: 700; }
.dt-calendar-day.selected { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }
.dt-calendar-day.selected.today { border-color: var(--dsw-alias-brand-primary); }
.dt-calendar-num { line-height: 1.35; }
.dt-calendar-count { font-size: 9px; line-height: 1.2; color: var(--dsw-alias-label-secondary); letter-spacing: -.02em; white-space: nowrap; }
.dt-calendar-day.all-done { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); }
.dt-calendar-day.all-done .dt-calendar-count { color: var(--dsw-alias-state-success-primary); font-weight: 600; }
.dt-calendar-day.all-done .dt-calendar-num { color: var(--dsw-alias-state-success-primary); }
.dt-calendar-day.has-open .dt-calendar-count,
.dt-calendar-day.has-open .dt-calendar-num { color: var(--dsw-alias-state-warn-primary); }
.dt-calendar-day.has-overdue { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
.dt-calendar-day.has-overdue .dt-calendar-count,
.dt-calendar-day.has-overdue .dt-calendar-num { color: var(--dsw-alias-state-error-primary); }
.dt-calendar-day.all-done.has-overdue { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
.dt-calendar-day.all-done.has-overdue .dt-calendar-count { color: var(--dsw-alias-state-error-primary); }
.dt-calendar-day.all-done.has-overdue .dt-calendar-num { color: var(--dsw-alias-label-primary); }
.dt-calendar-legend { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.55; }
.dt-calendar-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; margin-top: 9px; }
.dt-cstat { min-width: 0; padding: 6px 7px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px;
  background: var(--dsw-alias-bg-base); }
.dt-cstat-label { color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; white-space: nowrap; }
.dt-cstat-value { margin-top: 1px; font-size: 14.5px; font-weight: 650; line-height: 1.35; font-variant-numeric: tabular-nums; }
.dt-cstat-value.over { color: var(--dsw-alias-state-error-primary); }
.dt-cstat-sub { color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; font-variant-numeric: tabular-nums; }
.dt-calendar-note { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.5; }
.dt-goal-toolbar { margin-bottom: 14px; }
.dt-goal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 14px; align-items: start; }
.dt-goal-card { display: flex; flex-direction: column; gap: 11px; min-width: 0; padding: 15px;
  border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dt-status-color, var(--dsw-alias-border-l1));
  border-radius: 15px; background: var(--dsw-alias-bg-layer-1);
  background: color-mix(in srgb, var(--dt-status-color, var(--dsw-alias-bg-layer-1)) 6%, var(--dsw-alias-bg-layer-1)); }
.dt-goal-card[data-done="1"] .dt-goal-title { color: var(--dsw-alias-label-secondary); text-decoration: line-through; }
.dt-goal-head { display: flex; align-items: flex-start; gap: 10px; }
.dt-goal-headbody { flex: 1 1 auto; min-width: 0; }
.dt-goal-title { margin: 0; font-size: 14.5px; line-height: 1.5; font-weight: 600; overflow-wrap: anywhere; }
.dt-goal-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: var(--dsw-alias-label-secondary);
  font-size: 11.5px; }
.dt-goal-meta-end { display: inline-flex; align-items: center; gap: 7px; flex: 0 0 auto; }
.dt-goal-progress { height: 5px; margin-top: 5px; }
.dt-goal-card .dt-progress > span { background: var(--dt-status-color, var(--dsw-alias-brand-primary)); }
.dt-goal-children { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
.dt-child { display: flex; align-items: flex-start; gap: 7px; padding: 5px 6px; border-radius: 8px; }
.dt-child:hover { background: var(--dsw-alias-bg-layer-2); }
.dt-child .dt-check { width: 16px; height: 16px; margin-top: 3px; }
.dt-child-title { flex: 1 1 auto; min-width: 0; font-size: 12.5px; line-height: 1.55; overflow-wrap: anywhere; }
.dt-child[data-done="1"] .dt-child-title { color: var(--dsw-alias-label-secondary); text-decoration: line-through; }
.dt-child-time { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.55;
  white-space: nowrap; font-variant-numeric: tabular-nums; }
.dt-child-date { appearance: none; flex: 0 0 auto; padding: 1px 5px; border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 5px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary);
  font: inherit; font-size: 10.5px; line-height: 18px; cursor: pointer; white-space: nowrap; }
.dt-child-date:hover { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.dt-goal-empty-children { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.dt-goal-add { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 1px; padding-top: 10px;
  border-top: 1px dashed var(--dsw-alias-border-l1); }
.dt-goal-add .dt-date { flex: 0 1 122px; min-height: 30px; padding: 4px 7px; font-size: 12px; }
.dt-goal-add .dt-input { flex: 1 1 130px; min-height: 30px; padding: 4px 8px; font-size: 12px; }
.dt-goal-add .dt-btn { min-height: 30px; padding: 0 10px; font-size: 12px; }
.dt-goal-parent { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; color: var(--dsw-alias-label-secondary);
  font-size: 11.5px; }
.dt-goal-parent select { flex: 1 1 150px; min-width: 0; height: 28px; min-height: 28px; padding: 2px 6px; font-size: 11.5px; }
.dt-week-groups { display: flex; flex-direction: column; gap: 5px; }
.dt-subgoal { padding: 7px 8px; border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dt-status-color, var(--dsw-alias-border-l1));
  border-radius: 10px; background: var(--dsw-alias-bg-base); }
.dt-subgoal-head { display: flex; align-items: flex-start; gap: 7px; }
.dt-subgoal .dt-check { width: 16px; height: 16px; margin-top: 2px; }
.dt-subgoal-title { flex: 1 1 auto; min-width: 0; font-size: 12.5px; line-height: 1.55; font-weight: 600; overflow-wrap: anywhere; }
.dt-subgoal[data-done="1"] .dt-subgoal-title { color: var(--dsw-alias-label-secondary); text-decoration: line-through; }
.dt-subgoal-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 3px;
  color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.55; }
.dt-subgoal-link { appearance: none; border: 0; padding: 0; background: transparent; color: var(--dsw-alias-brand-primary);
  font: inherit; font-size: 11px; cursor: pointer; white-space: nowrap; }
.dt-subgoal-link:hover { text-decoration: underline; }
.dt-subgoal-progress { height: 4px; margin-top: 4px; }
.dt-subgoal .dt-goal-children { margin-top: 5px; padding-top: 4px; border-top: 1px dashed var(--dsw-alias-border-l1); }
.dt-subgoal .dt-child { padding: 3px 4px; }
.dt-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 13px;
  min-height: 300px; padding: 24px; color: var(--dsw-alias-label-secondary); font-size: 13px; text-align: center; }
.dt-spinner { width: 23px; height: 23px; border: 2px solid var(--dsw-alias-border-l1);
  border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: dt-spin .9s linear infinite; }
@keyframes dt-spin { to { transform: rotate(360deg); } }
.dt-error { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap;
  padding: 18px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-state-error-primary); }
.dt-error-copy { min-width: 0; flex: 1 1 200px; }
.dt-error-title { margin: 0 0 3px; color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 650; }
.dt-error-message { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; overflow-wrap: anywhere; }
.dt-toast { position: fixed; left: 50%; bottom: 24px; z-index: 30; display: flex; align-items: flex-start; gap: 9px;
  max-width: min(520px, calc(100vw - 32px)); padding: 9px 10px 9px 13px; transform: translateX(-50%);
  border: 1px solid var(--dsw-alias-state-error-primary);
  border-radius: 10px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary);
  box-shadow: 0 4px 18px var(--dsw-alias-border-l1); font-size: 12.5px; }
.dt-toast-text { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.dt-toast .dt-iconbtn { width: 24px; height: 24px; margin: -3px -2px -3px 0; }
.dt-saving { position: fixed; top: 16px; left: 50%; z-index: 40; padding: 4px 11px; transform: translateX(-50%);
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.6; pointer-events: none; }
.dt-skeleton-list { display: flex; flex-direction: column; gap: 8px; }
.dt-skeleton { height: 47px; border-radius: 12px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); }
.dt-skeleton.short { height: 68px; }
@media (max-width: 980px) {
  .dt-layout { grid-template-columns: 1fr; }
  .dt-side { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; }
}
@media (max-width: 720px) {
  .dt-shell { padding: 19px 16px 44px; }
  .dt-topbar { margin-bottom: 18px; gap: 14px; }
  .dt-top-actions { width: 100%; align-items: stretch; }
  .dt-tabs { flex: 1 1 auto; }
  .dt-tab { flex: 1 1 0; padding-left: 8px; padding-right: 8px; }
  .dt-title { font-size: 24px; }
  .dt-overview { grid-template-columns: 1fr; gap: 14px; padding: 15px; }
  .dt-overview-stats { width: 100%; gap: 6px; }
  .dt-stat { flex: 1 1 0; min-width: 0; padding: 7px 9px; }
  .dt-stat-label { font-size: 10.5px; }
  .dt-stat-value { font-size: 14px; }
  .dt-side { grid-template-columns: 1fr; }
  .dt-goal-grid { grid-template-columns: 1fr; }
  .dt-add-row .dt-select { flex: 1 1 160px; }
  .dt-task-actions { opacity: 1; }
  .dt-task-main.has-time { display: grid; grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: "check body actions" ". time time"; row-gap: 5px; column-gap: 8px; }
  .dt-task-main.has-time .dt-check { grid-area: check; }
  .dt-task-main.has-time .dt-task-body { grid-area: body; }
  .dt-task-main.has-time .dt-task-actions { grid-area: actions; }
  .dt-task-main.has-time .dt-time-slot { grid-area: time; justify-content: flex-start; align-items: flex-start; padding: 0; }
  .dt-goal-add .dt-date { flex: 1 1 120px; }
  .dt-goal-add .dt-input { flex: 1 1 140px; }
}
@media (max-width: 410px) {
  .dt-brand-sub { display: none; }
  .dt-overview-stats { flex-wrap: wrap; }
  .dt-stat { flex: 1 1 28%; }
  .dt-task-main { padding-left: 9px; padding-right: 6px; gap: 7px; }
  .dt-task-editor { padding-left: 12px; padding-right: 10px; }
  .dt-task-actions .dt-iconbtn { width: 26px; }
  .dt-child-date { font-size: 10px; }
}
@media (pointer: coarse) {
  .dt-check { width: 24px; height: 24px; }
  .dt-task-actions .dt-iconbtn { width: 36px; height: 36px; }
  .dt-child .dt-check { width: 21px; height: 21px; }
  .dt-goal-add .dt-date, .dt-goal-add .dt-input, .dt-goal-add .dt-btn { min-height: 36px; }
}
@media (prefers-reduced-motion: reduce) {
  .dt-spinner { animation: none; }
  .dt-progress > span { transition: none; }
  .dt-task-actions { transition: none; }
}
.dt-task[data-status="skipped"], .dt-task[data-status="missed"],
.dt-child[data-status="skipped"], .dt-child[data-status="missed"],
.dt-goal-card[data-status="skipped"], .dt-subgoal[data-status="skipped"] {
  --dt-status-color: var(--dsw-alias-label-secondary); }
.dt-task[data-status="blocked"], .dt-child[data-status="blocked"] {
  --dt-status-color: var(--dsw-alias-border-l2); }
.dt-task[data-status="skipped"] .dt-task-title, .dt-task[data-status="missed"] .dt-task-title,
.dt-child[data-status="skipped"] .dt-child-title, .dt-child[data-status="missed"] .dt-child-title {
  color: var(--dsw-alias-label-secondary); text-decoration: line-through; }
.dt-overdue { margin-bottom: 18px; padding: 12px 14px; border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 6%, transparent); }
.dt-overdue-head { margin: 0 0 4px; }
.dt-section-dot[data-overdue="1"] { background: var(--dsw-alias-state-error-primary); }
.dt-overdue-hint { margin: 0 0 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dt-overdue-row { margin-bottom: 6px; }
.dt-overdue-actions, .dt-overdue-picker, .dt-task-quick { display: flex; flex-wrap: wrap; align-items: center;
  gap: 6px; padding: 8px 10px 10px 39px; border-top: 1px dashed var(--dsw-alias-border-l1); }
.dt-quick-note { flex: 1 1 160px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dt-chipbtn { appearance: none; display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: transparent;
  color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; line-height: 1.6;
  cursor: pointer; white-space: nowrap; }
.dt-chipbtn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.dt-chipbtn[data-on="1"] { color: var(--dsw-alias-brand-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.dt-chipbtn:disabled { opacity: .5; cursor: not-allowed; }
.dt-goal-headflags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 4px; }
.dt-goal-flag-note { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }
.dt-chain-banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 6px 10px; margin: 8px 0 2px; padding: 8px 10px; border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); }
.dt-chain-banner-text { flex: 1 1 180px; font-size: 12.5px; font-weight: 600; }
.dt-chain-banner-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.dt-step-badge { flex: 0 0 auto; padding: 0 5px; border-radius: 5px; background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.6; white-space: nowrap; }
.dt-child-flag { flex: 0 0 auto; color: var(--dt-status-color, var(--dsw-alias-label-secondary));
  font-size: 10.5px; line-height: 1.6; white-space: nowrap; }
.dt-mini-btn { appearance: none; padding: 1px 6px; border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary);
  font: inherit; font-size: 10.5px; line-height: 1.6; cursor: pointer; white-space: nowrap; }
.dt-mini-btn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.dt-mini-btn:disabled { opacity: .5; cursor: not-allowed; }
`

    // ---------------------------------------------------------------- primitives

    function Spinner({ label }) {
      return h('div', { className: 'dt-loading', role: 'status' },
        h('span', { className: 'dt-spinner', 'aria-hidden': 'true' }),
        h('span', null, label),
      )
    }

    function ErrorBox({ title, message, actionLabel, onAction }) {
      return h('div', { className: 'dt-error', role: 'alert' },
        h('div', { className: 'dt-error-copy' },
          h('p', { className: 'dt-error-title' }, title),
          h('p', { className: 'dt-error-message' }, message),
        ),
        onAction !== undefined
          ? h('button', { type: 'button', className: 'dt-btn', onClick: onAction }, actionLabel)
          : null,
      )
    }

    function Progress({ value, className }) {
      return h('div', {
        className: `dt-progress${className ? ` ${className}` : ''}`,
        role: 'progressbar',
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': value,
      }, h('span', { style: { width: `${value}%` } }))
    }

    function CheckButton({ checked, label, onClick, disabled }) {
      return h('button', {
        type: 'button',
        className: 'dt-check',
        role: 'checkbox',
        'aria-checked': checked ? 'true' : 'false',
        'aria-label': label,
        title: label,
        onClick,
        disabled,
      }, checked ? h(Icon, { name: 'check', size: 13, strokeWidth: 2 }) : null)
    }

    function InlineEdit({ value, ariaLabel, placeholder, onSave, onCancel, disabled }) {
      const [draft, setDraft] = useState(value)
      const inputRef = useRef(null)
      useEffect(() => {
        if (inputRef.current && typeof inputRef.current.focus === 'function') {
          inputRef.current.focus()
          if (typeof inputRef.current.select === 'function') inputRef.current.select()
        }
      }, [])
      const submit = (event) => {
        event.preventDefault()
        const next = draft.trim()
        if (next === '' || next === value) {
          onCancel()
          return
        }
        onSave(next)
      }
      return h('form', { className: 'dt-edit-row', onSubmit: submit },
        h('input', {
          ref: inputRef,
          className: 'dt-input',
          value: draft,
          placeholder,
          'aria-label': ariaLabel,
          onChange: (event) => setDraft(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Escape') onCancel()
          },
          disabled,
        }),
        h('button', { type: 'submit', className: 'dt-btn dt-btn-primary dt-btn-sm', disabled }, translate(activeLang, 'action.save')),
        h('button', { type: 'button', className: 'dt-btn dt-btn-sm', onClick: onCancel, disabled }, translate(activeLang, 'action.cancel')),
      )
    }

    // ------------------------------------------------------------------ forms

    function AddDailyForm({ t, date, parentOptions, busy, onSubmit, onGoWeek, onGoMonth }) {
      const [title, setTitle] = useState('')
      const [parentId, setParentId] = useState('')
      const selectedParent = parentId === '' ? null : parentOptions.find((option) => option.id === parentId) ?? null
      useEffect(() => {
        if (parentId !== '' && !parentOptions.some((option) => option.id === parentId)) setParentId('')
      }, [parentId, parentOptions])
      const submit = async (event) => {
        event.preventDefault()
        const clean = title.trim()
        if (clean === '' || busy) return
        const ok = await onSubmit({ title: clean, date, parentId: parentId || null })
        if (ok) setTitle('')
      }
      return h('form', { className: 'dt-add-card', onSubmit: submit },
        h('div', { className: 'dt-add-row' },
          h('input', {
            className: 'dt-input dt-add-title',
            value: title,
            placeholder: t('add.placeholder'),
            'aria-label': t('add.aria.title'),
            maxLength: 160,
            onChange: (event) => setTitle(event.target.value),
            disabled: busy,
          }),
          parentOptions.length > 0
            ? h('select', {
                className: 'dt-select',
                value: parentId,
                'aria-label': t('add.aria.link'),
                onChange: (event) => setParentId(event.target.value),
                disabled: busy,
              },
                h('option', { value: '' }, t('add.independent')),
                parentOptions.map((option) => h('option', { key: option.id, value: option.id },
                  t(option.kind === 'weekly' ? 'parentOption.week' : 'parentOption.month', { title: option.title }) +
                    (option.done ? ` · ${t('parentOption.done')}` : ''),
                )),
              )
            : null,
          h('button', {
            type: 'submit',
            className: 'dt-btn dt-btn-primary',
            disabled: busy || title.trim() === '',
          }, h(Icon, { name: 'plus', size: 15 }), t('action.addTask')),
        ),
        parentOptions.length > 0
          ? h(React.Fragment, null,
              h('p', { className: 'dt-add-hint' }, t('add.hint')),
              selectedParent?.done === true
                ? h('p', { className: 'dt-add-hint' }, t('add.reopenHint'))
                : null,
            )
          : h('p', { className: 'dt-add-hint' },
              t('add.noGoals'),
              ' ',
              h('button', { type: 'button', className: 'dt-link', onClick: onGoWeek }, t('add.goWeek')),
              ' / ',
              h('button', { type: 'button', className: 'dt-link', onClick: onGoMonth }, t('add.goMonth')),
            ),
      )
    }

    function AddGoalForm({ kind, t, busy, onSubmit }) {
      const [title, setTitle] = useState('')
      const submit = async (event) => {
        event.preventDefault()
        const clean = title.trim()
        if (clean === '' || busy) return
        const ok = await onSubmit(clean)
        if (ok) setTitle('')
      }
      return h('form', { className: 'dt-add-card dt-goal-toolbar', onSubmit: submit },
        h('div', { className: 'dt-add-row' },
          h('input', {
            className: 'dt-input dt-add-title',
            value: title,
            placeholder: t(kind === 'weekly' ? 'placeholder.goal.week' : 'placeholder.goal.month'),
            'aria-label': t(kind === 'weekly' ? 'add.aria.goalWeek' : 'add.aria.goalMonth'),
            maxLength: 160,
            onChange: (event) => setTitle(event.target.value),
            disabled: busy,
          }),
          h('button', {
            type: 'submit',
            className: 'dt-btn dt-btn-primary',
            disabled: busy || title.trim() === '',
          }, h(Icon, { name: 'plus', size: 15 }), t(kind === 'weekly' ? 'action.addGoalWeek' : 'action.addGoalMonth')),
        ),
      )
    }

    // ------------------------------------------------------------ task components

    function StatusChip({ status, t }) {
      return h('span', { className: 'dt-status-chip' }, t(`status.${status}`))
    }

    function RecurrenceChip({ mode, t, small }) {
      if (!['workdays', 'daily', 'long-workdays', 'long-daily'].includes(mode)) return null
      const long = mode.startsWith('long-')
      return h('span', {
        className: `dt-repeat-chip${small ? ' dt-repeat-chip-sm' : ''}`,
        'data-long': long ? '1' : '0',
      },
        h(Icon, { name: 'repeat', size: small ? 11 : 12 }),
        t(`recurrence.${mode}`),
      )
    }

    function OverdueSection({ tasks, parentById, t, lang, todayKey, busy, onReschedule, onSkip }) {
      const [picking, setPicking] = useState(null)
      const [pickDate, setPickDate] = useState(todayKey)
      if (tasks.length === 0) return null
      return h('section', { className: 'dt-overdue', 'aria-label': t('section.overdue') },
        h('div', { className: 'dt-section-head dt-overdue-head' },
          h('span', { className: 'dt-section-name' },
            h('span', { className: 'dt-section-dot', 'data-overdue': '1' }),
            t('section.overdue')),
          h('span', { className: 'dt-section-count' }, t('section.count', { n: tasks.length })),
        ),
        h('p', { className: 'dt-overdue-hint' }, t('overdue.hint')),
        h('div', { className: 'dt-list' },
          tasks.map((task) => {
            const parent = task.parentId ? parentById.get(task.parentId) : null
            const sequential = parent !== null && parent !== undefined && parent.sequential === true
            return h('div', {
              key: task.id,
              className: 'dt-task dt-overdue-row',
              'data-status': 'overdue',
            },
              h('div', { className: 'dt-task-main' },
                h('div', { className: 'dt-task-body' },
                  h('p', { className: 'dt-task-title' }, task.title),
                  h('div', { className: 'dt-task-meta' },
                    h(StatusChip, { status: 'overdue', t }),
                    h('span', { className: 'dt-badge', 'data-kind': 'date' }, formatMonthDay(task.date, lang, t)),
                    task.originalDate
                      ? h('span', { className: 'dt-badge' },
                          t('overdue.original', { date: formatMonthDay(task.originalDate, lang, t) }))
                      : null,
                    (task.deferredCount ?? 0) > 0
                      ? h('span', { className: 'dt-badge' }, t('overdue.deferred', { n: task.deferredCount }))
                      : null,
                    parent !== null && parent !== undefined
                      ? h('span', {
                          className: 'dt-badge',
                          'data-kind': parent.kind === 'weekly' ? 'week' : 'month',
                          title: parent.title,
                        }, `${t(parent.kind === 'weekly' ? 'badge.week' : 'badge.month')} · ${parent.title}`)
                      : null,
                  ),
                ),
              ),
              h('div', { className: 'dt-overdue-actions' },
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-primary dt-btn-sm',
                  disabled: busy,
                  onClick: () => { if (!busy) void onReschedule(task.id, todayKey, false) },
                }, t('overdue.today')),
                sequential
                  ? h('button', {
                      type: 'button',
                      className: 'dt-btn dt-btn-sm',
                      disabled: busy,
                      onClick: () => { if (!busy) void onReschedule(task.id, todayKey, true) },
                    }, t('overdue.shiftChain'))
                  : null,
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-sm',
                  disabled: busy,
                  onClick: () => {
                    setPicking(picking === task.id ? null : task.id)
                    setPickDate(todayKey)
                  },
                }, t('overdue.reschedule')),
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-sm dt-btn-danger',
                  disabled: busy,
                  onClick: () => { if (!busy) void onSkip(task.id) },
                }, t('overdue.drop')),
              ),
              picking === task.id
                ? h('div', { className: 'dt-overdue-picker' },
                    h('input', {
                      type: 'date',
                      className: 'dt-date',
                      value: pickDate,
                      'aria-label': t('overdue.reschedule'),
                      disabled: busy,
                      onChange: (event) => setPickDate(event.target.value),
                    }),
                    h('button', {
                      type: 'button',
                      className: 'dt-btn dt-btn-primary dt-btn-sm',
                      disabled: busy || pickDate === '',
                      onClick: () => {
                        if (busy || pickDate === '') return
                        void onReschedule(task.id, pickDate, false)
                        setPicking(null)
                      },
                    }, t('overdue.confirm')),
                    h('button', {
                      type: 'button',
                      className: 'dt-btn dt-btn-sm',
                      disabled: busy,
                      onClick: () => setPicking(null),
                    }, t('overdue.cancel')),
                  )
                : null,
            )
          }),
        ),
      )
    }

    function DailyTaskRow({
      task, parent, t, lang, busy, todayKey, nowMinutes, recurrenceMode, blockedIds,
      onToggle, onUpdate, onDelete, onReschedule, onSkip, onRestore,
    }) {
      const [editing, setEditing] = useState(false)
      const [confirm, setConfirm] = useState(false)
      const [saving, setSaving] = useState(false)
      const [draftTitle, setDraftTitle] = useState(task.title)
      const [draftStart, setDraftStart] = useState(task.startTime ?? '')
      const [draftEnd, setDraftEnd] = useState(task.endTime ?? '')
      const [draftRecurrence, setDraftRecurrence] = useState(recurrenceMode)
      const status = dailyStatus(task, todayKey, nowMinutes, blockedIds)
      const skipped = task.skipped === true
      const blocked = status === 'blocked'
      const timeRange = formatTimeRange(task)
      const startMinutes = timeToMinutes(draftStart)
      const endMinutes = timeToMinutes(draftEnd)
      const recurrenceOutOfWeek = startOfWeekKey(task.date) !== startOfWeekKey(todayKey)
      const recurrenceClosed = weekdayKey(todayKey) === 0 && nowMinutes >= SUNDAY_RESET_HOUR * 60
      const draftIsLong = draftRecurrence.startsWith('long-')
      let validationError = ''
      if (draftTitle.trim() === '') validationError = t('editor.titleRequired')
      else if ((draftStart === '') !== (draftEnd === '')) validationError = t('editor.timeBoth')
      else if (draftStart !== '' && (startMinutes === null || endMinutes === null || endMinutes <= startMinutes)) {
        validationError = t('editor.timeOrder')
      } else if (draftIsLong && task.date < todayKey) {
        validationError = t('error.recurrencePast')
      } else if (draftRecurrence !== 'none' && !draftIsLong && recurrenceOutOfWeek) {
        validationError = t('error.recurrenceOutsideWeek')
      } else if (draftRecurrence !== 'none' && !draftIsLong && recurrenceClosed) {
        validationError = t('error.recurrenceClosed')
      }

      const beginEdit = () => {
        setDraftTitle(task.title)
        setDraftStart(task.startTime ?? '')
        setDraftEnd(task.endTime ?? '')
        setDraftRecurrence(recurrenceMode)
        setConfirm(false)
        setEditing(true)
      }
      const cancelEdit = () => {
        if (busy || saving) return
        setEditing(false)
      }
      const toggle = () => {
        if (!busy && !editing && !blocked && !skipped) void onToggle(task.id, !task.done)
      }
      const submitEdit = async (event) => {
        event.preventDefault()
        if (saving || busy || validationError !== '') return
        setSaving(true)
        const ok = await onUpdate(task.id, {
          title: draftTitle.trim(),
          startTime: draftStart || null,
          endTime: draftEnd || null,
          recurrence: draftRecurrence,
        })
        setSaving(false)
        if (ok) {
          setEditing(false)
          setConfirm(false)
        }
      }

      return h('div', {
        className: 'dt-task',
        'data-done': task.done ? '1' : '0',
        'data-status': status,
      },
        h('div', { className: `dt-task-main${timeRange ? ' has-time' : ''}` },
          h(CheckButton, {
            checked: task.done,
            label: t(task.done ? 'a11y.reopen' : 'a11y.markDone', { title: task.title }),
            onClick: toggle,
            disabled: busy || editing || blocked || skipped,
          }),
          h('div', { className: 'dt-task-body' },
            h('p', { className: 'dt-task-title' }, task.title),
            h('div', { className: 'dt-task-meta' },
              h(StatusChip, { status, t }),
              h(RecurrenceChip, { mode: recurrenceMode, t }),
              parent !== null && parent !== undefined
                ? h('span', {
                    className: 'dt-badge',
                    'data-kind': parent.kind === 'weekly' ? 'week' : 'month',
                    title: parent.title,
                  }, `${t(parent.kind === 'weekly' ? 'badge.week' : 'badge.month')} · ${parent.title}`)
                : null,
              task.originalDate
                ? h('span', { className: 'dt-badge' },
                    t('overdue.original', { date: formatMonthDay(task.originalDate, lang, t) }))
                : null,
              (task.deferredCount ?? 0) > 0
                ? h('span', { className: 'dt-badge' }, t('overdue.deferred', { n: task.deferredCount }))
                : null,
            ),
          ),
          timeRange
            ? h('div', { className: 'dt-time-slot' },
                h('span', {
                  className: 'dt-time-chip',
                  'aria-label': t('a11y.timeRange', { start: task.startTime, end: task.endTime }),
                }, h(Icon, { name: 'clock', size: 13 }), timeRange),
              )
            : null,
          !editing
            ? h('div', { className: 'dt-task-actions' },
                h('button', {
                  type: 'button',
                  className: 'dt-iconbtn',
                  title: t('a11y.editTask', { title: task.title }),
                  'aria-label': t('a11y.editTask', { title: task.title }),
                  disabled: busy,
                  onClick: beginEdit,
                }, h(Icon, { name: 'pencil', size: 15 })),
                h('button', {
                  type: 'button',
                  className: 'dt-iconbtn',
                  title: t('a11y.deleteTask', { title: task.title }),
                  'aria-label': t('a11y.deleteTask', { title: task.title }),
                  disabled: busy,
                  onClick: () => { setConfirm(true); setEditing(false) },
                }, h(Icon, { name: 'trash', size: 15 })),
              )
            : null,
        ),
        !editing && status === 'overdue'
          ? h('div', { className: 'dt-task-quick' },
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-primary dt-btn-sm',
                disabled: busy,
                onClick: () => { if (!busy) void onReschedule(task.id, addDaysKey(todayKey, 1), false) },
              }, t('overdue.tomorrow')),
              parent !== null && parent !== undefined && parent.sequential === true
                ? h('button', {
                    type: 'button',
                    className: 'dt-btn dt-btn-sm',
                    disabled: busy,
                    onClick: () => { if (!busy) void onReschedule(task.id, addDaysKey(todayKey, 1), true) },
                  }, t('overdue.shiftChain'))
                : null,
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-sm dt-btn-danger',
                disabled: busy,
                onClick: () => { if (!busy) void onSkip(task.id) },
              }, t('overdue.drop')),
            )
          : null,
        !editing && skipped
          ? h('div', { className: 'dt-task-quick' },
              h('span', { className: 'dt-quick-note' }, t('task.skippedNote')),
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-sm',
                disabled: busy,
                onClick: () => { if (!busy) void onRestore(task.id) },
              }, t('action.restore')),
            )
          : null,
        editing
          ? h('form', {
              className: 'dt-task-editor',
              onSubmit: submitEdit,
              onKeyDown: (event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  event.stopPropagation()
                  cancelEdit()
                }
              },
            },
              h('label', { className: 'dt-editor-field' },
                h('span', { className: 'dt-editor-label' }, t('editor.title')),
                h('input', {
                  className: 'dt-input dt-editor-title',
                  value: draftTitle,
                  placeholder: t('task.editPlaceholder'),
                  'aria-label': t('a11y.editTask', { title: task.title }),
                  maxLength: 160,
                  autoFocus: true,
                  onChange: (event) => setDraftTitle(event.target.value),
                  disabled: busy || saving,
                }),
              ),
              h('div', { className: 'dt-editor-time-row' },
                h('label', { className: 'dt-time-field' },
                  h('span', null, t('editor.start')),
                  h('input', {
                    type: 'time',
                    className: 'dt-date',
                    value: draftStart,
                    'aria-label': t('editor.start'),
                    onChange: (event) => setDraftStart(event.target.value),
                    disabled: busy || saving,
                  }),
                ),
                h('span', { className: 'dt-time-sep', 'aria-hidden': 'true' }, '–'),
                h('label', { className: 'dt-time-field' },
                  h('span', null, t('editor.end')),
                  h('input', {
                    type: 'time',
                    className: 'dt-date',
                    value: draftEnd,
                    'aria-label': t('editor.end'),
                    onChange: (event) => setDraftEnd(event.target.value),
                    disabled: busy || saving,
                  }),
                ),
                h('label', { className: 'dt-time-field dt-recurrence-field' },
                  h('span', null, t('editor.recurrence')),
                  h('select', {
                    className: 'dt-select dt-recurrence-select',
                    value: draftRecurrence,
                    onChange: (event) => setDraftRecurrence(event.target.value),
                    disabled: busy || saving,
                  },
                    ['none', 'workdays', 'daily', 'long-workdays', 'long-daily'].map((mode) => h('option', {
                      key: mode,
                      value: mode,
                      disabled: (mode === 'long-workdays' || mode === 'long-daily') && task.date < todayKey,
                    },
                      t(`recurrence.${mode}`),
                    )),
                  ),
                ),
                draftStart !== '' || draftEnd !== ''
                  ? h('button', {
                      type: 'button',
                      className: 'dt-btn dt-btn-sm',
                      disabled: busy || saving,
                      onClick: () => { setDraftStart(''); setDraftEnd('') },
                    }, t('editor.clearTime'))
                  : null,
              ),
              validationError !== ''
                ? h('p', { className: 'dt-editor-error', role: 'alert' }, validationError)
                : h(React.Fragment, null,
                    h('p', { className: 'dt-editor-hint' }, t('editor.hint')),
                    draftRecurrence !== 'none'
                      ? h('p', { className: 'dt-editor-hint' },
                          t(draftIsLong ? 'editor.recurrenceLongHint' : 'editor.recurrenceHint'))
                      : recurrenceOutOfWeek
                        ? h('p', { className: 'dt-editor-hint' }, t('error.recurrenceOutsideWeek'))
                        : recurrenceClosed
                          ? h('p', { className: 'dt-editor-hint' }, t('error.recurrenceClosed'))
                          : null,
                  ),
              h('div', { className: 'dt-editor-actions' },
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-sm',
                  disabled: busy || saving,
                  onClick: cancelEdit,
                }, t('action.cancel')),
                h('button', {
                  type: 'submit',
                  className: 'dt-btn dt-btn-primary dt-btn-sm',
                  disabled: busy || saving || validationError !== '',
                }, t('action.save')),
              ),
            )
          : null,
        confirm && !editing
          ? h('div', { className: 'dt-task-editor' },
              h('div', { className: 'dt-confirm', role: 'alert' },
                h('span', null, t(recurrenceMode !== 'none' ? 'task.deleteRecurringConfirm' : 'task.deleteConfirm')),
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-danger dt-btn-sm',
                  disabled: busy,
                  onClick: async () => {
                    const ok = await onDelete(task.id)
                    if (ok) setConfirm(false)
                  },
                }, t('action.confirmDelete')),
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-sm',
                  disabled: busy,
                  onClick: () => setConfirm(false),
                }, t('action.cancel')),
              ),
            )
          : null,
      )
    }

    /** A weekly goal shown inside its monthly goal card, with its daily tasks. */
    function GoalSubgoal({
      goal, tasks, t, lang, todayKey, nowMinutes, recurrenceBySeries, busy, blockedIds,
      onToggle, onOpenDay, onOpenWeek, onRestore,
    }) {
      const children = tasks
        .filter((item) => item.kind === 'daily' && item.parentId === goal.id)
        .sort(goal.sequential === true
          ? chainCompare
          : (a, b) =>
              String(a.date).localeCompare(String(b.date)) ||
              compareDailyTime(a, b) ||
              sortByCreated(a, b))
      const progress = goalProgressOf(goal, tasks)
      const status = goalRollupStatus(goal, tasks, todayKey, nowMinutes)
      return h('div', {
        className: 'dt-subgoal',
        'data-done': goal.done ? '1' : '0',
        'data-status': status,
      },
        h('div', { className: 'dt-subgoal-head' },
          h(CheckButton, {
            checked: goal.done,
            label: t(goal.done ? 'a11y.reopen' : 'a11y.markDone', { title: goal.title }),
            onClick: () => { if (!busy) void onToggle(goal.id, !goal.done) },
            disabled: busy,
          }),
          h('span', { className: 'dt-subgoal-title' }, goal.title),
          h(RecurrenceChip, { mode: 'none', t, small: true }),
        ),
        h('div', { className: 'dt-subgoal-meta' },
          h('span', null, progress.total > 0
            ? t('goal.progress', { done: progress.done, total: progress.total })
            : t('goal.noChildren')),
          h('button', {
            type: 'button',
            className: 'dt-subgoal-link',
            onClick: () => onOpenWeek(goal.weekStart),
          }, t('side.openWeek') + ' →'),
        ),
        progress.total > 0 ? h(Progress, { value: percent(progress.done, progress.total), className: 'dt-subgoal-progress' }) : null,
        children.length > 0
          ? h('ul', { className: 'dt-goal-children' },
              children.map((child) => {
                const childStatus = dailyStatus(child, todayKey, nowMinutes, blockedIds)
                const childTime = formatTimeRange(child)
                const childRecurrence = child.seriesId ? recurrenceBySeries.get(child.seriesId) ?? 'none' : 'none'
                return h('li', {
                  key: child.id,
                  className: 'dt-child',
                  'data-done': child.done ? '1' : '0',
                  'data-status': childStatus,
                },
                  h(CheckButton, {
                    checked: child.done,
                    label: t(child.done ? 'a11y.reopen' : 'a11y.markDone', { title: child.title }),
                    onClick: () => {
                      if (!busy && !child.skipped && childStatus !== 'blocked') void onToggle(child.id, !child.done)
                    },
                    disabled: busy || child.skipped === true || childStatus === 'blocked',
                  }),
                  goal.sequential === true
                    ? h('span', { className: 'dt-step-badge' },
                        t('goal.step', { n: children.indexOf(child) + 1 }))
                    : null,
                  h('span', { className: 'dt-child-title' }, child.title),
                  h(RecurrenceChip, { mode: childRecurrence, t, small: true }),
                  childStatus === 'blocked' || childStatus === 'skipped' || childStatus === 'missed'
                    ? h('span', { className: 'dt-child-flag' }, t(`status.${childStatus}`))
                    : null,
                  child.skipped === true && onRestore
                    ? h('button', {
                        type: 'button',
                        className: 'dt-mini-btn',
                        disabled: busy,
                        onClick: () => { if (!busy) void onRestore(child.id) },
                      }, t('action.restore'))
                    : null,
                  childTime
                    ? h('span', { className: 'dt-child-time' }, childTime)
                    : null,
                  h('button', {
                    type: 'button',
                    className: 'dt-child-date',
                    title: t('a11y.childDate', { title: child.title, date: formatMonthDay(child.date, lang, t) }),
                    'aria-label': t('a11y.childDate', { title: child.title, date: formatMonthDay(child.date, lang, t) }),
                    onClick: () => onOpenDay(child.date),
                  }, formatShortPill(child.date)),
                )
              }),
            )
          : null,
      )
    }

    function GoalCard({
      goal, children, weeks = [], tasks, t, lang, todayKey, nowMinutes, recurrenceBySeries, busy,
      blockedIds, onToggle, onUpdate, onDelete, onAddChild, onOpenDay, onOpenWeek,
      onReschedule, onSkip, onRestore,
    }) {
      const [editing, setEditing] = useState(false)
      const [confirm, setConfirm] = useState(false)
      const [confirmToggle, setConfirmToggle] = useState(false)
      const [confirmDrop, setConfirmDrop] = useState(false)
      const [saving, setSaving] = useState(false)
      const [childTitle, setChildTitle] = useState('')
      const [childDate, setChildDate] = useState(() => {
        if (goal.kind === 'weekly') {
          const start = goal.weekStart
          const end = addDaysKey(start, 6)
          return todayKey >= start && todayKey <= end ? todayKey : start
        }
        const start = `${goal.month}-01`
        const end = monthEndKey(goal.month)
        return todayKey >= start && todayKey <= end ? todayKey : start
      })
      const isMonth = goal.kind === 'monthly'
      const progress = goalProgressOf(goal, tasks)
      const doneCount = progress.done
      const total = progress.total
      const value = percent(doneCount, total)
      const descendants = countDescendants(goal, tasks)
      const hasChildren = descendants > 0
      const rangeStart = goal.kind === 'weekly' ? goal.weekStart : `${goal.month}-01`
      const rangeEnd = goal.kind === 'weekly' ? addDaysKey(goal.weekStart, 6) : monthEndKey(goal.month)
      const checkLabel = descendants > 0
        ? t(goal.done ? 'goal.toggleReopenWithChildren' : 'goal.toggleWithChildren', { title: goal.title, n: descendants })
        : t(goal.done ? 'a11y.reopen' : 'a11y.markDone', { title: goal.title })
      const status = goalRollupStatus(goal, tasks, todayKey, nowMinutes)
      const sequential = goal.sequential === true
      const orderedChildren = sequential ? children.slice().sort(chainCompare) : children
      const activeStep = sequential
        ? orderedChildren.find((child) => !child.done && !child.skipped) ?? null
        : null
      const activeStepNumber = activeStep === null ? 0 : orderedChildren.indexOf(activeStep) + 1
      const chainOverdue = activeStep !== null &&
        dailyStatus(activeStep, todayKey, nowMinutes, blockedIds) === 'overdue'
      const parentMonth = goal.kind === 'weekly' && goal.parentId
        ? tasks.find((item) => item.id === goal.parentId) ?? null
        : null
      const parentOptions = goal.kind === 'weekly'
        ? tasks
          .filter((item) => item.kind === 'monthly' && weekOverlapsMonthKey(goal.weekStart, item.month))
          .sort((a, b) => String(a.month).localeCompare(String(b.month)) || sortByCreated(a, b))
        : []

      useEffect(() => {
        if (childDate < rangeStart || childDate > rangeEnd) {
          setChildDate(todayKey >= rangeStart && todayKey <= rangeEnd ? todayKey : rangeStart)
        }
      }, [childDate, rangeStart, rangeEnd, todayKey])

      const saveTitle = async (title) => {
        if (saving) return
        setSaving(true)
        const ok = await onUpdate(goal.id, { title })
        setSaving(false)
        if (ok) setEditing(false)
      }

      const submitChild = async (event) => {
        event.preventDefault()
        const title = childTitle.trim()
        if (title === '' || busy) return
        const ok = await onAddChild(goal.id, childDate, title)
        if (ok) setChildTitle('')
      }

      return h('article', {
        className: 'dt-goal-card',
        'data-done': goal.done ? '1' : '0',
        'data-status': status,
      },
        h('div', { className: 'dt-goal-head' },
          h(CheckButton, {
            checked: goal.done,
            label: checkLabel,
            onClick: () => {
              if (busy) return
              setConfirm(false)
              if (hasChildren) setConfirmToggle(true)
              else void onToggle(goal.id, !goal.done)
            },
            disabled: busy,
          }),
          h('div', { className: 'dt-goal-headbody' },
            editing
              ? h(InlineEdit, {
                value: goal.title,
                  ariaLabel: t('a11y.editGoal', { title: goal.title }),
                  placeholder: t('task.editPlaceholder'),
                  onSave: saveTitle,
                  onCancel: () => setEditing(false),
                  disabled: busy || saving,
                })
              : h('h3', { className: 'dt-goal-title' }, goal.title),
            !editing && !isMonth
              ? h('div', { className: 'dt-goal-headflags' },
                  h('button', {
                    type: 'button',
                    className: 'dt-chipbtn',
                    'data-on': sequential ? '1' : '0',
                    'aria-pressed': sequential ? 'true' : 'false',
                    'aria-label': t('a11y.sequential', { title: goal.title }),
                    title: t('goal.sequentialHint'),
                    disabled: busy,
                    onClick: () => {
                      if (busy) return
                      setConfirm(false)
                      setConfirmToggle(false)
                      setConfirmDrop(false)
                      void onUpdate(goal.id, { sequential: !sequential })
                    },
                  }, h(Icon, { name: 'repeat', size: 11 }), t('goal.sequential')),
                )
              : null,
          ),
          !editing
            ? h('div', { className: 'dt-task-actions' },
                h('button', {
                  type: 'button',
                  className: 'dt-iconbtn',
                  title: t('a11y.editGoal', { title: goal.title }),
                  'aria-label': t('a11y.editGoal', { title: goal.title }),
                  disabled: busy,
                  onClick: () => { setEditing(true); setConfirm(false); setConfirmToggle(false); setConfirmDrop(false) },
                }, h(Icon, { name: 'pencil', size: 15 })),
                h('button', {
                  type: 'button',
                  className: 'dt-iconbtn',
                  title: t('goal.dropGoal'),
                  'aria-label': t('goal.dropGoal'),
                  disabled: busy || goal.done || goal.skipped === true,
                  onClick: () => { setConfirm(false); setConfirmToggle(false); setConfirmDrop(true) },
                }, h(Icon, { name: 'x', size: 15 })),
                h('button', {
                  type: 'button',
                  className: 'dt-iconbtn',
                  title: t('a11y.deleteGoal', { title: goal.title }),
                  'aria-label': t('a11y.deleteGoal', { title: goal.title }),
                  disabled: busy,
                  onClick: () => { setConfirm(true); setConfirmToggle(false); setConfirmDrop(false) },
                }, h(Icon, { name: 'trash', size: 15 })),
              )
            : null,
        ),
        isMonth && weeks.length > 0
          ? h('div', { className: 'dt-goal-parent' },
              h('span', null, t('goal.weekCount', { n: weeks.length })),
            )
          : null,
        goal.kind === 'weekly'
          ? h('label', { className: 'dt-goal-parent', title: t('goal.moveParentHint') },
              h('span', null, t('goal.parentMonth')),
              h('select', {
                className: 'dt-select',
                value: goal.parentId ?? '',
                disabled: busy || saving,
                'aria-label': t('goal.parentMonth'),
                onChange: (event) => {
                  if (busy || saving) return
                  void onUpdate(goal.id, { parentId: event.target.value || null })
                },
              },
                h('option', { value: '' }, t('goal.noMonth')),
                parentOptions.map((month) => h('option', { key: month.id, value: month.id },
                  formatMonthLabel(month.month, lang, t) + ' · ' + month.title,
                )),
                goal.parentId && parentOptions.every((month) => month.id !== goal.parentId)
                  ? h('option', { value: goal.parentId }, `${formatMonthLabel(parentMonth?.month ?? goal.weekStart.slice(0, 7), lang, t)} · ${parentMonth?.title ?? ''}`)
                  : null,
              ),
            )
          : null,
        h('div', null,
          h('div', { className: 'dt-goal-meta' },
            h('span', null, total > 0
              ? t(isMonth ? 'goal.rollupProgress' : 'goal.progress', { done: doneCount, total })
              : t('goal.noChildren')),
            h('span', { className: 'dt-goal-meta-end' },
              total > 0 ? h('span', null, `${value}%`) : null,
              h(StatusChip, { status, t }),
            ),
          ),
          total > 0 ? h(Progress, { value, className: 'dt-goal-progress' }) : null,
        ),
        goal.skipped === true
          ? h('p', { className: 'dt-goal-flag-note' }, t('goal.skippedNote'))
          : null,
        chainOverdue
          ? h('div', { className: 'dt-chain-banner', role: 'status' },
              h('span', { className: 'dt-chain-banner-text' },
                t('goal.chainOverdue', { n: activeStepNumber, title: activeStep.title })),
              h('div', { className: 'dt-chain-banner-actions' },
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-primary dt-btn-sm',
                  disabled: busy,
                  onClick: () => {
                    if (!busy) void onReschedule(activeStep.id, addDaysKey(todayKey, 1), false)
                  },
                }, t('goal.chainShiftOne')),
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-sm',
                  disabled: busy,
                  onClick: () => {
                    if (!busy) void onReschedule(activeStep.id, addDaysKey(todayKey, 1), true)
                  },
                }, t('overdue.shiftChain')),
                h('button', {
                  type: 'button',
                  className: 'dt-btn dt-btn-sm',
                  disabled: busy,
                  onClick: () => { if (!busy) void onSkip(activeStep.id) },
                }, t('goal.skipStep')),
              ),
            )
          : null,
        confirm
          ? h('div', { className: 'dt-confirm', role: 'alert' },
              h('span', null, descendants > 0 ? t('goal.deleteConfirm', { n: descendants }) : t('goal.deleteConfirmEmpty')),
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-danger dt-btn-sm',
                disabled: busy,
                onClick: async () => {
                  const ok = await onDelete(goal.id)
                  if (ok) setConfirm(false)
                },
              }, t('action.confirmDelete')),
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-sm',
                disabled: busy,
                onClick: () => setConfirm(false),
              }, t('action.cancel')),
            )
          : null,
        confirmToggle
          ? h('div', { className: 'dt-confirm', 'data-neutral': '1' },
              h('span', null, t(goal.done ? 'goal.toggleReopenHint' : 'goal.toggleAllDoneHint', {
                title: goal.title,
                n: descendants,
              })),
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-primary dt-btn-sm',
                disabled: busy,
                onClick: async () => {
                  setConfirmToggle(false)
                  await onToggle(goal.id, !goal.done)
                },
              }, t(goal.done ? 'goal.reopenAll' : 'goal.toggleAllDone')),
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-sm',
                disabled: busy,
                onClick: () => setConfirmToggle(false),
              }, t('action.cancel')),
            )
          : null,
        confirmDrop
          ? h('div', { className: 'dt-confirm', role: 'alert' },
              h('span', null, t('goal.dropConfirm')),
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-danger dt-btn-sm',
                disabled: busy,
                onClick: async () => {
                  const ok = await onSkip(goal.id)
                  if (ok) setConfirmDrop(false)
                },
              }, t('goal.dropGoal')),
              h('button', {
                type: 'button',
                className: 'dt-btn dt-btn-sm',
                disabled: busy,
                onClick: () => setConfirmDrop(false),
              }, t('action.cancel')),
            )
          : null,
        isMonth && weeks.length > 0
          ? h('div', { className: 'dt-week-groups' },
              weeks.map((week) => h(GoalSubgoal, {
                key: week.id,
                goal: week,
                tasks,
                t,
                lang,
                todayKey,
                nowMinutes,
                recurrenceBySeries,
                blockedIds,
                busy,
                onToggle,
                onOpenDay,
                onOpenWeek,
                onRestore,
              })),
            )
          : null,
        orderedChildren.length > 0
          ? h('ul', { className: 'dt-goal-children' },
              orderedChildren.map((child) => {
                const childStatus = dailyStatus(child, todayKey, nowMinutes, blockedIds)
                const childTime = formatTimeRange(child)
                const childRecurrence = child.seriesId ? recurrenceBySeries.get(child.seriesId) ?? 'none' : 'none'
                return h('li', {
                  key: child.id,
                  className: 'dt-child',
                  'data-done': child.done ? '1' : '0',
                  'data-status': childStatus,
                },
                  h(CheckButton, {
                    checked: child.done,
                    label: t(child.done ? 'a11y.reopen' : 'a11y.markDone', { title: child.title }),
                    onClick: () => {
                      if (!busy && !child.skipped && childStatus !== 'blocked') void onToggle(child.id, !child.done)
                    },
                    disabled: busy || child.skipped === true || childStatus === 'blocked',
                  }),
                  sequential
                    ? h('span', { className: 'dt-step-badge' },
                        t('goal.step', { n: orderedChildren.indexOf(child) + 1 }))
                    : null,
                  h('span', { className: 'dt-child-title' }, child.title),
                  h(RecurrenceChip, { mode: childRecurrence, t, small: true }),
                  childStatus === 'blocked' || childStatus === 'skipped' || childStatus === 'missed'
                    ? h('span', { className: 'dt-child-flag' }, t(`status.${childStatus}`))
                    : null,
                  child.skipped === true
                    ? h('button', {
                        type: 'button',
                        className: 'dt-mini-btn',
                        disabled: busy,
                        onClick: () => { if (!busy) void onRestore(child.id) },
                      }, t('action.restore'))
                    : null,
                  childTime
                    ? h('span', { className: 'dt-child-time' }, childTime)
                    : null,
                  h('button', {
                    type: 'button',
                    className: 'dt-child-date',
                    title: t('a11y.childDate', { title: child.title, date: formatMonthDay(child.date, lang, t) }),
                    'aria-label': t('a11y.childDate', { title: child.title, date: formatMonthDay(child.date, lang, t) }),
                    onClick: () => onOpenDay(child.date),
                  }, formatShortPill(child.date)),
                )
              }),
            )
          : isMonth && weeks.length > 0
            ? null
            : h('p', { className: 'dt-goal-empty-children' }, t('goal.noChildren')),
        h('form', { className: 'dt-goal-add', onSubmit: submitChild },
          h('input', {
            type: 'date',
            className: 'dt-date',
            value: childDate,
            min: rangeStart,
            max: rangeEnd,
            'aria-label': t('add.aria.subtaskDate'),
            onChange: (event) => setChildDate(event.target.value),
            disabled: busy,
          }),
          h('input', {
            className: 'dt-input',
            value: childTitle,
            placeholder: t('placeholder.subtask'),
            'aria-label': t('add.aria.subtask'),
            maxLength: 160,
            onChange: (event) => setChildTitle(event.target.value),
            disabled: busy,
          }),
          h('button', {
            type: 'submit',
            className: 'dt-btn dt-btn-primary',
            disabled: busy || childTitle.trim() === '',
          }, h(Icon, { name: 'plus', size: 14 }), t('goal.addChild')),
        ),
      )
    }

    // --------------------------------------------------------------- view pieces

    function Overview({ view, t, lang, todayKey, isToday, daily, weekGoals, monthGoals, tasks }) {
      const dailyDone = daily.filter((task) => task.done).length
      const weekDone = weekGoals.filter((task) => task.done).length
      const monthDone = monthGoals.filter((task) => task.done).length
      const weekProgress = weekGoals.reduce((sum, goal) => {
        const p = goalProgressOf(goal, tasks)
        return { done: sum.done + p.done, total: sum.total + p.total }
      }, { done: 0, total: 0 })
      const monthProgress = monthGoals.reduce((sum, goal) => {
        const p = goalProgressOf(goal, tasks)
        return { done: sum.done + p.done, total: sum.total + p.total }
      }, { done: 0, total: 0 })
      let title
      let sub
      let value
      let kicker

      if (view === 'today') {
        kicker = t('overview.today.kicker')
        const remaining = daily.length - dailyDone
        if (daily.length === 0) title = t('overview.title.empty')
        else if (remaining === 0) title = t('overview.title.done')
        else if (isToday) title = t('overview.title.remaining', { n: remaining })
        else title = t('overview.title.remainingDay', { n: remaining })
        value = percent(dailyDone, daily.length)
        sub = t('overview.sub.today', { done: dailyDone, total: daily.length, percent: value })
      } else if (view === 'week') {
        kicker = t('overview.week.kicker')
        if (weekGoals.length === 0) title = t('overview.week.empty')
        else if (weekDone === weekGoals.length) title = t('overview.week.done')
        else title = t('overview.week.title', { done: weekDone, total: weekGoals.length })
        value = percent(weekDone, weekGoals.length)
        sub = t('overview.sub.goals', { subTotal: weekProgress.total, subDone: weekProgress.done })
      } else {
        kicker = t('overview.month.kicker')
        if (monthGoals.length === 0) title = t('overview.month.empty')
        else if (monthDone === monthGoals.length) title = t('overview.month.done')
        else title = t('overview.month.title', { done: monthDone, total: monthGoals.length })
        value = percent(monthDone, monthGoals.length)
        sub = t('overview.sub.goals', { subTotal: monthProgress.total, subDone: monthProgress.done })
      }

      const stats = [
        { key: 'day', label: t(isToday ? 'overview.stats.day' : 'overview.stats.dayOther'), value: `${dailyDone}/${daily.length}` },
        { key: 'week', label: t('overview.stats.week'), value: `${weekDone}/${weekGoals.length}` },
        { key: 'month', label: t('overview.stats.month'), value: `${monthDone}/${monthGoals.length}` },
      ]

      return h('section', { className: 'dt-overview', 'aria-label': kicker },
        h('div', { className: 'dt-overview-main' },
          h('div', { className: 'dt-overview-kicker' }, kicker),
          h('h2', { className: 'dt-overview-title' }, title),
          h('p', { className: 'dt-overview-sub' }, sub),
          h(Progress, { value }),
        ),
        h('div', { className: 'dt-overview-stats', 'aria-label': t('overview.stats.day') },
          stats.map((stat) => h('div', { key: stat.key, className: 'dt-stat' },
            h('div', { className: 'dt-stat-label' }, stat.label),
            h('div', { className: 'dt-stat-value' }, stat.value),
          )),
        ),
      )
    }

    function GoalSide({ kind, goals, tasks, t, busy, todayKey, nowMinutes, onOpen }) {
      const isWeek = kind === 'weekly'
      const sortedGoals = goals.slice().sort(sortGoals)
      return h('section', { className: 'dt-side-card dt-side-goalcard' },
        h('div', { className: 'dt-side-head' },
          h('h3', { className: 'dt-side-title' }, t(isWeek ? 'side.week' : 'side.month')),
          h('button', {
            type: 'button',
            className: 'dt-side-link',
            onClick: onOpen,
          }, t(goals.length === 0
            ? (isWeek ? 'side.addWeek' : 'side.addMonth')
            : (isWeek ? 'side.openWeek' : 'side.openMonth')),
            h(Icon, { name: 'arrowRight', size: 13 })),
        ),
        sortedGoals.length > 0
          ? h('div', { className: 'dt-side-goals' }, sortedGoals.map((goal) => {
              const progress = goalProgressOf(goal, tasks)
              const done = progress.done
              const status = goalRollupStatus(goal, tasks, todayKey, nowMinutes)
              return h('div', { key: goal.id, className: 'dt-side-goal', 'data-status': status },
                h('div', { className: 'dt-side-goal-title' },
                  h('span', null, goal.title),
                  h('span', { className: 'dt-side-goal-count' }, `${done}/${progress.total}`),
                ),
                h(Progress, { value: percent(done, progress.total), className: 'dt-side-progress' }),
              )
            }))
          : h('p', { className: 'dt-side-empty' }, t(isWeek ? 'side.emptyWeek' : 'side.emptyMonth')),
      )
    }

    function CapacityEditor({ t, draft, busy, error, onChange, onRemove, onAdd, onCancel, onSave }) {
      return h('div', { className: 'dt-capacity-editor' },
        ['workday', 'weekend'].map((group) => h('div', { key: group, className: 'dt-capacity-group' },
          h('p', { className: 'dt-capacity-group-title' }, t(`capacity.${group}`)),
          (draft[group] ?? []).map((window, index) => h('div', { key: index, className: 'dt-capacity-row' },
            h('input', {
              type: 'time',
              className: 'dt-date',
              value: window.start,
              'aria-label': `${t(`capacity.${group}`)} ${index + 1} ${t('editor.start')}`,
              disabled: busy,
              onChange: (event) => onChange(group, index, 'start', event.target.value),
            }),
            h('span', { className: 'dt-capacity-row-sep' }, '–'),
            h('input', {
              type: 'time',
              className: 'dt-date',
              value: window.end,
              'aria-label': `${t(`capacity.${group}`)} ${index + 1} ${t('editor.end')}`,
              disabled: busy,
              onChange: (event) => onChange(group, index, 'end', event.target.value),
            }),
            h('button', {
              type: 'button',
              className: 'dt-iconbtn',
              title: t('capacity.remove'),
              'aria-label': `${t('capacity.remove')} ${t(`capacity.${group}`)} ${index + 1}`,
              disabled: busy,
              onClick: () => onRemove(group, index),
            }, h(Icon, { name: 'trash', size: 14 })),
          )),
          h('div', null, h('button', {
            type: 'button',
            className: 'dt-btn dt-btn-soft dt-btn-sm',
            disabled: busy || (draft[group]?.length ?? 0) >= CAPACITY_MAX_WINDOWS,
            onClick: () => onAdd(group),
          }, h(Icon, { name: 'plus', size: 13 }), t('capacity.add'))),
        )),
        h('p', { className: 'dt-capacity-editor-hint' }, t('capacity.hintShort')),
        error ? h('p', { className: 'dt-capacity-editor-error', role: 'alert' }, error) : null,
        h('div', { className: 'dt-capacity-editor-actions' },
          h('button', { type: 'button', className: 'dt-btn dt-btn-soft dt-btn-sm', disabled: busy, onClick: onCancel }, t('capacity.cancel')),
          h('button', { type: 'button', className: 'dt-btn dt-btn-primary dt-btn-sm', disabled: busy, onClick: onSave }, t('capacity.save')),
        ),
      )
    }

    function CapacityCard({
      t, lang, capacity, tasks, selectedDate, todayKey,
      onSaveCapacity, busy,
    }) {
      const [editing, setEditing] = useState(false)
      const [draft, setDraft] = useState(() => cloneCapacity(capacity))
      const [localError, setLocalError] = useState(null)
      const [justSaved, setJustSaved] = useState(false)
      useEffect(() => {
        if (!editing) setDraft(cloneCapacity(capacity))
      }, [capacity, editing])
      const summary = capacitySummary(capacity, selectedDate, tasks)
      const startEditing = () => {
        setDraft(cloneCapacity(capacity))
        setLocalError(null)
        setEditing(true)
      }
      const change = (group, index, field, value) => {
        setDraft((current) => {
          const next = cloneCapacity(current)
          next[group][index] = { ...next[group][index], [field]: value }
          return next
        })
        setLocalError(null)
      }
      const remove = (group, index) => {
        setDraft((current) => {
          const next = cloneCapacity(current)
          next[group].splice(index, 1)
          return next
        })
        setLocalError(null)
      }
      const add = (group) => {
        setDraft((current) => {
          const next = cloneCapacity(current)
          if (next[group].length >= CAPACITY_MAX_WINDOWS) return next
          const list = next[group]
          const last = list[list.length - 1]
          const start = last ? last.end : '09:00'
          const end = timeToMinutes(start) !== null ? start : '09:00'
          next[group] = [...list, { start: end, end: end === '09:00' ? '10:00' : '23:59' }]
          return next
        })
        setLocalError(null)
      }
      const save = async () => {
        let normalized
        try {
          normalized = normalizeCapacityForSave(draft)
        } catch (error) {
          setLocalError(t(error.message === 'many' ? 'capacity.error.many' : 'capacity.error.invalid'))
          return
        }
        const ok = await onSaveCapacity(normalized)
        if (ok) {
          setJustSaved(true)
          setEditing(false)
        }
      }
      useEffect(() => {
        if (!justSaved) return undefined
        const timer = setTimeout(() => setJustSaved(false), 2200)
        return () => clearTimeout(timer)
      }, [justSaved])
      return h('section', { className: 'dt-side-card dt-capacity' },
        h('div', { className: 'dt-capacity-head' },
          h('h3', { className: 'dt-capacity-title' }, h(Icon, { name: 'clock', size: 14 }), t('capacity.title')),
          h('div', { className: 'dt-capacity-head-actions' },
            justSaved ? h('span', { className: 'dt-capacity-saved' }, t('capacity.saved')) : null,
            editing
              ? null
              : h('button', { type: 'button', className: 'dt-side-link', disabled: busy, onClick: startEditing }, t('capacity.edit')),
          ),
        ),
        editing
          ? h(CapacityEditor, {
              t,
              draft,
              busy,
              error: localError,
              onChange: change,
              onRemove: remove,
              onAdd: add,
              onCancel: () => { setEditing(false); setLocalError(null); setDraft(cloneCapacity(capacity)) },
              onSave: () => void save(),
            })
          : h(React.Fragment, null,
              h('p', { className: 'dt-capacity-usage' }, t('capacity.hint', {
                date: selectedDate === todayKey ? t('capacity.todayLabel') : formatMonthDay(selectedDate, lang, t),
                scheduled: formatMinutesRange(summary.scheduled, lang),
                available: formatMinutesRange(summary.available, lang),
              })),
              summary.windows.length === 0
                ? h('p', { className: 'dt-capacity-usage' }, t('capacity.empty'))
                : h(React.Fragment, null,
                    h(Progress, {
                      value: summary.available > 0 ? Math.min(100, percent(summary.scheduled, summary.available)) : summary.scheduled > 0 ? 100 : 0,
                      className: `dt-capacity-bar${summary.overflow > 0 ? ' over' : ''}`,
                    }),
                    h('p', {
                      className: `dt-capacity-usage${summary.overflow > 0 ? ' over' : summary.available > 0 && summary.remaining === 0 ? ' full' : ''}`,
                    }, summary.overflow > 0
                      ? t('capacity.over', { minutes: formatMinutesRange(summary.overflow, lang) })
                      : summary.remaining === 0 && summary.available > 0
                        ? t('capacity.full')
                        : t('capacity.remaining', { minutes: formatMinutesRange(summary.remaining, lang) })),
                  ),
            ),
      )
    }

    function CalendarCard({ t, lang, todayKey, nowMinutes, selectedDate, tasks, onPick }) {
      const [month, setMonth] = useState(() => selectedDate.slice(0, 7))
      useEffect(() => {
        setMonth(selectedDate.slice(0, 7))
      }, [selectedDate])
      const first = `${month}-01`
      const leading = (weekdayKey(first) + 6) % 7
      const totalDays = Number(monthEndKey(month).slice(8, 10))
      const byDate = new Map()
      for (const task of tasks) {
        if (task.kind !== 'daily' || typeof task.date !== 'string') continue
        if (!byDate.has(task.date)) byDate.set(task.date, [])
        byDate.get(task.date).push(task)
      }
      const stats = calendarMonthStats(month, tasks, todayKey, nowMinutes)
      const todayMonth = todayKey.slice(0, 7)
      const changeMonth = (delta) => setMonth((current) => addMonthsKey(current, delta))
      const cells = []
      for (let index = 0; index < leading; index += 1) {
        cells.push(h('span', { key: `pad-${index}`, className: 'dt-calendar-day blank', 'aria-hidden': 'true' }))
      }
      for (let day = 1; day <= totalDays; day += 1) {
        const dateKey = `${month}-${pad2(day)}`
        const dayTasks = byDate.get(dateKey) ?? []
        const doneCount = dayTasks.filter((task) => task.done).length
        const allDone = dayTasks.length > 0 && doneCount === dayTasks.length
        const hasOverdue = dayTasks.some((task) => dailyStatus(task, todayKey, nowMinutes) === 'overdue')
        const classes = ['dt-calendar-day']
        if (dateKey === todayKey) classes.push('today')
        if (dateKey === selectedDate) classes.push('selected')
        if (allDone) classes.push('all-done')
        else if (hasOverdue) classes.push('has-overdue')
        else if (dayTasks.length > 0) classes.push('has-open')
        if (hasOverdue && allDone) classes.push('has-overdue')
        const summaryText = dayTasks.length > 0
          ? `${dateKey} · ${t('calendar.daySummary', { done: doneCount, total: dayTasks.length })}`
          : `${dateKey} · ${t('calendar.empty')}`
        cells.push(h('button', {
          key: dateKey,
          type: 'button',
          className: classes.join(' '),
          'aria-label': `${t('calendar.pickDay', { date: dateKey })} · ${summaryText}`,
          title: summaryText,
          'aria-pressed': dateKey === selectedDate ? 'true' : 'false',
          onClick: () => onPick(dateKey),
        },
          h('span', { className: 'dt-calendar-num' }, String(day)),
          dayTasks.length > 0
            ? h('span', { className: 'dt-calendar-count' }, `${doneCount}/${dayTasks.length}`)
            : null,
        ))
      }
      return h('div', { className: 'dt-calendar' },
        h('div', { className: 'dt-calendar-head' },
          h('h4', { className: 'dt-calendar-title' }, h(Icon, { name: 'calendar', size: 14 }), t('calendar.title')),
          month !== todayMonth || selectedDate !== todayKey
            ? h('button', {
                type: 'button',
                className: 'dt-side-link',
                onClick: () => {
                  setMonth(todayMonth)
                  onPick(todayKey)
                },
              }, t('calendar.today'))
            : h('span', { className: 'dt-calendar-nav' },
                h('button', {
                  type: 'button',
                  className: 'dt-cal-iconbtn',
                  title: t('calendar.prevMonth'),
                  'aria-label': t('calendar.prevMonth'),
                  onClick: () => changeMonth(-1),
                }, h(Icon, { name: 'chevronLeft', size: 15 })),
                h('button', {
                  type: 'button',
                  className: 'dt-cal-iconbtn',
                  title: t('calendar.nextMonth'),
                  'aria-label': t('calendar.nextMonth'),
                  onClick: () => changeMonth(1),
                }, h(Icon, { name: 'chevronRight', size: 15 })),
              ),
        ),
        h('div', { className: 'dt-calendar-monthrow' },
          h('span', { className: 'dt-calendar-month' }, formatMonthLabel(month, lang, t)),
          month !== todayMonth || selectedDate !== todayKey
            ? h('span', { className: 'dt-calendar-nav' },
                h('button', {
                  type: 'button',
                  className: 'dt-cal-iconbtn',
                  title: t('calendar.prevMonth'),
                  'aria-label': t('calendar.prevMonth'),
                  onClick: () => changeMonth(-1),
                }, h(Icon, { name: 'chevronLeft', size: 15 })),
                h('button', {
                  type: 'button',
                  className: 'dt-cal-iconbtn',
                  title: t('calendar.nextMonth'),
                  'aria-label': t('calendar.nextMonth'),
                  onClick: () => changeMonth(1),
                }, h(Icon, { name: 'chevronRight', size: 15 })),
              )
            : null,
        ),
        h('div', { className: 'dt-calendar-grid', role: 'group', 'aria-label': t('calendar.title') },
          [1, 2, 3, 4, 5, 6, 0].map((weekday) => h('span', {
            key: `head-${weekday}`,
            className: `dt-calendar-weekday${weekday === 0 || weekday === 6 ? ' we' : ''}`,
            'aria-hidden': 'true',
          }, lang === 'zh' ? t(`weekday.${weekday}`).slice(-1) : t(`weekday.${weekday}`).slice(0, 3))),
          cells,
        ),
        h('p', { className: 'dt-calendar-legend' }, t('calendar.legend')),
        h('div', { className: 'dt-calendar-stats', 'aria-label': t('stats.title') },
          h('div', { className: 'dt-cstat' },
            h('div', { className: 'dt-cstat-label' }, t('stats.rate')),
            h('div', { className: 'dt-cstat-value' }, `${stats.rate}%`),
            h('div', { className: 'dt-cstat-sub' }, `${stats.done}/${stats.total} ${t('stats.taskUnit')}`),
          ),
          h('div', { className: 'dt-cstat' },
            h('div', { className: 'dt-cstat-label' }, t('stats.overdue')),
            h('div', { className: `dt-cstat-value${stats.overdue > 0 ? ' over' : ''}` }, `${stats.overdue} ${t('stats.taskUnit')}`),
          ),
          h('div', { className: 'dt-cstat' },
            h('div', { className: 'dt-cstat-label' }, t('stats.perfect')),
            h('div', { className: 'dt-cstat-value' }, `${stats.perfectDays} ${t('stats.dayUnit')}`),
            h('div', { className: 'dt-cstat-sub' }, `${stats.activeDays} ${t('stats.dayUnit')}`),
          ),
        ),
        h('p', { className: 'dt-calendar-note' }, t('stats.note')),
      )
    }

    function DailyView({
      t, lang, date, todayKey, nowMinutes, tasks, allTasks, childrenMap, byId, todayParentOptions,
      recurrenceBySeries, blockedIds, overdue, isToday,
      busy, onShift, onReset, onToggle, onUpdate, onDelete, onCreate,
      onReschedule, onSkip, onRestore,
      weekGoals, monthGoals, onOpenWeek, onOpenMonth, capacity, onSaveCapacity, onOpenDay,
    }) {
      const sorted = tasks.slice().sort(sortDaily)
      const todo = sorted.filter((task) => !task.done && !task.skipped)
      const done = sorted.filter((task) => task.done)
      const skippedList = sorted.filter((task) => !task.done && task.skipped)
      const sharedRowProps = {
        t,
        lang,
        busy,
        todayKey,
        nowMinutes,
        blockedIds,
        onToggle,
        onUpdate,
        onDelete,
        onReschedule,
        onSkip,
        onRestore,
      }
      return h(React.Fragment, null,
        h('div', { className: 'dt-layout' },
          h('div', { className: 'dt-main' },
            h(AddDailyForm, {
              t,
              date,
              parentOptions: todayParentOptions,
              busy,
              onSubmit: onCreate,
              onGoWeek: onOpenWeek,
              onGoMonth: onOpenMonth,
            }),
            isToday && overdue.length > 0
              ? h(OverdueSection, {
                  tasks: overdue,
                  parentById: byId,
                  t,
                  lang,
                  todayKey,
                  busy,
                  onReschedule,
                  onSkip,
                })
              : null,
            todo.length > 0
              ? h(React.Fragment, null,
                  h('div', { className: 'dt-section-head' },
                    h('span', { className: 'dt-section-name' }, h('span', { className: 'dt-section-dot' }), t('section.todo')),
                    h('span', { className: 'dt-section-count' }, t('section.count', { n: todo.length })),
                  ),
                  h('div', { className: 'dt-list' },
                    todo.map((task) => h(DailyTaskRow, {
                      ...sharedRowProps,
                      key: task.id,
                      task,
                      parent: task.parentId ? byId.get(task.parentId) : null,
                      recurrenceMode: task.seriesId ? recurrenceBySeries.get(task.seriesId) ?? 'none' : 'none',
                    })),
                  ),
                )
              : null,
            todo.length === 0 && done.length === 0 && skippedList.length === 0
              ? h('div', { className: 'dt-empty' },
                  h('p', { className: 'dt-empty-title' }, t('daily.empty.title')),
                  h('p', { className: 'dt-empty-desc' }, t('daily.empty.desc')),
                )
              : null,
            skippedList.length > 0
              ? h(React.Fragment, null,
                  h('div', { className: 'dt-section-head' },
                    h('span', { className: 'dt-section-name' }, h('span', { className: 'dt-section-dot', 'data-muted': '1' }), t('section.skipped')),
                    h('span', { className: 'dt-section-count' }, t('section.count', { n: skippedList.length })),
                  ),
                  h('div', { className: 'dt-list' },
                    skippedList.map((task) => h(DailyTaskRow, {
                      ...sharedRowProps,
                      key: task.id,
                      task,
                      parent: task.parentId ? byId.get(task.parentId) : null,
                      recurrenceMode: task.seriesId ? recurrenceBySeries.get(task.seriesId) ?? 'none' : 'none',
                    })),
                  ),
                )
              : null,
            done.length > 0
              ? h(React.Fragment, null,
                  h('div', { className: 'dt-section-head' },
                    h('span', { className: 'dt-section-name' }, h('span', { className: 'dt-section-dot', 'data-muted': '1' }), t('section.done')),
                    h('span', { className: 'dt-section-count' }, t('section.count', { n: done.length })),
                  ),
                  h('div', { className: 'dt-list' },
                    done.map((task) => h(DailyTaskRow, {
                      ...sharedRowProps,
                      key: task.id,
                      task,
                      parent: task.parentId ? byId.get(task.parentId) : null,
                      recurrenceMode: task.seriesId ? recurrenceBySeries.get(task.seriesId) ?? 'none' : 'none',
                    })),
                  ),
                )
              : null,
          ),
          h('aside', { className: 'dt-side' },
            h(CapacityCard, {
              t,
              lang,
              todayKey,
              capacity,
              tasks: allTasks,
              selectedDate: date,
              onSaveCapacity,
              busy,
            }),
            h(GoalSide, { kind: 'weekly', goals: weekGoals, tasks: allTasks, t, busy, todayKey, nowMinutes, onOpen: onOpenWeek }),
            h(GoalSide, { kind: 'monthly', goals: monthGoals, tasks: allTasks, t, busy, todayKey, nowMinutes, onOpen: onOpenMonth }),
            h(CalendarCard, {
              t,
              lang,
              todayKey,
              nowMinutes,
              selectedDate: date,
              tasks: allTasks,
              onPick: (dateKey) => onOpenDay(dateKey),
            }),
          ),
        ),
      )
    }

    function GoalBoard({
      kind, t, lang, anchorDate, todayKey, nowMinutes, goals, tasks, childrenMap, busy,
      recurrenceBySeries, blockedIds,
      onToggle, onUpdate, onDelete, onAddChild, onCreate, onOpenDay, onOpenWeek,
      onReschedule, onSkip, onRestore,
    }) {
      const isWeek = kind === 'weekly'
      const sorted = goals.slice().sort(sortGoals)
      return h(React.Fragment, null,
        h(AddGoalForm, { kind, t, busy, onSubmit: onCreate }),
        sorted.length === 0
          ? h('div', { className: 'dt-empty' },
              h('p', { className: 'dt-empty-title' }, t(isWeek ? 'goal.emptyTitleWeek' : 'goal.emptyTitleMonth')),
              h('p', { className: 'dt-empty-desc' }, t('goal.emptyDesc')),
            )
          : h('div', { className: 'dt-goal-grid' },
              sorted.map((goal) => {
                const weeks = isWeek
                  ? []
                  : tasks
                    .filter((item) => item.kind === 'weekly' && item.parentId === goal.id)
                    .sort(sortGoals)
                return h(GoalCard, {
                  key: goal.id,
                  goal,
                  children: childrenMap.get(goal.id) ?? [],
                  weeks,
                  tasks,
                  t,
                  lang,
                  todayKey,
                  nowMinutes,
                  recurrenceBySeries,
                  blockedIds,
                  busy,
                  onToggle,
                  onUpdate,
                  onDelete,
                  onAddChild,
                  onOpenDay,
                  onOpenWeek,
                  onReschedule,
                  onSkip,
                  onRestore,
                })
              }),
            ),
      )
    }

    // ---------------------------------------------------------------- data access

    const API_ERROR_KEYS = {
      invalid: 'error.invalid',
      'not-found': 'error.notFound',
      conflict: 'error.conflict',
      forbidden: 'error.forbidden',
      'payload-too-large': 'error.tooLarge',
      corrupt: 'error.corrupt',
      internal: 'error.internal',
      'recurrence-window-closed': 'error.recurrenceClosed',
      'recurrence-outside-week': 'error.recurrenceOutsideWeek',
      'recurrence-past': 'error.recurrencePast',
      blocked: 'error.blocked',
    }

    function apiErrorMessage(payload, status) {
      const key = API_ERROR_KEYS[payload?.error?.code]
      if (key !== undefined) return translate(activeLang, key)
      if (status === 401 || status === 403) return translate(activeLang, 'error.forbidden')
      if (status === 404) return translate(activeLang, 'error.notFound')
      if (status === 413) return translate(activeLang, 'error.tooLarge')
      return translate(activeLang, 'error.unknown')
    }

    async function apiRequest(endpoint, options = {}) {
      let response
      try {
        response = await fetch(`${API}/${endpoint}`, {
          credentials: 'same-origin',
          cache: 'no-store',
          ...options,
        })
      } catch (error) {
        throw new Error(translate(activeLang, 'error.network'))
      }
      let payload = null
      try {
        payload = await response.json()
      } catch {
        throw new Error(translate(activeLang, 'error.badResponse'))
      }
      if (!response.ok || payload?.ok !== true) {
        throw new Error(apiErrorMessage(payload, response.status))
      }
      return payload
    }

    async function apiAction(action, fields) {
      return apiRequest('action', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...fields }),
      })
    }

    // ------------------------------------------------------------------- panel

    function Panel({ ctx, lang }) {
      const t = useCallback((key, params) => translate(lang, key, params), [lang])
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState(null)
      const [view, setView] = useState('today')
      const [anchorDate, setAnchorDate] = useState(() => localDateKey())
      const [busy, setBusy] = useState(false)
      const [notice, setNotice] = useState(null)
      const [now, setNow] = useState(() => new Date())
      const busyRef = useRef(false)
      const mutationVersionRef = useRef(0)
      const previousTodayRef = useRef(localDateKey())

      const load = useCallback(async () => {
        mutationVersionRef.current += 1
        setLoading(true)
        setError(null)
        try {
          const payload = await apiRequest('state')
          setState(payload.state)
        } catch (cause) {
          setError(cause.message || translate(activeLang, 'error.unknown'))
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => {
        void load()
      }, [load])

      const syncState = useCallback(async () => {
        if (busyRef.current) return
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
        const version = mutationVersionRef.current
        try {
          const payload = await apiRequest('state')
          if (busyRef.current || mutationVersionRef.current !== version) return
          setState(payload.state)
          setError(null)
        } catch {
          // A background sync must not replace a working list with a transient error.
        }
      }, [])

      useEffect(() => {
        const tick = () => {
          setNow(new Date())
          if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void syncState()
        }
        const timer = setInterval(tick, 30_000)
        const onVisibility = () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'visible') tick()
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        return () => {
          clearInterval(timer)
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [syncState])

      const perform = useCallback(async (work) => {
        if (busyRef.current) return false
        mutationVersionRef.current += 1
        busyRef.current = true
        setBusy(true)
        try {
          const payload = await work()
          if (payload?.state) setState(payload.state)
          setError(null)
          setNotice(null)
          return true
        } catch (cause) {
          setNotice(cause?.message || translate(activeLang, 'error.unknown'))
          return false
        } finally {
          busyRef.current = false
          setBusy(false)
        }
      }, [])

      const createTask = useCallback((fields) => perform(() => apiAction('create', { task: fields })), [perform])
      const updateTask = useCallback((id, patch) => perform(() => apiAction('update', { id, patch })), [perform])
      const setDone = useCallback((id, done) => perform(() => apiAction('setDone', { id, done })), [perform])
      const rescheduleTask = useCallback((id, date, shiftChain) => perform(() => apiAction('reschedule', {
        id,
        date,
        shiftChain: shiftChain === true,
      })), [perform])
      const skipTask = useCallback((id) => perform(() => apiAction('skip', { id })), [perform])
      const restoreTask = useCallback((id) => perform(() => apiAction('restore', { id })), [perform])
      const deleteTask = useCallback((id) => perform(() => apiAction('delete', { id })), [perform])
      const saveCapacity = useCallback((capacity) => perform(() => apiAction('setCapacity', { capacity })), [perform])

      const tasks = state?.tasks ?? []
      const byId = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks])
      const blockedIds = useMemo(() => blockedTaskIds(tasks), [tasks])
      const childrenMap = useMemo(() => {
        const map = new Map()
        for (const task of tasks) {
          if (task.kind !== 'daily' || task.parentId === null) continue
          if (!map.has(task.parentId)) map.set(task.parentId, [])
          map.get(task.parentId).push(task)
        }
        for (const list of map.values()) {
          list.sort((a, b) =>
            String(a.date).localeCompare(String(b.date)) ||
            compareDailyTime(a, b) ||
            sortByCreated(a, b))
        }
        return map
      }, [tasks])

      const todayKey = localDateKey(now)
      const nowMinutes = now.getHours() * 60 + now.getMinutes()
      const overdueTasks = useMemo(() => tasks
        .filter((task) =>
          task.kind === 'daily' && task.date < todayKey && !task.done && !task.skipped
          && !blockedIds.has(task.id))
        .sort((a, b) =>
          String(a.date).localeCompare(String(b.date)) || compareDailyTime(a, b) || sortByCreated(a, b)),
      [tasks, todayKey, blockedIds])
      useEffect(() => {
        const previous = previousTodayRef.current
        if (previous === todayKey) return
        previousTodayRef.current = todayKey
        if (view === 'today' && anchorDate === previous) setAnchorDate(todayKey)
      }, [todayKey, view, anchorDate])
      const weekStart = startOfWeekKey(anchorDate)
      const weekEnd = addDaysKey(weekStart, 6)
      const month = anchorDate.slice(0, 7)
      const daily = useMemo(
        () => tasks.filter((task) => task.kind === 'daily' && task.date === anchorDate),
        [tasks, anchorDate],
      )
      const weekGoals = useMemo(
        () => tasks.filter((task) => task.kind === 'weekly' && task.weekStart === weekStart),
        [tasks, weekStart],
      )
      const monthGoals = useMemo(
        () => tasks.filter((task) => task.kind === 'monthly' && task.month === month),
        [tasks, month],
      )
      const todayWeekStart = startOfWeekKey(todayKey)
      const todayMonth = todayKey.slice(0, 7)
      const recurrenceClosed = weekdayKey(todayKey) === 0 && nowMinutes >= SUNDAY_RESET_HOUR * 60
      const recurrenceBySeries = useMemo(() => {
        const map = new Map()
        for (const recurrence of state?.recurrences ?? []) {
          if (recurrence.ongoing) map.set(recurrence.id, `long-${recurrence.mode}`)
          else if (!recurrenceClosed && recurrence.weekStart === todayWeekStart) map.set(recurrence.id, recurrence.mode)
        }
        return map
      }, [state, todayWeekStart, recurrenceClosed])
      const todayParentOptions = useMemo(
        () => tasks
          .filter((task) =>
            (task.kind === 'weekly' && task.weekStart === weekStart) ||
            (task.kind === 'monthly' && task.month === month)
          )
          .sort((a, b) => {
            if (a.kind !== b.kind) return a.kind === 'weekly' ? -1 : 1
            return sortByCreated(a, b)
          }),
        [tasks, weekStart, month],
      )

      const changeTab = (next) => {
        setView(next)
        setAnchorDate(localDateKey())
      }
      const shiftPeriod = (delta) => {
        if (view === 'today') setAnchorDate((current) => addDaysKey(current, delta))
        else if (view === 'week') setAnchorDate((current) => addDaysKey(current, delta * 7))
        else setAnchorDate((current) => `${addMonthsKey(current.slice(0, 7), delta)}-01`)
      }
      const resetPeriod = () => setAnchorDate(localDateKey())
      const openDay = (date) => {
        setView('today')
        setAnchorDate(date)
      }
      const openPeriod = (next) => setView(next)

      const addGoal = useCallback(async (title) => perform(() => apiAction('create', {
        task: view === 'week'
          ? { kind: 'weekly', title, weekStart }
          : { kind: 'monthly', title, month },
      })), [perform, view, weekStart, month])
      const addSubtask = useCallback((parentId, date, title) => perform(() => apiAction('create', {
        task: { kind: 'daily', title, date, parentId },
      })), [perform])
      const addDailyTask = useCallback((task) => perform(() => apiAction('create', { task })), [perform])

      if (loading && state === null) {
        return h('div', { className: 'dt-root' }, h('style', null, CSS),
          h('div', { className: 'dt-shell' }, h(Spinner, { label: t('loading') })),
        )
      }

      if (error !== null && state === null) {
        return h('div', { className: 'dt-root' }, h('style', null, CSS),
          h('div', { className: 'dt-shell' },
            h(ErrorBox, {
              title: t('loading.errorTitle'),
              message: error,
              actionLabel: t('action.retry'),
              onAction: () => void load(),
            }),
          ),
        )
      }

      const navResetLabel = view === 'today' ? t('nav.today') : view === 'week' ? t('nav.thisWeek') : t('nav.thisMonth')
      const isCurrentPeriod = view === 'today'
        ? anchorDate === todayKey
        : view === 'week'
          ? weekStart === todayWeekStart
          : month === todayMonth
      const kicker = view === 'today'
        ? t(anchorDate === todayKey ? 'view.kicker.today' : 'view.kicker.day', { weekday: t(`weekday.${weekdayKey(anchorDate)}`) })
        : view === 'week'
          ? t(weekStart === todayWeekStart ? 'view.kicker.week' : 'view.kicker.otherWeek')
          : t(month === todayMonth ? 'view.kicker.month' : 'view.kicker.otherMonth')
      const title = view === 'today'
        ? formatDateFull(anchorDate, lang, t)
        : view === 'week'
          ? formatWeekRange(weekStart, weekEnd, lang, t)
          : formatMonthLabel(month, lang, t)
      const isToday = anchorDate === todayKey
      return h('div', {
        className: 'dt-root',
        'aria-busy': busy || (loading && state !== null) ? 'true' : 'false',
      },
        h('style', null, CSS),
        busy || (loading && state !== null)
          ? h('div', { className: 'dt-saving', role: 'status' }, t(busy ? 'saving' : 'refreshing'))
          : null,
        h('div', { className: 'dt-shell' },
          error !== null
            ? h(ErrorBox, {
                title: t(state === null ? 'loading.errorTitle' : 'loading.refreshErrorTitle'),
                message: error,
                actionLabel: t('action.retry'),
                onAction: () => void load(),
              })
            : null,
          h('header', { className: 'dt-topbar' },
            h('div', { className: 'dt-brand' },
              h('span', { className: 'dt-brandmark' }, h(Logo, { size: 25 })),
              h('div', null,
                h('h1', { className: 'dt-brand-title' }, t('entry.label')),
                h('p', { className: 'dt-brand-sub' }, t('brand.subtitle')),
              ),
            ),
            h('div', { className: 'dt-top-actions' },
              h('div', { className: 'dt-tabs', role: 'group', 'aria-label': t('entry.label') },
                ['today', 'week', 'month'].map((key) => h('button', {
                  key,
                  type: 'button',
                  className: 'dt-tab',
                  'aria-pressed': view === key ? 'true' : 'false',
                  onClick: () => changeTab(key),
                }, t(`view.${key}`))),
              ),
              h('button', {
                type: 'button',
                className: 'dt-iconbtn',
                title: t('action.refresh'),
                'aria-label': t('action.refresh'),
                onClick: () => { if (!loading) void load() },
                disabled: loading || busy,
              }, h(Icon, { name: 'refresh', size: 16 })),
            ),
          ),
          h('div', { className: 'dt-view-head' },
            h('div', null,
              h('div', { className: 'dt-kicker' }, kicker),
              h('h2', { className: 'dt-title' }, title),
            ),
            h('div', { className: 'dt-period-nav' },
              h('button', {
                type: 'button',
                className: 'dt-navbtn',
                title: t('nav.prev'),
                'aria-label': t('nav.prev'),
                onClick: () => shiftPeriod(-1),
              }, h(Icon, { name: 'chevronLeft', size: 17 })),
              h('button', {
                type: 'button',
                className: 'dt-navbtn',
                'data-primary': '1',
                disabled: isCurrentPeriod,
                onClick: resetPeriod,
              }, navResetLabel),
              h('button', {
                type: 'button',
                className: 'dt-navbtn',
                title: t('nav.next'),
                'aria-label': t('nav.next'),
                onClick: () => shiftPeriod(1),
              }, h(Icon, { name: 'chevronRight', size: 17 })),
            ),
          ),
          h(Overview, {
            view,
            t,
            lang,
            todayKey,
            isToday,
            daily,
            weekGoals,
            monthGoals,
            tasks,
          }),
          view === 'today'
            ? h(DailyView, {
                t,
                lang,
                date: anchorDate,
                todayKey,
                nowMinutes,
                tasks: daily,
                childrenMap,
                byId,
                todayParentOptions,
                recurrenceBySeries,
                blockedIds,
                overdue: overdueTasks,
                isToday,
                busy,
                onShift: shiftPeriod,
                onReset: resetPeriod,
                onToggle: setDone,
                onUpdate: updateTask,
                onDelete: deleteTask,
                onReschedule: rescheduleTask,
                onSkip: skipTask,
                onRestore: restoreTask,
                onCreate: addDailyTask,
                weekGoals,
                monthGoals,
                onOpenWeek: () => openPeriod('week'),
                onOpenMonth: () => openPeriod('month'),
                allTasks: tasks,
                capacity: state?.settings?.capacity ?? null,
                onSaveCapacity: saveCapacity,
                onOpenDay: openDay,
              })
            : h(GoalBoard, {
                kind: view === 'week' ? 'weekly' : 'monthly',
                t,
                lang,
                anchorDate,
                todayKey,
                nowMinutes,
                goals: view === 'week' ? weekGoals : monthGoals,
                tasks,
                childrenMap,
                recurrenceBySeries,
                blockedIds,
                busy,
                onToggle: setDone,
                onUpdate: updateTask,
                onDelete: deleteTask,
                onReschedule: rescheduleTask,
                onSkip: skipTask,
                onRestore: restoreTask,
                onAddChild: addSubtask,
                onCreate: addGoal,
                onOpenDay: openDay,
                onOpenWeek: (weekStartKey) => {
                  setView('week')
                  setAnchorDate(weekStartKey)
                },
              }),
          notice !== null
            ? h('div', { className: 'dt-toast', role: 'alert' },
                h('span', { className: 'dt-toast-text' }, notice),
                h('button', {
                  type: 'button',
                  className: 'dt-iconbtn',
                  title: t('action.close'),
                  'aria-label': t('action.close'),
                  onClick: () => setNotice(null),
                }, h(Icon, { name: 'x', size: 15 })),
              )
            : null,
        ),
      )
    }

    // ---------------------------------------------------------- locale + boundary

    class PanelBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }

      static getDerivedStateFromError(error) {
        return { error }
      }

      componentDidCatch(error) {
        try {
          console.error('[dsh-daily-tasks] panel render failed', error)
        } catch {
          /* logging must never throw */
        }
      }

      render() {
        if (this.state.error === null) return h(this.props.component, this.props.componentProps)
        const message = this.state.error?.message ?? String(this.state.error)
        return h('div', { className: 'dt-root' },
          h('style', null, CSS),
          h('div', { className: 'dt-shell' },
            h('div', { className: 'dt-error', role: 'alert' },
              h('div', { className: 'dt-error-copy' },
                h('p', { className: 'dt-error-title' }, translate(activeLang, 'loading.errorTitle')),
                h('p', { className: 'dt-error-message' }, message),
              ),
              h('button', {
                type: 'button',
                className: 'dt-btn',
                onClick: () => this.setState({ error: null }),
              }, translate(activeLang, 'action.retry')),
            ),
          ),
        )
      }
    }

    function withLocale(ctx, Component) {
      return function LocaleBound(props) {
        activeLang = resolveLang(ctx)
        const [, setTick] = useState(0)
        useEffect(() => {
          const locale = ctx.locale
          if (locale === null || locale === undefined || typeof locale.subscribe !== 'function') return undefined
          let previous = resolveLang(ctx)
          try {
            return locale.subscribe(() => {
              const next = resolveLang(ctx)
              if (next !== previous) {
                previous = next
                setTick((value) => value + 1)
              }
            })
          } catch (error) {
            try {
              console.error('[dsh-daily-tasks] locale subscription failed', error)
            } catch {
              /* logging must never throw */
            }
            return undefined
          }
        }, [])
        return h(PanelBoundary, { component: Component, componentProps: { ...props, ctx, lang: activeLang } })
      }
    }

    function SidebarGlyph(props) {
      return h(Logo, { size: props?.size ?? 16, strokeWidth: 1.5 })
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(LOCALE_NS, DICTS), `${LOCALE_NS}: dictionaries`)
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: SLOT_ID,
          order: 84,
          label: () => (resolveLang(ctx) === 'zh' ? zh['entry.label'] : en['entry.label']),
          locale: LOCALE_NS,
        }, SidebarGlyph))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: SLOT_ID,
          locale: LOCALE_NS,
        }, withLocale(ctx, Panel)))
      },
    }
  },
})
