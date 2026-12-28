import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  Download,
  History,
  ListChecks,
  RotateCcw,
  Search,
  Wallet
} from 'lucide-react'
import {
  daysUntil,
  formatCurrency,
  formatDate,
  formatShortDate,
  getInstallmentStatus,
  getStatusLabel,
  summarize
} from '../utils/emi.js'
import { exportExcelReport } from '../utils/excel.js'
import { EmptyState, StatusBadge } from '../components/UI.jsx'
import SmartCalendar from '../components/SmartCalendar.jsx'

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'pending', label: 'Pending' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'partial', label: 'Partial' },
  { id: 'advance', label: 'Advance' },
  { id: 'paid', label: 'Paid' }
]

export default function Payments({ loans, payments, reminderDays = 5, onPay, onCorrect, onAddLoan }) {
  const [view, setView] = useState('installments') // installments | calendar | history
  const [statusFilter, setStatusFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')

  const summary = useMemo(() => summarize(loans, payments, undefined, reminderDays), [loans, payments, reminderDays])

  const dueSoonReminders = useMemo(
    () => summary.dueSoon.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [summary.dueSoon]
  )

  const filteredInstallments = useMemo(() => {
    const q = query.trim().toLowerCase()
    return summary.installments
      .filter(item => {
        if (statusFilter === 'paid') {
          if (item.status !== 'Success' && item.status !== 'Advance') return false
        } else if (statusFilter === 'upcoming') {
          if (item.status !== 'Upcoming') return false
        } else if (statusFilter === 'pending') {
          if (item.status !== 'Pending') return false
        } else if (statusFilter === 'overdue') {
          if (item.status !== 'Overdue') return false
        } else if (statusFilter === 'partial') {
          if (item.status !== 'Partial') return false
        } else if (statusFilter === 'advance') {
          if (item.status !== 'Advance') return false
        }
        if (month && item.dueDate.slice(5, 7) !== month) return false
        if (year && item.dueDate.slice(0, 4) !== year) return false
        if (q && !`${item.loan.name} ${item.loan.lender || ''} ${item.number}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  }, [summary.installments, statusFilter, month, year, query])

  const historyRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return payments
      .map(payment => {
        const loan = loans.find(l => l.id === payment.loanId)
        const inst = loan?.installments.find(i => i.id === payment.installmentId)
        const status = payment.paymentType === 'Partial'
          ? 'Partial'
          : (inst ? getInstallmentStatus(inst, undefined, payment) : (payment.paymentType === 'Advance' ? 'Advance' : 'Success'))
        return {
          ...payment,
          loanName: loan?.name || payment.loanName,
          number: inst?.number ?? payment.installmentNumber,
          status
        }
      })
      .filter(p => {
        if (q && !`${p.loanName} ${p.method} ${p.reference || ''} ${p.notes || ''} ${p.number}`.toLowerCase().includes(q)) return false
        if (month && p.paymentDate.slice(5, 7) !== month) return false
        if (year && p.paymentDate.slice(0, 4) !== year) return false
        return true
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
  }, [payments, loans, query, month, year])

  const availableYears = useMemo(() => {
    const set = new Set()
    payments.forEach(p => set.add(p.paymentDate.slice(0, 4)))
    summary.installments.forEach(i => set.add(i.dueDate.slice(0, 4)))
    return [...set].filter(Boolean).sort().reverse()
  }, [payments, summary.installments])

  function exportExcel() {
    exportExcelReport(`emi-master-payments-${new Date().toISOString().slice(0, 10)}.xls`, {
      title: 'EMI Master Payment Report',
      sections: [{
        title: `Payment History (${historyRows.length} records)`,
        headers: ['Loan name', 'Installment', 'Amount', 'Payment date', 'Due date', 'Method', 'Type', 'Reference', 'Notes'],
        widths: [170, 80, 100, 100, 100, 110, 90, 120, 180],
        numberColumns: [2],
        rows: historyRows.map(item => [
          item.loanName,
          item.number,
          item.amount,
          formatDate(item.paymentDate),
          formatDate(item.dueDate),
          item.method,
          getStatusLabel(item.status),
          item.reference || '',
          item.notes || ''
        ])
      }]
    })
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div>
          <p className="text-[12.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {summary.paidCount} paid · {summary.pendingCount} pending · {summary.overdueCount} overdue
            {summary.partialCount > 0 ? ` · ${summary.partialCount} partial` : ''}
          </p>
          <h1 className="text-[28px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
            Payments
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            className="ios-btn ios-btn-secondary ios-btn-sm"
            onClick={exportExcel}
            disabled={!historyRows.length}
          >
            <Download size={15} /> Export Excel
          </motion.button>
        </div>
      </header>

      {/* Upcoming 5-day Alert Strip */}
      {dueSoonReminders.length > 0 && (
        <div
          className="ios-card p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ background: 'var(--warning-soft)', borderColor: 'var(--warning-soft)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'var(--card)', color: 'var(--warning)' }}>
              <CalendarClock size={19} />
            </span>
            <div className="min-w-0">
              <strong className="block text-[14px]" style={{ color: 'var(--text)' }}>
                {dueSoonReminders.length} EMI{dueSoonReminders.length > 1 ? 's' : ''} due in the next {reminderDays} days
              </strong>
              <span className="text-[12.5px] truncate block" style={{ color: 'var(--text-secondary)' }}>
                {dueSoonReminders[0].loan.name} · {formatCurrency(dueSoonReminders[0].remainingAmount)} due{' '}
                {daysUntil(dueSoonReminders[0].dueDate) === 0 ? 'today' : `in ${daysUntil(dueSoonReminders[0].dueDate)} days`}
              </span>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            className="ios-btn ios-btn-primary ios-btn-sm shrink-0"
            onClick={() => onPay(dueSoonReminders[0].loan, dueSoonReminders[0], dueSoonReminders[0].paidAmount, 'full')}
          >
            Pay Next Due
          </motion.button>
        </div>
      )}

      {/* Main Segmented View Switcher */}
      <div
        className="grid grid-cols-3 gap-1 p-1.5 rounded-full max-w-md"
        style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
      >
        {[
          { id: 'installments', label: 'EMIs', icon: ListChecks },
          { id: 'calendar', label: 'Calendar', icon: CalendarDays },
          { id: 'history', label: 'History', icon: History }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            className="relative flex items-center justify-center gap-1.5 py-2.5 rounded-full text-[13px] font-semibold cursor-pointer border-0 bg-transparent transition-colors"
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
            <Icon size={15} className="relative z-10" />
            <span className="relative z-10">{label}</span>
          </button>
        ))}
      </div>

      {view === 'calendar' ? (
        <SmartCalendar
          installments={summary.installments}
          onPay={(loan, inst) => onPay(loan, inst, inst.paidAmount || 0, 'full')}
        />
      ) : (
        <div className="space-y-4">
          {/* Filters Toolbar */}
          <div className="ios-card p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  className="ios-input pl-10"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={view === 'history' ? 'Search loan, method, UTR reference...' : 'Search loan, lender, installment...'}
                  aria-label="Search payments"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:w-[290px]">
                <select className="ios-input" value={month} onChange={e => setMonth(e.target.value)} aria-label="Filter by month">
                  <option value="">All Months</option>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i} value={String(i + 1).padStart(2, '0')}>
                      {new Date(2025, i, 1).toLocaleString('en-IN', { month: 'short' })}
                    </option>
                  ))}
                </select>
                <select className="ios-input" value={year} onChange={e => setYear(e.target.value)} aria-label="Filter by year">
                  <option value="">All Years</option>
                  {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>

            {view === 'installments' && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {FILTER_TABS.map(tab => {
                  const active = statusFilter === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className="ios-btn ios-btn-sm shrink-0"
                      style={{
                        minHeight: 32,
                        padding: '5px 13px',
                        fontSize: 12,
                        background: active ? 'var(--primary)' : 'var(--card-subtle)',
                        color: active ? 'var(--primary-ink)' : 'var(--text-secondary)'
                      }}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {view === 'installments' ? (
            loans.length === 0 ? (
              <div className="ios-card">
                <EmptyState
                  icon={Wallet}
                  title="No EMIs to manage yet"
                  description="Add a loan first to track upcoming, pending, overdue, partial, and advance EMI payments."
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
                  compact
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredInstallments.slice(0, 80).map(item => {
                  const isSettled = item.status === 'Success' || item.status === 'Advance'
                  const isClosed = item.loan.status === 'closed'
                  const isFuture = daysUntil(item.dueDate) > 0
                  return (
                    <motion.article
                      key={item.id}
                      layout
                      className="ios-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-10 h-10 rounded-[14px] flex items-center justify-center font-bold text-[12.5px] tabular-nums shrink-0"
                          style={{ background: 'var(--card-subtle)', color: 'var(--text)' }}
                        >
                          #{item.number}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong className="text-[15px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                              {item.loan.name}
                            </strong>
                            <StatusBadge status={isClosed && !isSettled ? 'paid' : item.status} label={isClosed && !isSettled ? 'Closed' : undefined} />
                          </div>
                          <p className="text-[12.5px] mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                            {item.loan.lender || 'Loan'} · Due {formatShortDate(item.dueDate)}
                            {item.status === 'Partial' && ` · Paid ${formatCurrency(item.paidAmount)} of ${formatCurrency(item.amount)}`}
                            {isSettled && item.primaryPayment && ` · Paid ${formatShortDate(item.primaryPayment.paymentDate)}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                        <div className="sm:text-right">
                          <strong className="block text-[15.5px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                            {formatCurrency(isSettled ? item.amount : item.remainingAmount)}
                          </strong>
                          {item.status === 'Partial' && (
                            <span className="text-[11px]" style={{ color: 'var(--warning)' }}>remaining</span>
                          )}
                        </div>
                        {!isSettled && !isClosed && (
                          <div className="flex items-center gap-1.5">
                            <motion.button
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => onPay(item.loan, item, item.paidAmount, 'partial')}
                              className="ios-btn ios-btn-secondary ios-btn-sm"
                              style={{ minHeight: 34, padding: '6px 11px', fontSize: 12 }}
                            >
                              Partial
                            </motion.button>
                            <motion.button
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => onPay(item.loan, item, item.paidAmount, isFuture ? 'advance' : 'full')}
                              className="ios-btn ios-btn-primary ios-btn-sm"
                              style={{ minHeight: 34, padding: '6px 12px', fontSize: 12 }}
                            >
                              {isFuture ? 'Pay Advance' : 'Mark Paid'}
                            </motion.button>
                          </div>
                        )}
                      </div>
                    </motion.article>
                  )
                })}
                {filteredInstallments.length > 80 && (
                  <p className="text-center text-[12px] py-2" style={{ color: 'var(--text-muted)' }}>
                    Showing first 80 of {filteredInstallments.length} installments. Use search or month/year filters to narrow down.
                  </p>
                )}
              </div>
            )
          ) : (
            /* Transaction History View */
            <div className="ios-card overflow-hidden">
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
                    {historyRows.map(payment => (
                      <div key={payment.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ borderColor: 'var(--border)' }}>
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                            style={{ background: 'var(--success-soft)', color: 'var(--success)' }}
                          >
                            <Wallet size={17} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <strong className="text-[14.5px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                                {payment.loanName}
                              </strong>
                              <StatusBadge status={payment.status} />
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
                          <strong className="text-[15.5px] font-bold tabular-nums" style={{ color: 'var(--success)' }}>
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
                    ))}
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
            </div>
          )}
        </div>
      )}
    </div>
  )
}
