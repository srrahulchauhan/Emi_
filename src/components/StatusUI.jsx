import { memo } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  FastForward,
  PieChart
} from 'lucide-react'
import {
  formatCurrency,
  formatShortDate,
  getRelativeDateLabel
} from '../utils/emi.js'

export const STATUS_META = {
  Paid: {
    key: 'paid',
    label: 'Paid',
    color: 'var(--st-paid)',
    soft: 'var(--st-paid-soft)',
    border: 'var(--st-paid-border)',
    icon: CheckCircle2
  },
  Upcoming: {
    key: 'upcoming',
    label: 'Upcoming',
    color: 'var(--st-upcoming)',
    soft: 'var(--st-upcoming-soft)',
    border: 'var(--st-upcoming-border)',
    icon: CalendarClock
  },
  DueToday: {
    key: 'duetoday',
    label: 'Due Today',
    color: 'var(--st-duetoday)',
    soft: 'var(--st-duetoday-soft)',
    border: 'var(--st-duetoday-border)',
    icon: Clock
  },
  Pending: {
    key: 'pending',
    label: 'Pending',
    color: 'var(--st-pending)',
    soft: 'var(--st-pending-soft)',
    border: 'var(--st-pending-border)',
    icon: Clock
  },
  Overdue: {
    key: 'overdue',
    label: 'Overdue',
    color: 'var(--st-overdue)',
    soft: 'var(--st-overdue-soft)',
    border: 'var(--st-overdue-border)',
    icon: AlertTriangle
  },
  Partial: {
    key: 'partial',
    label: 'Partial',
    color: 'var(--st-partial)',
    soft: 'var(--st-partial-soft)',
    border: 'var(--st-partial-border)',
    icon: PieChart
  },
  Advance: {
    key: 'advance',
    label: 'Advance',
    color: 'var(--st-advance)',
    soft: 'var(--st-advance-soft)',
    border: 'var(--st-advance-border)',
    icon: FastForward
  }
}

export function normalizeStatusKey(status) {
  if (status === 'Success' || status === 'Paid') return 'Paid'
  if (status === 'DueToday' || status === 'Due Today') return 'DueToday'
  if (status === 'Partial') return 'Partial'
  if (status === 'Advance') return 'Advance'
  if (status === 'Overdue') return 'Overdue'
  if (status === 'Pending') return 'Pending'
  return 'Upcoming'
}

export function AnimatedCheckmark({ size = 22, color = 'var(--st-paid)' }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      aria-hidden="true"
    >
      <motion.circle
        cx="12"
        cy="12"
        r="10"
        stroke={color}
        strokeWidth="2"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M8 12.5l2.6 2.6L16.2 9.5"
        stroke={color}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.16, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      />
    </motion.svg>
  )
}

export function DetailedStatusBadge({ status }) {
  const norm = normalizeStatusKey(status)
  const meta = STATUS_META[norm] || STATUS_META.Upcoming
  const Icon = meta.icon
  return (
    <span className={`st-pill st-pill-${meta.key}`}>
      <Icon size={12} strokeWidth={2.3} />
      {meta.label}
    </span>
  )
}

