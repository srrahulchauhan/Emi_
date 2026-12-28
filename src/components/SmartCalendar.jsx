import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import { buildCalendarMonth, formatCurrency, formatShortDate, localDateString } from '../utils/emi.js'
import { StatusBadge } from './UI.jsx'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const DOT_COLORS = {
  paid: 'var(--success)',
  upcoming: '#F97316',
  overdue: 'var(--danger)',
  advance: '#3B82F6',
  partial: 'var(--warning)'
}

export default function SmartCalendar({ installments = [], onPay }) {
  const today = localDateString()
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selectedDate, setSelectedDate] = useState(today)

  const cells = useMemo(
    () => buildCalendarMonth(cursor.year, cursor.month, installments, today),
    [cursor, installments, today]
  )

  const selectedCell = cells.find(c => !c.empty && c.date === selectedDate)
  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  })

  const monthSummary = useMemo(() => {
    const active = cells.filter(c => !c.empty)
    const all = active.flatMap(c => c.items)
    return {
      total: all.length,
      paid: all.filter(i => i.status === 'Success' || i.status === 'Advance').length,
      overdue: all.filter(i => i.status === 'Overdue').length,
      upcoming: all.filter(i => i.status === 'Pending' || i.status === 'Upcoming' || i.status === 'Partial').length
    }
  }, [cells])

  function shiftMonth(delta) {
    setCursor(prev => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  return (
    <div className="ios-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-[17px] font-bold tracking-tight flex items-center gap-2" style={{ color: 'var(--text)' }}>
            <CalendarDays size={18} style={{ color: 'var(--primary)' }} />
            Smart EMI Calendar
          </h3>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {monthSummary.total} scheduled · {monthSummary.paid} paid · {monthSummary.upcoming} upcoming
            {monthSummary.overdue > 0 ? ` · ${monthSummary.overdue} overdue` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={() => shiftMonth(-1)} className="ios-icon-btn w-9 h-9" aria-label="Previous month">
            <ChevronLeft size={17} />
          </motion.button>
          <span className="text-[13.5px] font-semibold min-w-[116px] text-center" style={{ color: 'var(--text)' }}>
            {monthLabel}
          </span>
          <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={() => shiftMonth(1)} className="ios-icon-btn w-9 h-9" aria-label="Next month">
            <ChevronRight size={17} />
          </motion.button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] font-medium mb-4" style={{ color: 'var(--text-muted)' }}>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full" style={{ background: DOT_COLORS.paid }} /> Paid</span>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full" style={{ background: DOT_COLORS.upcoming }} /> Upcoming</span>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full" style={{ background: DOT_COLORS.overdue }} /> Overdue</span>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full" style={{ background: DOT_COLORS.advance }} /> Advance</span>
      </div>

      {/* Weekday header */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map(day => (
          <div key={day} className="text-center text-[11px] font-semibold py-1" style={{ color: 'var(--text-muted)' }}>
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map(cell => {
          if (cell.empty) return <div key={cell.key} className="aspect-square" />
          const isSelected = cell.date === selectedDate
          return (
            <motion.button
              key={cell.key}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setSelectedDate(cell.date)}
              className="relative aspect-square rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer border transition-colors"
              style={{
                background: isSelected ? 'var(--primary)' : (cell.isToday ? 'var(--primary-soft)' : 'var(--card-subtle)'),
                borderColor: isSelected ? 'var(--primary)' : (cell.isToday ? 'var(--primary)' : 'transparent'),
                color: isSelected ? 'var(--primary-ink)' : 'var(--text)'
              }}
              aria-label={`${cell.date}, ${cell.items.length} EMIs`}
            >
              <span className="text-[13px] font-semibold tabular-nums leading-none">{cell.day}</span>
              {cell.dotType && (
                <span className="flex items-center gap-0.5">
                  <i
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: isSelected ? '#FFFFFF' : DOT_COLORS[cell.dotType] }}
                  />
                  {cell.items.length > 1 && (
                    <i
                      className="w-1.5 h-1.5 rounded-full opacity-70"
                      style={{ background: isSelected ? '#FFFFFF' : DOT_COLORS[cell.dotType] }}
                    />
                  )}
                </span>
              )}
            </motion.button>
          )
        })}
      </div>

      {/* Selected Day Panel */}
      <div className="mt-5 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[13px] font-semibold" style={{ color: 'var(--text)' }}>
            {selectedCell ? formatShortDate(selectedCell.date) : 'Select a date'}
          </span>
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {selectedCell?.items?.length || 0} {selectedCell?.items?.length === 1 ? 'EMI' : 'EMIs'}
          </span>
        </div>

        {selectedCell?.items?.length ? (
          <div className="space-y-2.5">
            {selectedCell.items.map(item => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl"
                style={{ background: 'var(--card-subtle)' }}
              >
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                    {item.loan.name}
                  </div>
                  <div className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    EMI #{item.number} · {formatCurrency(item.amount)}
                    {item.status === 'Partial' ? ` (Paid ${formatCurrency(item.paidAmount)})` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={item.status} />
                  {item.status !== 'Success' && item.status !== 'Advance' && onPay && (
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      type="button"
                      onClick={() => onPay(item.loan, item)}
                      className="ios-btn ios-btn-primary ios-btn-sm"
                    >
                      Pay
                    </motion.button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[13px] py-2" style={{ color: 'var(--text-muted)' }}>
            No EMIs scheduled for this day.
          </p>
        )}
      </div>
    </div>
  )
}
