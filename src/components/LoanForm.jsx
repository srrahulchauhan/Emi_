import { useState } from 'react'
import { CalendarDays, IndianRupee } from 'lucide-react'
import Modal from './Modal.jsx'
import { createInstallments, localDateString, parseDate } from '../utils/emi.js'

const blank = {
  name: '', companyId: '', lender: '', totalAmount: '', emiAmount: '', installmentsCount: '',
  firstDueDate: '', notes: ''
}

export default function LoanForm({ loan, loans, companies, initialCompanyId, onSave, onAddCompany, onClose }) {
  const [form, setForm] = useState(loan ? {
    name: loan.name, companyId: loan.companyId || '', lender: loan.lender, totalAmount: loan.totalAmount,
    emiAmount: loan.emiAmount, installmentsCount: loan.continueNextMonth ? loan.installments.length - 1 : loan.installments.length,
    firstDueDate: loan.firstDueDate, notes: loan.notes || '', continueNextMonth: loan.continueNextMonth || false
  } : { ...blank, companyId: initialCompanyId || companies[0]?.id || '', firstDueDate: localDateString(), continueNextMonth: false })
  const [error, setError] = useState('')
  const set = event => setForm({ ...form, [event.target.name]: event.target.value })

  function submit(event) {
    event.preventDefault()
    const total = Number(form.totalAmount)
    const emi = Number(form.emiAmount)
    const baseCount = Number(form.installmentsCount)
    const count = baseCount + (form.continueNextMonth ? 1 : 0)
    const company = companies.find(item => item.id === form.companyId)
    if (!form.name.trim() || !company || !parseDate(form.firstDueDate)) {
      setError('Complete all required fields.')
      return
    }
    if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(emi) || emi <= 0 ||
        !Number.isInteger(baseCount) || baseCount < 1 || count > 600) {
      setError('Amounts must be positive and installments must be between 1 and 600.')
      return
    }
    const highestPaidInstallment = Math.max(0, ...(loan?.installments.filter(item => item.paymentId).map(item => item.number) || []))
    if (count < highestPaidInstallment) {
      setError(`Installment count cannot be less than installment ${highestPaidInstallment}, which is already paid.`)
      return
    }
    const duplicate = loans.some(item => item.id !== loan?.id &&
      item.name.trim().toLowerCase() === form.name.trim().toLowerCase())
    if (duplicate) {
      setError('A loan with this name already exists. Choose a different name.')
      return
    }
    try {
      const next = {
        ...loan,
        id: loan?.id ?? crypto.randomUUID(),
        name: form.name.trim(),
        companyId: company.id,
        lender: company.name,
        totalAmount: total,
        emiAmount: emi,
        installmentsCount: count,
        firstDueDate: form.firstDueDate,
        continueNextMonth: form.continueNextMonth,
        notes: form.notes.trim(),
        installments: createInstallments(form.firstDueDate, count, emi, loan?.installments || [])
      }
      onSave(next)
    } catch (issue) {
      setError(issue.message)
    }
  }

  return (
    <Modal title={loan ? 'Edit EMI' : 'Add a new EMI'} onClose={onClose} wide>
      <form className="form-grid" onSubmit={submit}>
        <label className="field full-field">Loan or EMI name<input name="name" value={form.name} onChange={set} placeholder="e.g. Home loan" required maxLength="80" /></label>
        <label className="field">Company or bank profile<select name="companyId" value={form.companyId} onChange={set} required><option value="">Select a company profile</option>{companies.map(company => <option value={company.id} key={company.id}>{company.name}</option>)}</select></label>
        <label className="field">Total loan amount<div className="input-icon"><IndianRupee size={16} /><input type="number" min="1" step="0.01" name="totalAmount" value={form.totalAmount} onChange={set} placeholder="25,00,000" required /></div></label>
        <label className="field">Monthly EMI amount<div className="input-icon"><IndianRupee size={16} /><input type="number" min="1" step="0.01" name="emiAmount" value={form.emiAmount} onChange={set} placeholder="24,500" required /></div></label>
        <label className="field">Number of installments<input type="number" min="1" max="600" step="1" name="installmentsCount" value={form.installmentsCount} onChange={set} placeholder="120" required /></label>
        <label className="field">First EMI due date<div className="input-icon"><CalendarDays size={16} /><input type="date" name="firstDueDate" value={form.firstDueDate} onChange={set} required /></div></label>
        <label className="continue-option full-field">
          <span>
            <strong>Continue next month</strong>
            <small>Add one extra EMI for the month after the scheduled installment period.</small>
          </span>
          <input type="checkbox" name="continueNextMonth" checked={form.continueNextMonth} onChange={event => setForm({ ...form, continueNextMonth: event.target.checked })} />
          <i aria-hidden="true" />
        </label>
        <label className="field full-field">Notes <span className="optional">(optional)</span><textarea name="notes" value={form.notes} onChange={set} rows="3" maxLength="500" placeholder="Add any details you want to remember" /></label>
        {companies.length === 0 && <div className="company-required full-field"><span>Create a company profile before adding its EMI.</span><button type="button" className="button button-secondary button-small" onClick={onAddCompany}><Plus size={14} /> Add company profile</button></div>}
        {error && <p className="form-error full-field" role="alert">{error}</p>}
        <div className="form-actions full-field"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit" disabled={!companies.length}>{loan ? 'Save changes' : 'Create EMI'}</button></div>
      </form>
    </Modal>
  )
}
