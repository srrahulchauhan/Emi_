import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Building2, Calculator, CalendarDays, IndianRupee, Percent, Sparkles } from 'lucide-react'
import Modal from './Modal.jsx'
import {
  addMonthsClamped,
  calculateMonthlyEmi,
  createInstallments,
  formatCurrency,
  formatShortDate,
  LOAN_CATEGORIES,
  localDateString,
  parseDate
} from '../utils/emi.js'

export default function LoanForm({ loan, loans = [], companies = [], initialCompanyId, onSave, onClose }) {
  const initialLender = loan?.lender || (initialCompanyId ? companies.find(c => c.id === initialCompanyId)?.name || '' : '')
  const defaultStart = loan?.startDate || loan?.firstDueDate || localDateString()
  const defaultFirstDue = loan?.firstDueDate || addMonthsClamped(localDateString(), 1)
  const defaultCount = loan
    ? (loan.continueNextMonth ? Math.max(1, loan.installments.length - 1) : loan.installments.length)
    : ''

  const [form, setForm] = useState({
    name: loan?.name || '',
    lender: initialLender,
    companyId: loan?.companyId || initialCompanyId || '',
    category: loan?.category || 'Personal Loan',
    principalAmount: loan?.principalAmount ?? loan?.totalAmount ?? '',
    interestRate: loan?.interestRate ?? '',
    startDate: defaultStart,
    installmentsCount: defaultCount,
    emiAmount: loan?.emiAmount ?? '',
    firstDueDate: defaultFirstDue,
    processingFee: loan?.processingFee ?? '',
    notes: loan?.notes || '',
    continueNextMonth: Boolean(loan?.continueNextMonth)
  })
  const [autoEmi, setAutoEmi] = useState(!loan)
  const [error, setError] = useState('')

  const calculatedEmi = useMemo(() => {
    return calculateMonthlyEmi(form.principalAmount, form.interestRate || 0, form.installmentsCount)
  }, [form.principalAmount, form.interestRate, form.installmentsCount])

  const effectiveEmi = Number(autoEmi && calculatedEmi > 0 ? calculatedEmi : form.emiAmount) || 0
  const baseTenure = Math.max(0, Number(form.installmentsCount) || 0)
  const totalTenure = baseTenure + (form.continueNextMonth ? 1 : 0)
  const principalNum = Math.max(0, Number(form.principalAmount) || 0)
  const processingFeeNum = Math.max(0, Number(form.processingFee) || 0)
  const totalPayable = Math.round(effectiveEmi * totalTenure * 100) / 100
  const estimatedInterest = Math.max(0, Math.round((totalPayable - principalNum) * 100) / 100)
  const estimatedClosure = useMemo(() => {
    if (!parseDate(form.firstDueDate) || totalTenure < 1) return null
    try {
      return addMonthsClamped(form.firstDueDate, totalTenure - 1)
    } catch {
      return null
    }
  }, [form.firstDueDate, totalTenure])

  function updateField(name, value) {
    setForm(prev => {
      const next = { ...prev, [name]: value }
      if (name === 'companyId') {
        const company = companies.find(c => c.id === value)
        if (company) next.lender = company.name
      }
      if (name === 'lender') {
        const match = companies.find(c => c.name.trim().toLowerCase() === value.trim().toLowerCase())
        next.companyId = match ? match.id : ''
      }
      return next
    })
    setError('')
  }

  function applyCalculatedEmi() {
    if (calculatedEmi > 0) {
      setForm(prev => ({ ...prev, emiAmount: calculatedEmi }))
      setAutoEmi(true)
    }
  }

  function submit(event) {
    event.preventDefault()
    const trimmedName = form.name.trim()
    const trimmedLender = form.lender.trim()
    const principal = Number(form.principalAmount)
    const rate = Number(form.interestRate || 0)
    const fee = Number(form.processingFee || 0)
    const baseCount = Number(form.installmentsCount)
    const count = baseCount + (form.continueNextMonth ? 1 : 0)
    const emi = autoEmi && calculatedEmi > 0 ? calculatedEmi : Number(form.emiAmount)

    if (!trimmedName) return setError('Please enter a loan name.')
    if (!trimmedLender) return setError('Please enter or select a bank / lender name.')
    if (!parseDate(form.startDate)) return setError('Please select a valid loan start date.')
    if (!parseDate(form.firstDueDate)) return setError('Please select a valid first EMI due date.')
    if (!Number.isFinite(principal) || principal <= 0) return setError('Principal amount must be greater than zero.')
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) return setError('Interest rate must be between 0% and 100%.')
    if (!Number.isFinite(fee) || fee < 0) return setError('Processing fee cannot be negative.')
    if (!Number.isInteger(baseCount) || baseCount < 1 || count > 600) {
      return setError('Loan tenure must be a whole number between 1 and 600 months.')
    }
    if (!Number.isFinite(emi) || emi <= 0) return setError('Monthly EMI must be greater than zero.')

    const highestPaid = Math.max(0, ...(loan?.installments?.filter(i => i.paymentId).map(i => i.number) || []))
    if (count < highestPaid) {
      return setError(`Tenure cannot be less than installment #${highestPaid}, which is already paid.`)
    }

    const duplicate = loans.some(item =>
      item.id !== loan?.id && item.name.trim().toLowerCase() === trimmedName.toLowerCase()
    )
    if (duplicate) return setError('A loan with this name already exists. Please use a unique name.')

    try {
      const next = {
        ...loan,
        id: loan?.id ?? crypto.randomUUID(),
        name: trimmedName,
        lender: trimmedLender,
        companyId: form.companyId || null,
        category: form.category || 'Other',
        principalAmount: principal,
        totalAmount: principal,
        interestRate: rate,
        processingFee: fee,
        emiAmount: emi,
        installmentsCount: count,
        startDate: form.startDate,
        firstDueDate: form.firstDueDate,
        dueDay: Number(form.firstDueDate.slice(8, 10)),
        status: loan?.status || 'active',
        closedAt: loan?.closedAt || null,
        continueNextMonth: Boolean(form.continueNextMonth),
        notes: form.notes.trim(),
        installments: createInstallments(form.firstDueDate, count, emi, loan?.installments || [])
      }
      onSave(next)
    } catch (issue) {
      setError(issue.message)
    }
  }

  return (
    <Modal
      title={loan ? 'Edit Loan' : 'Add New Loan'}
      subtitle="Automatic reducing-balance EMI & schedule calculation"
      onClose={onClose}
      wide
    >
      <form onSubmit={submit} className="space-y-4">
        {/* Live Calculation Summary Card */}
        <div
          className="rounded-[22px] p-4 border"
          style={{ background: 'var(--hero-gradient)', borderColor: 'var(--glass-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-3">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--primary)' }}>
              <Calculator size={14} /> Live Repayment Estimate
            </span>
            {calculatedEmi > 0 && (
              <span className="text-[11.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {estimatedClosure ? `Closes ${formatShortDate(estimatedClosure)}` : 'Enter tenure'}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>Monthly EMI</span>
              <strong className="text-[16px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatCurrency(effectiveEmi)}
              </strong>
            </div>
            <div>
              <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>Est. Interest</span>
              <strong className="text-[16px] font-bold tabular-nums" style={{ color: 'var(--warning)' }}>
                {formatCurrency(estimatedInterest)}
              </strong>
            </div>
            <div>
              <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>Total Payable</span>
              <strong className="text-[16px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatCurrency(totalPayable + processingFeeNum)}
              </strong>
            </div>
            <div>
              <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>Installments</span>
              <strong className="text-[16px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {totalTenure || 0} mo
              </strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Loan Name *
            </label>
            <input
              className="ios-input"
              value={form.name}
              onChange={e => updateField('name', e.target.value)}
              placeholder="e.g. Home Loan, Car Finance"
              maxLength={80}
              required
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Bank / Lender Name *
            </label>
            <div className="relative">
              <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                list="lender-suggestions"
                className="ios-input pl-10"
                value={form.lender}
                onChange={e => updateField('lender', e.target.value)}
                placeholder="e.g. HDFC Bank, SBI"
                maxLength={80}
                required
              />
              <datalist id="lender-suggestions">
                {companies.map(c => <option key={c.id} value={c.name} />)}
                <option value="HDFC Bank" />
                <option value="ICICI Bank" />
                <option value="State Bank of India" />
                <option value="Axis Bank" />
                <option value="Kotak Mahindra Bank" />
                <option value="Bajaj Finserv" />
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Loan Category
            </label>
            <select
              className="ios-input"
              value={form.category}
              onChange={e => updateField('category', e.target.value)}
            >
              {LOAN_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Principal Amount (INR) *
            </label>
            <div className="relative">
              <IndianRupee size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="number"
                min="1"
                step="0.01"
                className="ios-input pl-10 tabular-nums"
                value={form.principalAmount}
                onChange={e => updateField('principalAmount', e.target.value)}
                placeholder="5,00,000"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Interest Rate (% p.a.)
            </label>
            <div className="relative">
              <Percent size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                className="ios-input pl-10 tabular-nums"
                value={form.interestRate}
                onChange={e => updateField('interestRate', e.target.value)}
                placeholder="8.5"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Loan Start Date *
            </label>
            <div className="relative">
              <CalendarDays size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="date"
                className="ios-input pl-10"
                value={form.startDate}
                onChange={e => updateField('startDate', e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Loan Tenure (months) *
            </label>
            <input
              type="number"
              min="1"
              max="600"
              step="1"
              className="ios-input tabular-nums"
              value={form.installmentsCount}
              onChange={e => updateField('installmentsCount', e.target.value)}
              placeholder="24"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[12.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Monthly EMI *
              </label>
              {calculatedEmi > 0 && !autoEmi && (
                <button
                  type="button"
                  onClick={applyCalculatedEmi}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold bg-transparent border-0 cursor-pointer"
                  style={{ color: 'var(--primary)' }}
                >
                  <Sparkles size={12} /> Auto: {formatCurrency(calculatedEmi)}
                </button>
              )}
            </div>
            <div className="relative">
              <IndianRupee size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="number"
                min="1"
                step="0.01"
                className="ios-input pl-10 tabular-nums"
                value={autoEmi && calculatedEmi > 0 ? calculatedEmi : form.emiAmount}
                onChange={e => {
                  setAutoEmi(false)
                  updateField('emiAmount', e.target.value)
                }}
                placeholder="Auto-calculated"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              First EMI Due Date *
            </label>
            <div className="relative">
              <CalendarDays size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="date"
                className="ios-input pl-10"
                value={form.firstDueDate}
                onChange={e => updateField('firstDueDate', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Processing Fee <span className="font-normal" style={{ color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <div className="relative">
              <IndianRupee size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="number"
                min="0"
                step="0.01"
                className="ios-input pl-10 tabular-nums"
                value={form.processingFee}
                onChange={e => updateField('processingFee', e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              className="flex items-center justify-between gap-4 p-3.5 rounded-2xl cursor-pointer border"
              style={{ background: 'var(--card-subtle)', borderColor: 'var(--border)' }}
            >
              <div>
                <strong className="block text-[13.5px]" style={{ color: 'var(--text)' }}>Continue next month</strong>
                <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  Adds one extra EMI installment after the scheduled tenure.
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.continueNextMonth}
                onChange={e => updateField('continueNextMonth', e.target.checked)}
                className="w-5 h-5 accent-indigo-500 cursor-pointer shrink-0"
              />
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Notes <span className="font-normal" style={{ color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <textarea
              className="ios-input resize-none"
              rows={2}
              maxLength={500}
              value={form.notes}
              onChange={e => updateField('notes', e.target.value)}
              placeholder="Account number, branch, moratorium details..."
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-[13px] font-medium px-3.5 py-2.5 rounded-xl" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
          <button type="button" className="ios-btn ios-btn-ghost w-full sm:w-auto" onClick={onClose}>Cancel</button>
          <motion.button whileTap={{ scale: 0.97 }} type="submit" className="ios-btn ios-btn-primary w-full sm:w-auto">
            {loan ? 'Save Changes' : 'Create Loan'}
          </motion.button>
        </div>
      </form>
    </Modal>
  )
}