export const EmiStatusCard = memo(function EmiStatusCard({
  item,
  justPaid = false,
  onPay,
  compact = false
}) {
  const isClosed = item.loan.status === 'closed'
  const norm = normalizeStatusKey(item.detailedStatus || item.status)
  const meta = STATUS_META[norm] || STATUS_META.Upcoming
  const isSettled = norm === 'Paid' || norm === 'Advance'
  const isPartial = norm === 'Partial'
  const totalAmt = Number(item.amount) || 0
  const paidAmt = Number(item.paidAmount) || 0
  const remainingAmt = Math.max(0, Number(item.remainingAmount) || 0)
  const partialPct = totalAmt > 0 ? Math.min(100, Math.round((paidAmt / totalAmt) * 100)) : 0
  const relLabel = getRelativeDateLabel(item.dueDate)
  const isFuture = item.dueDate && relLabel.startsWith('In ') || relLabel === 'Tomorrow'

  const cardAnimClass = isSettled
    ? (justPaid ? 'status-card-paid-fresh' : 'status-card-paid')
    : isClosed
      ? ''
      : `status-card-${meta.key}`

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`ios-card status-card ${cardAnimClass} ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}
      style={{
        background: isSettled && justPaid
          ? `linear-gradient(145deg, var(--card) 55%, var(--st-paid-soft) 100%)`
          : undefined
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          {/* Status Icon Badge / Animated Green Checkmark */}
          <span
            className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 font-bold text-[12px] tabular-nums transition-colors duration-300"
            style={{ background: meta.soft, color: meta.color }}
          >
            {isSettled ? (
              <AnimatedCheckmark size={20} color={meta.color} />
            ) : (
              `#${item.number}`
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <strong className="text-[14.5px] sm:text-[15px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                {item.loan.name}
              </strong>
              <DetailedStatusBadge status={isClosed && !isSettled ? 'Paid' : norm} />
              {justPaid && isSettled && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-[11px] font-semibold"
                  style={{ color: 'var(--st-paid)' }}
                >
                  Saved!
                </motion.span>
              )}
            </div>
            <p className="text-[12px] mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5" style={{ color: 'var(--text-muted)' }}>
              <span>{item.loan.lender || 'Loan'}</span>
              <span>·</span>
              <span>Due {formatShortDate(item.dueDate)}</span>
              {!isSettled && relLabel && (
                <span className="font-semibold" style={{ color: meta.color }}>({relLabel})</span>
              )}
              {isSettled && item.primaryPayment?.paymentDate && (
                <span style={{ color: 'var(--st-paid)' }}>· Paid {formatShortDate(item.primaryPayment.paymentDate)}</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-13 sm:pl-0">
          <div className="sm:text-right">
            <strong className="block text-[15.5px] font-bold tabular-nums" style={{ color: isSettled ? meta.color : 'var(--text)' }}>
              {formatCurrency(isSettled ? totalAmt : remainingAmt)}
            </strong>
            {isPartial && (
              <span className="block text-[11px] tabular-nums font-medium" style={{ color: 'var(--st-partial)' }}>
                Paid {formatCurrency(paidAmt)} of {formatCurrency(totalAmt)}
              </span>
            )}
          </div>

          {!isSettled && !isClosed && onPay && (
            <div className="flex items-center gap-1.5">
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={() => onPay(item.loan, item, paidAmt, 'partial')}
                className="ios-btn ios-btn-secondary ios-btn-sm"
                style={{ minHeight: 34, padding: '6px 11px', fontSize: 12 }}
              >
                Partial
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={() => onPay(item.loan, item, paidAmt, isFuture ? 'advance' : 'full')}
                className="ios-btn ios-btn-sm"
                style={{
                  minHeight: 34,
                  padding: '6px 12px',
                  fontSize: 12,
                  background: norm === 'Overdue' ? 'var(--st-overdue)' : (norm === 'DueToday' ? 'var(--st-duetoday)' : 'var(--primary)'),
                  color: '#FFFFFF'
                }}
              >
                {isFuture ? 'Advance' : 'Mark Paid'}
              </motion.button>
            </div>
          )}
        </div>
      </div>

      {/* Animated Progress Bar for Partial Payments */}
      {isPartial && (
        <div className="mt-3 pt-2.5 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between text-[11.5px] mb-1.5 tabular-nums">
            <span style={{ color: 'var(--st-partial)' }} className="font-semibold">
              Partial payment progress
            </span>
            <strong style={{ color: 'var(--text)' }}>{partialPct}%</strong>
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--st-partial-soft)' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${partialPct}%` }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full"
              style={{ background: 'var(--st-partial)' }}
            />
          </div>
        </div>
      )}
    </motion.article>
  )
})
