import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Download,
  History,
  ListChecks,
  RotateCcw,
  Search,
  Wallet,
  X
} from 'lucide-react'
import {
  daysUntil,
  formatCurrency,
  formatDate,
  formatShortDate,
  getDetailedInstallmentStatus,
  getStatusLabel,
  groupInstallmentsByDate,
  localDateString,
  summarize
} from '../utils/emi.js'
import { exportExcelReport } from '../utils/excel.js'
import { AnimatedNumber, EmptyState } from '../components/UI.jsx'
import { AnimatedCheckmark, DetailedStatusBadge, EmiStatusCard, STATUS_META } from '../components/StatusUI.jsx'
import SmartCalendar from '../components/SmartCalendar.jsx'

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'Overdue', label: 'Overdue', color: 'var(--st-overdue)' },
  { id: 'DueToday', label: 'Due Today', color: 'var(--st-duetoday)' },
  { id: 'Pending', label: 'Pending', color: 'var(--st-pending)' },
  { id: 'Upcoming', label: 'Upcoming', color: 'var(--st-upcoming)' },
  { id: 'Partial', label: 'Partial', color: 'var(--st-partial)' },
  { id: 'Advance', label: 'Advance', color: 'var(--st-advance)' },
  { id: 'Paid', label: 'Paid', color: 'var(--st-paid)' }
]

