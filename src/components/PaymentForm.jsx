import { useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, IndianRupee } from 'lucide-react'
import Modal from './Modal.jsx'
import {
  formatCurrency,
  formatShortDate,
  localDateString,
  parseDate,
  PAYMENT_METHODS
} from '../utils/emi.js'

export default function PaymentForm({
  loan,
  installment,
  alreadyPaid = 0,
  initialMode = 'full',
  onConfirm,
  onClose
}) {
  const remainingDue = Math.max(0, Math.round(((Number(installment.amount) || 0) - alreadyPaid) * 100) / 100)
  const today = localDateString()
  const isDefaultAdvance = initialMode === 'advance' || today < installment.dueDate

  const [mode, setMode] = useState(
    initialMode === 'partial' ? 'partial' : (isDefaultAdvance ? 'advance' : 'full')
  )
  const [form, setForm] = useState({
    paymentDate: today,
    amount: remainingDue,
    method: 'UPI',
    reference: '',
    notes: ''
  })
  const [error, setError] = useState('')

  const isBeforeDueDate = form.paymentDate && form.paymentDate < installment.dueDate

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    if (nextMode === 'full' || nextMode === 'advance') {
      setForm(prev => ({ ...prev, amount: remainingDue }))
    } else if (nextMode === 'partial') {
      const half = Math.max(1, Math.round((remainingDue / 2) * 100) / 100)
      setForm(prev => ({ ...prev, amount: half < remainingDue ? half : remainingDue }))
    }
  }

  function submit(event) {
    event.preventDefault()
    if (!parseDate(form.paymentDate) || !form.method) {
      return setError('Choose a valid payment date and method.')
    }
    if (form.paymentDate < '1900-01-01') {
      return setError('Enter a valid payment date.')
    }
    const payAmount = Number(form.amount)
    if (!Number.isFinite(payAmount) || payAmount <= 0) {
      return setError('Payment amount must be greater than zero.')
    }
    if (payAmount > remainingDue + 0.01) {
      return setError(`Amount cannot exceed the remaining balance of ${formatCurrency(remainingDue)}.`)
    }

    const isCompleting = payAmount >= remainingDue - 0.01
    let paymentType = 'Regular'
    if (!isCompleting) {
      paymentType = 'Partial'
    } else if (mode === 'advance' || isBeforeDueDate) {
      paymentType = isBeforeDueDate ? 'Advance' : 'Regular'
    }

    onConfirm({
      id: crypto.randomUUID(),
      installmentId: installment.id,
      loanId: loan.id,
      loanName: loan.name,
      installmentNumber: installment.number,
      amount: Math.round(payAmount * 100) / 100,
      dueDate: installment.dueDate,
      paymentDate: form.paymentDate,
      paymentType,
      method: form.method,
      reference: form.reference.trim(),
      notes: form.notes.trim(),
      completesInstallment: isCompleting
    })
  }

  return (
    <Modal
      title="Record EMI Payment"
      subtitle={`${loan.name} · Installment #${installment.number}`}
      onClose={onClose}
    >
      <form className="space-y-4" onSubmit={submit}>
        {/* Summary Banner */}
        <div
          className="flex items-center justify-between gap-3 p-4 rounded-[20px] border"
          style={{ background: 'var(--card-subtle)', borderColor: 'var(--border)' }}
        >
          <div>
            <span className="block text-[11.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
              Due {formatShortDate(installment.dueDate)}
              {alreadyPaid > 0 ? ` · Paid ${formatCurrency(alreadyPaid)}` : ''}
            </span>
            <strong className="text-[22px] font-bold tabular-nums tracking-tight" style={{ color: 'var(--text)' }}>
              {formatCurrency(remainingDue)}
            </strong>
          </div>
          <span className="status-badge status-badge-primary">
            {mode === 'partial' ? 'Partial' : (mode === 'advance' ? 'Advance' : 'Full EMI')}
          </span>
        </div>

        {/* Mode Segmented Control */}
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-full"
          style={{ background: 'var(--card-subtle)', border: '1px solid var(--border)' }}
        >
          {[
            { id: 'full', label: 'Mark Paid' },
            { id: 'partial', label: 'Partial' },
            { id: 'advance', label: 'Advance' }
          ].map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => switchMode(opt.id)}
              className="relative py-2 rounded-full text-[12.5px] font-semibold cursor-pointer border-0 bg-transparent transition-colors"
              style={{ color: mode === opt.id ? 'var(--primary-ink)' : 'var(--text-muted)' }}
            >
              {mode === opt.id && (
                <motion.span
                  layoutId="pay-mode-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'var(--primary)' }}
                />
              )}
              <span className="relative z-10">{opt.label}</span>
            </button>
          ))}
        </div>

        {/* Amount Input */}
        <div>
          <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Payment Amount (INR)
          </label>
          <div className="relative">
            <IndianRupee size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input
              type="number"
              min="1"
              max={remainingDue}
              step="0.01"
              className="ios-input pl-10 tabular-nums font-semibold"
              value={form.amount}
              onChange={e => {
                setForm(prev => ({ ...prev, amount: e.target.value }))
                setError('')
              }}
              required
            />
          </div>
          {mode === 'partial' && Number(form.amount) > 0 && Number(form.amount) < remainingDue && (
            <p className="text-[12px] mt-1.5 tabular-nums" style={{ color: 'var(--warning)' }}>
              Remaining after this payment: <strong>{formatCurrency(Math.max(0, remainingDue - Number(form.amount)))}</strong>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Payment Date
            </label>
            <div className="relative">
              <CalendarDays size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="date"
                className="ios-input pl-10"
                value={form.paymentDate}
                onChange={e => setForm(prev => ({ ...prev, paymentDate: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Payment Method
            </label>
            <select
              className="ios-input"
              value={form.method}
              onChange={e => setForm(prev => ({ ...prev, method: e.target.value }))}
            >
              {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Transaction Reference <span className="font-normal" style={{ color: 'var(--text-muted)' }}>(optional)</span>
          </label>
          <input
            className="ios-input"
            maxLength={120}
            value={form.reference}
            onChange={e => setForm(prev => ({ ...prev, reference: e.target.value }))}
            placeholder="UTR / UPI Ref ID"
          />
        </div>

        <div>
          <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Payment Notes <span className="font-normal" style={{ color: 'var(--text-muted)' }}>(optional)</span>
          </label>
          <textarea
            className="ios-input resize-none"
            rows={2}
            maxLength={400}
            value={form.notes}
            onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
            placeholder="Any note for your record..."
          />
        </div>

        {error && (
          <p role="alert" className="text-[13px] font-medium px-3.5 py-2.5 rounded-xl" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
            {error}
          </p>
        )}

        <p className="text-[11.5px] text-center" style={{ color: 'var(--text-muted)' }}>
          Manual bookkeeping record only — no bank transfer is initiated.
        </p>

        <motion.button whileTap={{ scale: 0.97 }} type="submit" className="ios-btn ios-btn-primary w-full">
          {mode === 'partial' && Number(form.amount) < remainingDue - 0.01
            ? `Record Partial Payment (${formatCurrency(form.amount)})`
            : `Confirm Payment (${formatCurrency(form.amount)})`}
        </motion.button>
      </form>
    </Modal>
  )
}
