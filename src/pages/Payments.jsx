import { useMemo, useState } from 'react'
import { Download, Search, Wallet } from 'lucide-react'
import { formatCurrency, formatDate, getInstallmentStatus } from '../utils/emi.js'
import { exportExcelReport } from '../utils/excel.js'

export default function Payments({ loans, payments, onCorrect }) {
  const [query, setQuery] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const rows = useMemo(() => payments.map(payment => {
    const loan = loans.find(item => item.id === payment.loanId)
    const installment = loan?.installments.find(item => item.id === payment.installmentId)
    return { ...payment, loanName: loan?.name || payment.loanName, number: installment?.number ?? payment.installmentNumber, status: installment ? getInstallmentStatus(installment, undefined, payment) : getInstallmentStatus({ ...payment, paymentId: payment.id }, undefined, payment) }
  }).filter(payment => {
    const search = query.trim().toLowerCase()
    return (!search || `${payment.loanName} ${payment.method} ${payment.reference || ''} ${payment.number}`.toLowerCase().includes(search)) &&
      (!month || payment.paymentDate.slice(5, 7) === month) && (!year || payment.paymentDate.slice(0, 4) === year)
  }).sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)), [payments, loans, query, month, year])
  const years = [...new Set(payments.map(item => item.paymentDate.slice(0, 4)))].sort().reverse()

  function exportExcel() {
    exportExcelReport(`emiwise-payments-${new Date().toISOString().slice(0, 10)}.xls`, {
      title: 'EMI Payment Report',
      sections: [{
        title: `Payment History (${rows.length} records)`,
        headers: ['Loan name', 'Installment', 'Amount', 'Payment date', 'Due date', 'Method', 'Status', 'Reference', 'Notes'],
        widths: [170, 80, 100, 100, 100, 110, 90, 120, 180],
        numberColumns: [2],
        rows: rows.map(item => [
          item.loanName,
          item.number,
          item.amount,
          formatDate(item.paymentDate),
          formatDate(item.dueDate),
          item.method,
          item.status,
          item.reference,
          item.notes
        ])
      }]
    })
  }
  return <div className="page-content">
    <div className="welcome-row"><div><span className="eyebrow">YOUR TRANSACTION RECORDS</span><h1>Payment history</h1><p>Every payment, all in one place.</p></div><button className="button button-secondary" onClick={exportExcel} disabled={!rows.length}><Download size={17} /> Download Excel</button></div>
    <section className="surface history-surface">
      <div className="history-toolbar"><div className="search-box"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search loan, method, reference..." aria-label="Search payment history" /></div><select value={month} onChange={event => setMonth(event.target.value)} aria-label="Filter by month"><option value="">All months</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i + 1).padStart(2, '0')}>{new Date(2024, i, 1).toLocaleString('en-IN', { month: 'long' })}</option>)}</select><select value={year} onChange={event => setYear(event.target.value)} aria-label="Filter by year"><option value="">All years</option>{years.map(item => <option key={item}>{item}</option>)}</select></div>
      {rows.length === 0 ? <div className="mini-empty history-empty"><span className="empty-icon"><Wallet size={20} /></span><strong>{payments.length ? 'No matching payments' : 'No payments recorded'}</strong><p>{payments.length ? 'Try changing your search or filters.' : 'Payments you record will appear here.'}</p></div> :
        <div className="payment-history-list">{rows.map(payment => <article className="history-row" key={payment.id}><div className="history-mark"><Wallet size={17} /></div><div className="history-loan"><strong>{payment.loanName}</strong><span>Installment {payment.number} · due {formatDate(payment.dueDate)}</span></div><div className="history-date"><span>Paid on</span><strong>{formatDate(payment.paymentDate)}</strong></div><div className="history-method"><span>Method</span><strong>{payment.method}</strong></div><div className="history-amount"><strong>{formatCurrency(payment.amount)}</strong><span className={`status-text status-${payment.status.toLowerCase()}`}>{payment.status}</span></div><button className="button button-quiet button-small" onClick={() => onCorrect(payment)}>Correct</button></article>)}</div>}
      {rows.length > 0 && <div className="history-foot">{rows.length} payment{rows.length === 1 ? '' : 's'} · {formatCurrency(rows.reduce((sum, item) => sum + Number(item.amount), 0))} total</div>}
    </section>
  </div>
}
