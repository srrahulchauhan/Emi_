import { motion } from 'framer-motion'
import { CheckCircle2, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import Modal from './Modal.jsx'
import { CategoryIcon, ProgressRing, StatusBadge } from './UI.jsx'
import {
  buildPaymentsByInstallment,
  formatCurrency,
  formatShortDate,
  getInstallmentStatus,
  getLoanMetrics
} from '../utils/emi.js'

export default function LoanDetailsSheet({
  loan,
  payments = [],
  onClose,
  onEdit,
  onDelete,
  onToggleCloseLoan,
  onPay
}) {
  if (!loan) return null
  const metrics = getLoanMetrics(loan, payments)
  const byInst = buildPaymentsByInstallment(payments)

  return (
    <Modal
      title={loan.name}
      subtitle={`${loan.lender || 'Unassigned Lender'} · ${loan.category || 'Loan'}`}
      onClose={onClose}
      wide
    >
      <div className="space-y-5">
        {/* Top Hero Summary */}
        <div
          className="rounded-[24px] p-5 flex flex-col sm:flex-row items-center gap-5 border"
          style={{ background: 'var(--hero-gradient)', borderColor: 'var(--glass-border)' }}
        >
          <ProgressRing
            percent={metrics.progress}
            size={118}
            strokeWidth={11}
            color={metrics.isClosed ? 'var(--success)' : 'var(--primary)'}
            label={metrics.isClosed ? 'Closed' : 'Repaid'}
          />
          <div className="flex-1 w-full grid grid-cols-2 gap-3 text-center sm:text-left">
            <div>
              <span className="block text-[11.5px]" style={{ color: 'var(--text-muted)' }}>Principal Amount</span>
              <strong className="text-[17px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatCurrency(loan.principalAmount || loan.totalAmount)}
              </strong>
            </div>
            <div>
              <span className="block text-[11.5px]" style={{ color: 'var(--text-muted)' }}>Monthly EMI</span>
              <strong className="text-[17px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatCurrency(loan.emiAmount)}
              </strong>
            </div>
            <div>
              <span className="block text-[11.5px]" style={{ color: 'var(--text-muted)' }}>Amount Paid</span>
              <strong className="text-[17px] font-bold tabular-nums" style={{ color: 'var(--success)' }}>
                {formatCurrency(metrics.totalPaid)}
              </strong>
            </div>
            <div>
              <span className="block text-[11.5px]" style={{ color: 'var(--text-muted)' }}>Remaining</span>
              <strong className="text-[17px] font-bold tabular-nums" style={{ color: 'var(--primary)' }}>
                {formatCurrency(metrics.remainingAmount)}
              </strong>
            </div>
          </div>
        </div>

        {/* Metadata Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Interest Rate', value: `${loan.interestRate || 0}% p.a.` },
            { label: 'Processing Fee', value: formatCurrency(loan.processingFee || 0) },
            { label: 'Installments', value: `${metrics.paidCount} / ${metrics.totalCount} paid` },
            { label: metrics.isClosed ? 'Closed On' : 'Est. Closure', value: metrics.closureDate ? formatShortDate(metrics.closureDate) : '—' }
          ].map(item => (
            <div key={item.label} className="p-3 rounded-2xl" style={{ background: 'var(--card-subtle)' }}>
              <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>{item.label}</span>
              <strong className="text-[13.5px] font-semibold tabular-nums" style={{ color: 'var(--text)' }}>{item.value}</strong>
            </div>
          ))}
        </div>

        {/* Principal vs Interest split bar */}
        <div className="p-4 rounded-2xl border" style={{ background: 'var(--card-subtle)', borderColor: 'var(--border)' }}>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[12.5px] mb-2">
            <span className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text)' }}>
              <CategoryIcon category={loan.category} size={15} /> Repayment Split (Scheduled)
            </span>
            <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Total {formatCurrency(metrics.scheduledTotal)}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full overflow-hidden flex" style={{ background: 'var(--border)' }}>
            <div
              style={{
                width: `${metrics.scheduledTotal > 0 ? (metrics.totalPrincipalScheduled / metrics.scheduledTotal) * 100 : 100}%`,
                background: 'var(--primary)'
              }}
            />
            <div
              style={{
                width: `${metrics.scheduledTotal > 0 ? (metrics.totalInterestScheduled / metrics.scheduledTotal) * 100 : 0}%`,
                background: 'var(--warning)'
              }}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 mt-2 text-[12px] tabular-nums">
            <span style={{ color: 'var(--primary)' }}>Principal: <strong>{formatCurrency(metrics.totalPrincipalScheduled)}</strong></span>
            <span style={{ color: 'var(--warning)' }}>Interest: <strong>{formatCurrency(metrics.totalInterestScheduled)}</strong></span>
          </div>
        </div>

        {loan.notes && (
          <div className="p-3.5 rounded-2xl text-[13px]" style={{ background: 'var(--card-subtle)', color: 'var(--text-secondary)' }}>
            <strong className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Notes</strong>
            {loan.notes}
          </div>
        )}

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <motion.button whileTap={{ scale: 0.96 }} type="button" className="ios-btn ios-btn-secondary ios-btn-sm" onClick={() => onEdit(loan)}>
            <Pencil size={14} /> Edit Loan
          </motion.button>
          <motion.button whileTap={{ scale: 0.96 }} type="button" className="ios-btn ios-btn-secondary ios-btn-sm" onClick={() => onToggleCloseLoan(loan)}>
            {loan.status === 'closed' ? <><RotateCcw size={14} /> Reopen Loan</> : <><CheckCircle2 size={14} /> Close Loan</>}
          </motion.button>
          <motion.button whileTap={{ scale: 0.96 }} type="button" className="ios-btn ios-btn-danger ios-btn-sm sm:ml-auto" onClick={() => onDelete(loan)}>
            <Trash2 size={14} /> Delete
          </motion.button>
        </div>

        {/* Amortization Schedule */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[15px] font-bold" style={{ color: 'var(--text)' }}>Repayment Schedule</h3>
            <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{metrics.amortization.length} installments</span>
          </div>
          <div className="space-y-2 max-h-[340px] overflow-y-auto sheet-scroll pr-1">
            {metrics.amortization.map(item => {
              const instPayments = byInst.get(item.id) || []
              const paidSum = instPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0) ||
                (item.paymentId ? Number(item.amount) || 0 : 0)
              const primaryPayment = instPayments[0] || null
              const status = getInstallmentStatus(item, undefined, primaryPayment, paidSum)
              const isNext = metrics.nextInstallment?.id === item.id
              const canPay = !metrics.isClosed && status !== 'Success' && status !== 'Advance'

              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 p-3 rounded-2xl border"
                  style={{
                    background: isNext ? 'var(--primary-soft)' : 'var(--card-subtle)',
                    borderColor: isNext ? 'var(--primary)' : 'transparent'
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-xl text-[12px] font-bold flex items-center justify-center tabular-nums shrink-0"
                      style={{ background: 'var(--card)', color: 'var(--text)' }}
                    >
                      {String(item.number).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold flex items-center gap-1.5 flex-wrap" style={{ color: 'var(--text)' }}>
                        <span>{formatShortDate(item.dueDate)}</span>
                        {isNext && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--primary)', color: 'var(--primary-ink)' }}>NEXT</span>}
                      </div>
                      <div className="text-[11.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        P: {formatCurrency(item.principalPart)} · I: {formatCurrency(item.interestPart)}
                        {status === 'Partial' ? ` · Paid ${formatCurrency(paidSum)}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-11 sm:pl-0">
                    <strong className="text-[13.5px] font-semibold tabular-nums" style={{ color: 'var(--text)' }}>
                      {formatCurrency(item.amount)}
                    </strong>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={status} />
                      {canPay && (
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() => onPay(loan, item, paidSum)}
                          className="ios-btn ios-btn-primary ios-btn-sm py-1 px-3 min-h-[30px] text-[12px]"
                        >
                          Pay
                        </motion.button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </Modal>
  )
}
