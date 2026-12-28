import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  buildCalendarMonth,
  buildYearOverview,
  formatCompactCurrency,
  formatShortDate,
  localDateString
} from '../utils/emi.js'
import { EmiStatusCard } from './StatusUI.jsx'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const DOT_COLORS = {
  paid: 'var(--st-paid)',
  upcoming: 'var(--st-upcoming)',
  duetoday: 'var(--st-duetoday)',
  pending: 'var(--st-pending)',
  overdue: 'var(--st-overdue)',
  partial: 'var(--st-partial)',
  advance: 'var(--st-advance)'
}

const LEGEND_ITEMS = [
  { key: 'paid', label: 'Paid' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'duetoday', label: 'Due Today' },
  { key: 'pending', label: 'Pending' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'partial', label: 'Partial' },
  { key: 'advance', label: 'Advance' }
]

export default function SmartCalendar({ installments = [], onPay, recentlyPaidId = null }) {
  const today = localDateString()
  const [mode, setMode] = useState('monthly') // monthly | yearly
  const [direction, setDirection] = useState(1)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selectedDate, setSelectedDate] = useState(today)

  const cells = useMemo(
    () => buildCalendarMonth(cursor.year, cursor.month, installments, today),
    [cursor, installments, today]
  )

  const yearMonths = useMemo(
    () => buildYearOverview(cursor.year, installments, today),
    [cursor.year, installments, today]
  )

  const selectedCell = cells.find(c => !c.empty && c.date === selectedDate)
  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  })

  const monthSummary = useMemo(() => {
    const all = cells.filter(c => !c.empty).flatMap(c => c.items)
    return {
      total: all.length,
      paid: all.filter(i => i.detailedStatus === 'Paid' || i.detailedStatus === 'Advance').length,
      dueToday: all.filter(i => i.detailedStatus === 'DueToday').length,
      overdue: all.filter(i => i.detailedStatus === 'Overdue').length
    }
  }, [cells])

  function shiftMonth(delta) {
    setDirection(delta)
    setCursor(prev => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  function shiftYear(delta) {
    setDirection(delta)
    setCursor(prev => ({ ...prev, year: prev.year + delta }))
  }

  function openMonthFromYear(monthIndex) {
    setCursor(prev => ({ ...prev, month: monthIndex }))
    setSelectedDate(`${cursor.year}-${String(monthIndex + 1).padStart(2, '0')}-01`)
    setMode('monthly')
  }

  return (
    <div className="ios-card p-3.5 sm:p-6 space-y-4">
      {/* Header + Monthly/Yearly Switch */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[16px] sm:text-[17px] font-bold tracking-tight flex items-center gap-2" style={{ color: 'var(--text)' }}>
            <CalendarDays size={18} style={{ color: 'var(--primary)' }} className="shrink-0" />
            <span className="truncate">{mode === 'monthly' ? 'Monthly EMI Calendar' : `Yearly EMI Overview · ${cursor.year}`}</span>
          </h3>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {mode === 'monthly'
              ? `${monthSummary.total} EMIs · ${monthSummary.paid} paid${monthSummary.dueToday ? ` · ${monthSummary.dueToday} due today` : ''}${monthSummary.overdue ? ` · ${monthSummary.overdue} overdue` : ''}`
              : 'Tap any month to jump into its daily calendar view'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
          {/* Monthly / Yearly Toggle */}
          <div
            className="inline-grid grid-cols-2 p-1 rounded-full shrink-0"
            style={{ background: 'var(--card-subtle)', border: '1px solid var(--border)' }}
          >
            {[
              { id: 'monthly', label: 'Month' },
              { id: 'yearly', label: 'Year' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className="relative px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer border-0 bg-transparent transition-colors"
                style={{ color: mode === tab.id ? 'var(--primary-ink)' : 'var(--text-muted)' }}
              >
                {mode === tab.id && (
                  <motion.span
                    layoutId="cal-mode-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'var(--primary)' }}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Prev / Next Navigation */}
          <div className="flex items-center gap-1.5 shrink-0">
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => (mode === 'monthly' ? shiftMonth(-1) : shiftYear(-1))}
              className="ios-icon-btn w-9 h-9"
              aria-label={mode === 'monthly' ? 'Previous month' : 'Previous year'}
            >
              <ChevronLeft size={17} />
            </motion.button>
            <span className="text-[13px] font-semibold min-w-[112px] text-center tabular-nums" style={{ color: 'var(--text)' }}>
              {mode === 'monthly' ? monthLabel : cursor.year}
            </span>
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => (mode === 'monthly' ? shiftMonth(1) : shiftYear(1))}
              className="ios-icon-btn w-9 h-9"
              aria-label={mode === 'monthly' ? 'Next month' : 'Next year'}
            >
              <ChevronRight size={17} />
            </motion.button>
          </div>
        </div>
      </div>

      {/* 7-Status Color Legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
        {LEGEND_ITEMS.map(item => (
          <span key={item.key} className="inline-flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-full" style={{ background: DOT_COLORS[item.key] }} />
            {item.label}
          </span>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {mode === 'monthly' ? (
          <motion.div
            key={`month-${cursor.year}-${cursor.month}`}
            initial={{ opacity: 0, x: direction * 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * 20 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 mb-1.5">
              {WEEKDAYS.map(day => (
                <div key={day} className="text-center text-[10.5px] sm:text-[11px] font-semibold py-1" style={{ color: 'var(--text-muted)' }}>
                  <span className="sm:hidden">{day.slice(0, 2)}</span>
                  <span className="hidden sm:inline">{day}</span>
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {cells.map(cell => {
                if (cell.empty) return <div key={cell.key} className="aspect-square" />
                const isSelected = cell.date === selectedDate
                const dotColor = cell.dotType ? DOT_COLORS[cell.dotType] : null
                return (
                  <motion.button
                    key={cell.key}
                    type="button"
                    whileTap={{ scale: 0.91 }}
                    onClick={() => setSelectedDate(cell.date)}
                    className="relative aspect-square rounded-xl sm:rounded-2xl flex flex-col items-center justify-center gap-0.5 sm:gap-1 cursor-pointer border transition-all min-w-0 p-0"
                    style={{
                      background: isSelected
                        ? 'var(--primary)'
                        : cell.isToday
                          ? 'var(--st-duetoday-soft)'
                          : 'var(--card-subtle)',
                      borderColor: isSelected
                        ? 'var(--primary)'
                        : cell.isToday
                          ? 'var(--st-duetoday-border)'
                          : (dotColor && cell.dotType === 'overdue' ? 'var(--st-overdue-border)' : 'transparent'),
                      color: isSelected ? 'var(--primary-ink)' : 'var(--text)'
                    }}
                    aria-label={`${cell.date}, ${cell.items.length} EMIs`}
                  >
                    <span className="text-[12px] sm:text-[13px] font-semibold tabular-nums leading-none">
                      {cell.day}
                    </span>
                    {cell.dotType && (
                      <span className="flex items-center gap-0.5">
                        <i
                          className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full"
                          style={{ background: isSelected ? '#FFFFFF' : dotColor }}
                        />
                        {cell.items.length > 1 && (
                          <i
                            className="w-1.5 h-1.5 rounded-full opacity-75"
                            style={{ background: isSelected ? '#FFFFFF' : dotColor }}
                          />
                        )}
                      </span>
                    )}
                  </motion.button>
                )
              })}
            </div>

            {/* Selected Day Drawer */}
            <div className="mt-5 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13.5px] font-bold" style={{ color: 'var(--text)' }}>
                  {selectedCell ? formatShortDate(selectedCell.date) : 'Select a date'}
                  {selectedCell?.isToday && (
                    <span className="ml-2 st-pill st-pill-duetoday">Today</span>
                  )}
                </span>
                <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {selectedCell?.items?.length || 0} {selectedCell?.items?.length === 1 ? 'EMI' : 'EMIs'}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedDate}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-2.5"
                >
                  {selectedCell?.items?.length ? (
                    selectedCell.items.map(item => (
                      <EmiStatusCard
                        key={item.id}
                        item={item}
                        justPaid={recentlyPaidId === item.id}
                        onPay={onPay}
                        compact
                      />
                    ))
                  ) : (
                    <p className="text-[13px] py-3 text-center rounded-2xl" style={{ background: 'var(--card-subtle)', color: 'var(--text-muted)' }}>
                      No EMIs scheduled for this day.
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        ) : (
          /* Yearly 12-Month Overview Grid */
          <motion.div
            key={`year-${cursor.year}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
          >
            {yearMonths.map(m => {
              const isCurrentMonth = cursor.year === Number(today.slice(0, 4)) && m.monthIndex === Number(today.slice(5, 7)) - 1
              return (
                <motion.button
                  key={m.key}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => openMonthFromYear(m.monthIndex)}
                  className="p-3.5 rounded-[20px] border text-left cursor-pointer transition-colors"
                  style={{
                    background: 'var(--card-subtle)',
                    borderColor: isCurrentMonth ? 'var(--primary)' : (m.counts.overdue > 0 ? 'var(--st-overdue-border)' : 'var(--border)')
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <strong className="text-[14px] font-bold" style={{ color: 'var(--text)' }}>{m.monthLabel}</strong>
                    <span className="text-[11px] font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {m.total ? `${m.progress}%` : '—'}
                    </span>
                  </div>

                  {/* Mini Progress Bar */}
                  <div className="w-full h-1.5 rounded-full overflow-hidden mb-2.5" style={{ background: 'var(--border)' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${m.progress}%` }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{ background: m.counts.overdue > 0 ? 'var(--st-overdue)' : 'var(--st-paid)' }}
                    />
                  </div>

                  <div className="text-[11.5px] font-semibold tabular-nums mb-2" style={{ color: 'var(--text)' }}>
                    {m.total ? formatCompactCurrency(m.scheduled) : 'No EMIs'}
                  </div>

                  {/* Status dot counts */}
                  <div className="flex flex-wrap gap-1.5 text-[10.5px] tabular-nums font-semibold">
                    {m.counts.paid > 0 && <span style={{ color: 'var(--st-paid)' }}>● {m.counts.paid}</span>}
                    {m.counts.advance > 0 && <span style={{ color: 'var(--st-advance)' }}>● {m.counts.advance}</span>}
                    {m.counts.partial > 0 && <span style={{ color: 'var(--st-partial)' }}>● {m.counts.partial}</span>}
                    {m.counts.duetoday > 0 && <span style={{ color: 'var(--st-duetoday)' }}>● {m.counts.duetoday}</span>}
                    {m.counts.pending > 0 && <span style={{ color: 'var(--st-pending)' }}>● {m.counts.pending}</span>}
                    {m.counts.overdue > 0 && <span style={{ color: 'var(--st-overdue)' }}>● {m.counts.overdue}</span>}
                    {m.counts.upcoming > 0 && <span style={{ color: 'var(--st-upcoming)' }}>● {m.counts.upcoming}</span>}
                  </div>
                </motion.button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
