import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import Modal from './Modal.jsx'
import { formatCurrency, formatDate, localDateString, parseDate, PAYMENT_METHODS } from '../utils/emi.js'

export default function PaymentForm({ loan, installment, onConfirm, onClose }) {
  const [form, setForm] = useState({ paymentDate: localDateString(), method: 'UPI', reference: '', notes: '' })
  const [error, setError] = useState('')
  function submit(event) {
    event.preventDefault()
    if (!parseDate(form.paymentDate) || !form.method) {
      setError('Choose a payment date and method.')
      return
    }
    if (form.paymentDate < '1900-01-01') {
      setError('Enter a valid payment date.')
      return
    }
    onConfirm({
      id: crypto.randomUUID(),
      installmentId: installment.id,
      loanId: loan.id,
      loanName: loan.name,
      installmentNumber: installment.number,
      amount: Number(installment.amount),
      dueDate: installment.dueDate,
      paymentDate: form.paymentDate,
      method: form.method,
      reference: form.reference.trim(),
      notes: form.notes.trim()
    })
  }
  return (
    <Modal title="Record EMI payment" onClose={onClose}>
      <form className="payment-form" onSubmit={submit}>
        <div className="payment-summary">
          <div><strong>{loan.name}</strong><span>Installment {installment.number} · due {formatCurrency(installment.amount)}</span></div>
          <span className="status-pill status-pending">{formatCurrency(installment.amount)}</span>
        </div>
        <div className="payment-detail"><span>Scheduled date</span><strong>{formatDate(installment.dueDate)}</strong></div>
        <label className="field">Payment date<div className="input-icon"><CalendarDays size={16} /><input type="date" value={form.paymentDate} onChange={event => setForm({ ...form, paymentDate: event.target.value })} required /></div></label>
        <label className="field">Payment method<select value={form.method} onChange={event => setForm({ ...form, method: event.target.value })}>{PAYMENT_METHODS.map(method => <option key={method}>{method}</option>)}</select></label>
        <label className="field">Transaction reference <span className="optional">(optional)</span><input value={form.reference} onChange={event => setForm({ ...form, reference: event.target.value })} maxLength="120" placeholder="Transaction ID" /></label>
        <label className="field">Notes <span className="optional">(optional)</span><textarea rows="2" maxLength="400" value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} placeholder="Optional payment note" /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="helper-note">Manual record only — no money will be transferred.</p>
        <button className="button button-primary button-full" type="submit">Confirm payment</button>
      </form>
    </Modal>
  )
}