export default function Payments({
  loans,
  payments,
  reminderDays = 5,
  recentlyPaidId = null,
  onPay,
  onCorrect,
  onAddLoan
}) {
  const today = localDateString()
  const [view, setView] = useState('timeline') // timeline | calendar | list | history
  const [statusFilter, setStatusFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [showCustomDates, setShowCustomDates] = useState(false)

  const summary = useMemo(
    () => summarize(loans, payments, today, reminderDays),
    [loans, payments, today, reminderDays]
  )

  const statusCounts = useMemo(() => {
    const counts = { all: 0, Paid: 0, Advance: 0, Partial: 0, DueToday: 0, Pending: 0, Overdue: 0, Upcoming: 0 }
    for (const item of summary.installments) {
      counts.all++
      const ds = item.detailedStatus || 'Upcoming'
      if (counts[ds] !== undefined) counts[ds]++
    }
    return counts
  }, [summary.installments])

  const hasActiveFilters = Boolean(statusFilter !== 'all' || query.trim() || month || year || fromDate || toDate)

  function clearFilters() {
    setStatusFilter('all')
    setQuery('')
    setMonth('')
    setYear('')
    setFromDate('')
    setToDate('')
  }

  const dueSoonReminders = useMemo(
    () => summary.dueSoon.slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [summary.dueSoon]
  )

  const filteredInstallments = useMemo(() => {
    const q = query.trim().toLowerCase()
    return summary.installments
      .filter(item => {
        if (statusFilter !== 'all') {
          if (statusFilter === 'Paid') {
            if (item.detailedStatus !== 'Paid' && item.detailedStatus !== 'Advance') return false
          } else if (item.detailedStatus !== statusFilter) {
            return false
          }
        }
        if (month && item.dueDate.slice(5, 7) !== month) return false
        if (year && item.dueDate.slice(0, 4) !== year) return false
        if (fromDate && item.dueDate < fromDate) return false
        if (toDate && item.dueDate > toDate) return false
        if (q && !`${item.loan.name} ${item.loan.lender || ''} ${item.number}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  }, [summary.installments, statusFilter, month, year, fromDate, toDate, query])

  const timelineGroups = useMemo(
    () => groupInstallmentsByDate(filteredInstallments, today),
    [filteredInstallments, today]
  )

  const historyRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return payments
      .map(payment => {
        const loan = loans.find(l => l.id === payment.loanId)
        const inst = loan?.installments.find(i => i.id === payment.installmentId)
        const detailedStatus = payment.paymentType === 'Partial'
          ? 'Partial'
          : inst
            ? getDetailedInstallmentStatus(inst, today, payment, Number(payment.amount) || 0, reminderDays)
            : (payment.paymentType === 'Advance' ? 'Advance' : 'Paid')
        return {
          ...payment,
          loanName: loan?.name || payment.loanName,
          number: inst?.number ?? payment.installmentNumber,
          detailedStatus
        }
      })
      .filter(p => {
        if (statusFilter !== 'all') {
          if (statusFilter === 'Paid' && p.detailedStatus !== 'Paid' && p.detailedStatus !== 'Advance') return false
          if (statusFilter === 'Advance' && p.detailedStatus !== 'Advance') return false
          if (statusFilter === 'Partial' && p.detailedStatus !== 'Partial') return false
        }
        if (q && !`${p.loanName} ${p.method} ${p.reference || ''} ${p.notes || ''} ${p.number}`.toLowerCase().includes(q)) return false
        if (month && p.paymentDate.slice(5, 7) !== month) return false
        if (year && p.paymentDate.slice(0, 4) !== year) return false
        if (fromDate && p.paymentDate < fromDate) return false
        if (toDate && p.paymentDate > toDate) return false
        return true
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
  }, [payments, loans, query, month, year, fromDate, toDate, statusFilter, today, reminderDays])

  const availableYears = useMemo(() => {
    const set = new Set()
    payments.forEach(p => set.add(p.paymentDate.slice(0, 4)))
    summary.installments.forEach(i => set.add(i.dueDate.slice(0, 4)))
    return [...set].filter(Boolean).sort().reverse()
  }, [payments, summary.installments])

  function exportExcel() {
    exportExcelReport(`emi-master-payments-${today}.xls`, {
      title: 'EMI Master Payment Report',
      sections: [{
        title: `Payment History (${historyRows.length} records)`,
        headers: ['Loan name', 'Installment', 'Amount', 'Payment date', 'Due date', 'Method', 'Status', 'Reference', 'Notes'],
        widths: [170, 80, 100, 100, 100, 110, 95, 120, 180],
        numberColumns: [2],
        rows: historyRows.map(item => [
          item.loanName,
          item.number,
          item.amount,
          formatDate(item.paymentDate),
          formatDate(item.dueDate),
          item.method,
          getStatusLabel(item.detailedStatus),
          item.reference || '',
          item.notes || ''
        ])
      }]
    })
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
        <div className="min-w-0">
          <p className="text-[12.5px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Paid <AnimatedNumber value={summary.totalPaid} formatter={formatCurrency} /> · Remaining{' '}
            <AnimatedNumber value={summary.remaining} formatter={formatCurrency} />
          </p>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
            Payments
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            className="ios-btn ios-btn-secondary ios-btn-sm"
            onClick={() => setShowCustomDates(v => !v)}
          >
            <CalendarRange size={15} /> {showCustomDates ? 'Hide Dates' : 'Date Filter'}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            className="ios-btn ios-btn-secondary ios-btn-sm"
            onClick={exportExcel}
            disabled={!historyRows.length}
          >
            <Download size={15} /> Excel
          </motion.button>
        </div>
      </header>

      {/* Interactive 7-Status Summary Strip */}
      {loans.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'Paid', count: statusCounts.Paid + statusCounts.Advance, label: 'Paid', meta: STATUS_META.Paid },
            { id: 'DueToday', count: statusCounts.DueToday, label: 'Due Today', meta: STATUS_META.DueToday },
            { id: 'Pending', count: statusCounts.Pending, label: 'Pending', meta: STATUS_META.Pending },
            { id: 'Overdue', count: statusCounts.Overdue, label: 'Overdue', meta: STATUS_META.Overdue },
            { id: 'Partial', count: statusCounts.Partial, label: 'Partial', meta: STATUS_META.Partial },
            { id: 'Advance', count: statusCounts.Advance, label: 'Advance', meta: STATUS_META.Advance },
            { id: 'Upcoming', count: statusCounts.Upcoming, label: 'Upcoming', meta: STATUS_META.Upcoming }
          ].map(item => {
            const active = statusFilter === item.id
            const Icon = item.meta.icon
            return (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => {
                  setStatusFilter(active ? 'all' : item.id)
                  if (view === 'calendar') setView('timeline')
                }}
                className={`shrink-0 flex items-center gap-2.5 px-3.5 py-2.5 rounded-[18px] border cursor-pointer transition-all ${!active && item.count > 0 && (item.id === 'Overdue' || item.id === 'DueToday' || item.id === 'Pending') ? `status-card-${item.meta.key}` : ''}`}
                style={{
                  background: active ? item.meta.soft : 'var(--card)',
                  borderColor: active ? item.meta.color : 'var(--border)',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <span
                  className="w-8 h-8 rounded-[11px] flex items-center justify-center shrink-0"
                  style={{ background: item.meta.soft, color: item.meta.color }}
                >
                  <Icon size={16} />
                </span>
                <div className="text-left">
                  <strong className="block text-[15px] font-bold leading-none tabular-nums" style={{ color: 'var(--text)' }}>
                    {item.count}
                  </strong>
                  <span className="block text-[10.5px] font-semibold mt-0.5 whitespace-nowrap" style={{ color: item.meta.color }}>
                    {item.label}
                  </span>
                </div>
              </motion.button>
            )
          })}
        </div>
      )}

      {/* Urgent Reminder Banner (Due Today / Overdue / Upcoming 5 days) */}
      {(summary.overdueCount > 0 || summary.dueTodayCount > 0 || dueSoonReminders.length > 0) && (
        <div
          className={`ios-card p-3.5 sm:p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            summary.overdueCount > 0
              ? 'status-card-overdue'
              : summary.dueTodayCount > 0
                ? 'status-card-duetoday'
                : 'status-card-pending'
          }`}
          style={{
            background: summary.overdueCount > 0
              ? 'var(--st-overdue-soft)'
              : summary.dueTodayCount > 0
                ? 'var(--st-duetoday-soft)'
                : 'var(--st-pending-soft)'
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                background: 'var(--card)',
                color: summary.overdueCount > 0
                  ? 'var(--st-overdue)'
                  : summary.dueTodayCount > 0
                    ? 'var(--st-duetoday)'
                    : 'var(--st-pending)'
              }}
            >
              <CalendarClock size={19} />
            </span>
            <div className="min-w-0">
              <strong className="block text-[14px]" style={{ color: 'var(--text)' }}>
                {summary.overdueCount > 0
                  ? `${summary.overdueCount} overdue EMI${summary.overdueCount > 1 ? 's' : ''} need immediate action`
                  : summary.dueTodayCount > 0
                    ? `${summary.dueTodayCount} EMI${summary.dueTodayCount > 1 ? 's' : ''} due today`
                    : `${dueSoonReminders.length} EMI${dueSoonReminders.length > 1 ? 's' : ''} due within ${reminderDays} days`}
              </strong>
              {(() => {
                const target = summary.overdue[0] || summary.dueToday[0] || dueSoonReminders[0]
                if (!target) return null
                const d = daysUntil(target.dueDate, today)
                return (
                  <span className="text-[12.5px] truncate block" style={{ color: 'var(--text-secondary)' }}>
                    {target.loan.name} · {formatCurrency(target.remainingAmount)} ·{' '}
                    {d < 0 ? `${Math.abs(d)}d overdue` : d === 0 ? 'Due today' : `in ${d}d`}
                  </span>
                )
              })()}
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            className="ios-btn ios-btn-sm shrink-0 w-full sm:w-auto"
            style={{
              background: summary.overdueCount > 0
                ? 'var(--st-overdue)'
                : summary.dueTodayCount > 0
                  ? 'var(--st-duetoday)'
                  : 'var(--primary)',
              color: '#FFFFFF'
            }}
            onClick={() => {
              const target = summary.overdue[0] || summary.dueToday[0] || dueSoonReminders[0]
              if (target) onPay(target.loan, target, target.paidAmount, 'full')
            }}
          >
            Pay Now
          </motion.button>
        </div>
      )}

      {/* 4-Tab View Switcher */}
      <div
        className="grid grid-cols-4 gap-1 p-1 sm:p-1.5 rounded-full w-full max-w-lg"
        style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
      >
        {[
          { id: 'timeline', label: 'Timeline', icon: CalendarClock },
          { id: 'calendar', label: 'Calendar', icon: CalendarDays },
          { id: 'list', label: 'List', icon: ListChecks },
          { id: 'history', label: 'History', icon: History }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            className="relative flex items-center justify-center gap-1 sm:gap-1.5 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-[13px] font-semibold cursor-pointer border-0 bg-transparent transition-colors whitespace-nowrap px-1"
            style={{ color: view === id ? 'var(--primary-ink)' : 'var(--text-muted)' }}
          >
            {view === id && (
              <motion.span
                layoutId="payments-view-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                className="absolute inset-0 rounded-full"
                style={{ background: 'var(--primary)' }}
              />
            )}
            <Icon size={14} className="relative z-10 shrink-0 hidden xs:inline sm:inline" />
            <span className="relative z-10">{label}</span>
          </button>
        ))}
      </div>

      {/* Filters Toolbar (shown on Timeline, List, History — and Custom Date toggle) */}
      {(view !== 'calendar' || showCustomDates) && (
        <div className="ios-card p-3 sm:p-4 space-y-3">
          {view !== 'calendar' && (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  className="ios-input pl-10"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={view === 'history' ? 'Search loan, method, UTR...' : 'Search loan, lender, EMI #...'}
                  aria-label="Search payments"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 w-full sm:w-[270px] shrink-0">
                <select className="ios-input min-w-0" value={month} onChange={e => setMonth(e.target.value)} aria-label="Filter by month">
                  <option value="">All Months</option>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i} value={String(i + 1).padStart(2, '0')}>
                      {new Date(2025, i, 1).toLocaleString('en-IN', { month: 'short' })}
                    </option>
                  ))}
                </select>
                <select className="ios-input min-w-0" value={year} onChange={e => setYear(e.target.value)} aria-label="Filter by year">
                  <option value="">All Years</option>
                  {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
          )}

          {/* Custom Date Range Pickers */}
          <AnimatePresence initial={false}>
            {showCustomDates && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                  <label className="flex items-center gap-2 text-[12px] font-semibold min-w-0" style={{ color: 'var(--text-muted)' }}>
                    <span className="shrink-0 w-10">From</span>
                    <input
                      type="date"
                      className="ios-input min-h-[40px] py-1.5 text-[13px]"
                      value={fromDate}
                      onChange={e => setFromDate(e.target.value)}
                      aria-label="Filter from date"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-[12px] font-semibold min-w-0" style={{ color: 'var(--text-muted)' }}>
                    <span className="shrink-0 w-10">To</span>
                    <input
                      type="date"
                      className="ios-input min-h-[40px] py-1.5 text-[13px]"
                      value={toDate}
                      onChange={e => setToDate(e.target.value)}
                      aria-label="Filter to date"
                    />
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Status Filter Pills */}
          {view !== 'calendar' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {FILTER_TABS.filter(t => view !== 'history' || ['all', 'Paid', 'Partial', 'Advance'].includes(t.id)).map(tab => {
                const active = statusFilter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className="ios-btn ios-btn-sm shrink-0"
                    style={{
                      minHeight: 32,
                      padding: '5px 12px',
                      fontSize: 12,
                      background: active ? (tab.color || 'var(--primary)') : 'var(--card-subtle)',
                      color: active ? '#FFFFFF' : 'var(--text-secondary)'
                    }}
                  >
                    {tab.label}
                  </button>
                )
              })}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="ios-btn ios-btn-ghost ios-btn-sm shrink-0"
                  style={{ minHeight: 32, padding: '5px 10px', fontSize: 12, color: 'var(--danger)' }}
                >
                  <X size={13} /> Clear
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Content View */}
      <AnimatePresence mode="wait">
        {view === 'calendar' ? (
          <motion.div
            key="view-calendar"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <SmartCalendar
              installments={summary.installments}
              recentlyPaidId={recentlyPaidId}
              onPay={(loan, inst, paidSum, mode) => onPay(loan, inst, paidSum ?? inst.paidAmount ?? 0, mode || 'full')}
            />
          </motion.div>
        ) : view === 'timeline' ? (
          <motion.div
            key="view-timeline"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {loans.length === 0 ? (
              <div className="ios-card">
                <EmptyState
                  icon={Wallet}
                  title="No EMIs scheduled yet"
                  description="Add a loan to explore your animated daily payment timeline, calendar, and status alerts."
                  actionLabel="Add New Loan"
                  onAction={onAddLoan}
                />
              </div>
            ) : timelineGroups.length === 0 ? (
              <div className="ios-card">
                <EmptyState
                  icon={CheckCircle2}
                  title="No matching EMIs"
                  description="Try adjusting your status or date range filters."
                  actionLabel={hasActiveFilters ? 'Clear Filters' : undefined}
                  onAction={hasActiveFilters ? clearFilters : undefined}
                  compact
                />
              </div>
            ) : (
              <div className="space-y-5">
                {timelineGroups.slice(0, 45).map(group => (
                  <section key={group.date} className="relative pl-5 sm:pl-6">
                    {/* Vertical timeline line */}
                    <span
                      className="absolute left-[7px] top-6 bottom-[-20px] w-[2px]"
                      style={{ background: 'var(--border)' }}
                      aria-hidden="true"
                    />
                    {/* Timeline node dot */}
                    <span
                      className="absolute left-0 top-1.5 w-4 h-4 rounded-full border-2"
                      style={{
                        background: group.isToday ? 'var(--st-duetoday)' : 'var(--card)',
                        borderColor: group.isToday
                          ? 'var(--st-duetoday)'
                          : group.items.some(i => i.detailedStatus === 'Overdue')
                            ? 'var(--st-overdue)'
                            : group.items.every(i => i.detailedStatus === 'Paid' || i.detailedStatus === 'Advance')
                              ? 'var(--st-paid)'
                              : 'var(--primary)'
                      }}
                      aria-hidden="true"
                    />

                    {/* Date Group Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-[14.5px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
                          {formatShortDate(group.date)}
                        </h3>
                        <span
                          className={`st-pill ${group.isToday ? 'st-pill-duetoday' : 'st-pill-upcoming'}`}
                          style={{ padding: '2px 9px', fontSize: 10.5 }}
                        >
                          {group.relativeLabel}
                        </span>
                      </div>
                      <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {formatCurrency(group.totalAmount)}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {group.items.map(item => (
                        <EmiStatusCard
                          key={item.id}
                          item={item}
                          justPaid={recentlyPaidId === item.id}
                          onPay={onPay}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                {timelineGroups.length > 45 && (
                  <p className="text-center text-[12px] py-2" style={{ color: 'var(--text-muted)' }}>
                    Showing first 45 dates of {timelineGroups.length}. Use filters to narrow down.
                  </p>
                )}
              </div>
            )}
          </motion.div>
        ) : view === 'list' ? (
          <motion.div
            key="view-list"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {loans.length === 0 ? (
              <div className="ios-card">
                <EmptyState
                  icon={Wallet}
                  title="No EMIs to manage yet"
                  description="Add a loan first to track upcoming, due today, pending, overdue, partial, and advance EMI payments."
                  actionLabel="Add New Loan"
                  onAction={onAddLoan}
                />
              </div>
            ) : filteredInstallments.length === 0 ? (
              <div className="ios-card">
                <EmptyState
                  icon={CheckCircle2}
                  title="No matching installments"
                  description="Try adjusting your status or date filters."
                  actionLabel={hasActiveFilters ? 'Clear Filters' : undefined}
                  onAction={hasActiveFilters ? clearFilters : undefined}
                  compact
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredInstallments.slice(0, 80).map(item => (
                  <EmiStatusCard
                    key={item.id}
                    item={item}
                    justPaid={recentlyPaidId === item.id}
                    onPay={onPay}
                  />
                ))}
                {filteredInstallments.length > 80 && (
                  <p className="text-center text-[12px] py-2" style={{ color: 'var(--text-muted)' }}>
                    Showing first 80 of {filteredInstallments.length} installments. Use search or date filters to narrow down.
                  </p>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          /* Paid Payment History */
          <motion.div
            key="view-history"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="ios-card overflow-hidden"
          >
            {historyRows.length === 0 ? (
              <EmptyState
                icon={History}
                title={payments.length ? 'No matching transactions' : 'No payments recorded yet'}
                description={payments.length ? 'Try adjusting your search or date filters.' : 'When you mark an EMI as paid, partial, or advance, your transaction history will appear here.'}
                compact
              />
            ) : (
              <div>
                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {historyRows.map(payment => {
                    const meta = STATUS_META[payment.detailedStatus] || STATUS_META.Paid
                    const isFresh = recentlyPaidId === payment.installmentId
                    return (
                      <div
                        key={payment.id}
                        className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isFresh ? 'status-card-paid-fresh' : ''}`}
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                            style={{ background: meta.soft, color: meta.color }}
                          >
                            {payment.detailedStatus === 'Partial'
                              ? <span className="text-[12px] font-bold">₹</span>
                              : <AnimatedCheckmark size={20} color={meta.color} />}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <strong className="text-[14.5px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                                {payment.loanName}
                              </strong>
                              <DetailedStatusBadge status={payment.detailedStatus} />
                            </div>
                            <p className="text-[12px] mt-0.5 tabular-nums truncate" style={{ color: 'var(--text-muted)' }}>
                              EMI #{payment.number} · {payment.method} · Paid {formatShortDate(payment.paymentDate)}
                              {payment.reference ? ` · Ref: ${payment.reference}` : ''}
                            </p>
                            {payment.notes && (
                              <p className="text-[12px] mt-0.5 italic truncate" style={{ color: 'var(--text-muted)' }}>
                                “{payment.notes}”
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <strong className="text-[15.5px] font-bold tabular-nums" style={{ color: meta.color }}>
                            {formatCurrency(payment.amount)}
                          </strong>
                          <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            onClick={() => onCorrect(payment)}
                            className="ios-btn ios-btn-ghost ios-btn-sm"
                            style={{ color: 'var(--danger)' }}
                            title="Undo / correct payment"
                          >
                            <RotateCcw size={14} /> Undo
                          </motion.button>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div
                  className="px-4 py-3 text-[12.5px] font-medium flex items-center justify-between border-t tabular-nums"
                  style={{ background: 'var(--card-subtle)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  <span>{historyRows.length} payment{historyRows.length === 1 ? '' : 's'}</span>
                  <strong style={{ color: 'var(--text)' }}>
                    Total: {formatCurrency(historyRows.reduce((s, p) => s + (Number(p.amount) || 0), 0))}
                  </strong>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
