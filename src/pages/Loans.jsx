import { useMemo, useState } from 'react'
import { Building2, CalendarDays, ChevronDown, ChevronUp, CircleDollarSign, CreditCard, Pencil, Plus, Trash2 } from 'lucide-react'
import { formatCurrency, formatDate, getInstallmentStatus, getUnpaidInstallmentsForMonth, localDateString, summarize } from '../utils/emi.js'

function LoanCard({ loan, paymentMap, onEdit, onDelete, onPay, expanded, onToggle }) {
  const paidCount = loan.installments.filter(item => item.paymentId).length
  const next = loan.installments.find(item => !item.paymentId)
  return <article className="surface loan-card" key={loan.id}>
    <div className="loan-card-top"><div className="lender-mark">{(loan.lender || 'E').trim().slice(0, 1).toUpperCase()}</div><div className="loan-title"><h2>{loan.name}</h2><span>{loan.lender || 'Company profile not assigned'}</span></div><div className="loan-actions"><button className="button button-small button-secondary" title={`Edit ${loan.name} details`} aria-label={`Edit ${loan.name} details`} onClick={() => onEdit(loan)}><Pencil size={14} /><span>Edit details</span></button><button className="icon-button danger-hover" title={`Delete ${loan.name}`} aria-label={`Delete ${loan.name}`} onClick={() => onDelete(loan)}><Trash2 size={17} /></button></div></div>
    <div className="loan-facts"><div><span>Loan amount</span><strong>{formatCurrency(loan.totalAmount)}</strong></div><div><span>Monthly EMI</span><strong>{formatCurrency(loan.emiAmount)}</strong></div><div><span>Installments paid</span><strong>{paidCount} <small>/ {loan.installments.length}</small></strong></div></div>
    <div className="loan-progress"><div className="progress-track"><span style={{ width: `${loan.installments.length ? paidCount / loan.installments.length * 100 : 0}%` }} /></div><span>{loan.installments.length ? Math.round(paidCount / loan.installments.length * 100) : 0}%</span></div>
    <div className="loan-card-bottom"><span className="loan-next"><CalendarDays size={15} />{next ? `Next: ${formatDate(next.dueDate)} · ${formatCurrency(next.amount)}` : 'All installments paid'}</span><div>{next && <button className="button button-small button-primary" onClick={() => onPay(loan, next)}>Pay EMI</button>}<button className="schedule-toggle" onClick={onToggle}>{expanded ? 'Hide schedule' : 'View schedule'}{expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button></div></div>
    {expanded && <div className="installment-schedule"><div className="schedule-heading"><strong>Installment schedule</strong><span>{loan.installments.length} installments</span></div>{loan.installments.map(item => {
      const payment = paymentMap.get(item.paymentId)
      const status = getInstallmentStatus(item, undefined, payment)
      return <div className={`installment-row ${next?.id === item.id ? 'next-installment' : ''}`} key={item.id}><span className="installment-number">{String(item.number).padStart(2, '0')}</span><div className="installment-main"><strong>Installment {item.number}{next?.id === item.id && <em className="next-label">NEXT</em>}</strong><span>Due {formatDate(item.dueDate)}{payment ? ` · Paid ${formatDate(payment.paymentDate)}` : ''}</span></div><strong className="installment-amount">{formatCurrency(item.amount)}</strong><span className={`status-pill status-${status.toLowerCase()}`}>{status}</span>{!item.paymentId && <button className="button button-tiny button-primary" onClick={() => onPay(loan, item)}>Pay</button>}</div>
    })}</div>}
  </article>
}

export default function Loans({ loans, payments, companies, onAdd, onEdit, onDelete, onPay, onAddCompany, onEditCompany, onDeleteCompany }) {
  const [expanded, setExpanded] = useState('')
  const [dueMonth, setDueMonth] = useState(() => localDateString().slice(0, 7))
  const summary = useMemo(() => summarize(loans, payments), [loans, payments])
  const paymentMap = summary.paymentMap
  const monthlyDues = useMemo(() => getUnpaidInstallmentsForMonth(loans, dueMonth), [loans, dueMonth])
  const monthlyTotal = monthlyDues.reduce((total, installment) => total + Number(installment.amount), 0)
  const monthTitle = dueMonth
    ? new Date(`${dueMonth}-01T12:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : 'Select a month'
  const groups = companies.map(company => ({
    company,
    loans: loans.filter(loan => loan.companyId === company.id)
  }))
  const unassigned = loans.filter(loan => !companies.some(company => company.id === loan.companyId))
  const renderLoan = loan => <LoanCard key={loan.id} loan={loan} paymentMap={paymentMap} onEdit={onEdit} onDelete={onDelete} onPay={onPay} expanded={expanded === loan.id} onToggle={() => setExpanded(expanded === loan.id ? '' : loan.id)} />

  return <div className="page-content">
    <div className="welcome-row portfolio-welcome-row"><div><span className="eyebrow">YOUR LOAN PORTFOLIO</span><h1>Company profiles</h1><p>Organize each bank or company and manage all its EMIs together.</p></div><div className="portfolio-actions"><button className="button button-secondary" onClick={onAddCompany}><Plus size={17} /> Add company</button><button className="button button-primary" onClick={() => onAdd()} disabled={!companies.length}><Plus size={18} /> Add new EMI</button></div></div>
    {loans.length > 0 && <section className="surface monthly-due-card">
      <div className="monthly-due-header">
        <div className="monthly-due-title"><span className="monthly-due-icon"><CircleDollarSign size={20} /></span><div><h2>Monthly EMI dues</h2><p>Unpaid installments for {monthTitle}</p></div></div>
        <label className="month-filter">Filter by month<input type="month" value={dueMonth} onChange={event => setDueMonth(event.target.value)} aria-label="Filter EMIs by month" /></label>
      </div>
      <div className="monthly-due-summary">
        <div><span>Total amount to pay</span><strong>{formatCurrency(monthlyTotal)}</strong></div>
        <div><span>Unpaid installments</span><strong>{monthlyDues.length}</strong></div>
      </div>
      {monthlyDues.length ? <div className="monthly-due-list">{monthlyDues.map(installment => {
        const status = getInstallmentStatus(installment)
        return <div className="monthly-due-item" key={installment.id}>
          <div className="monthly-due-loan"><strong>{installment.loan.name}</strong><span>Installment {installment.number} · due {formatDate(installment.dueDate)} · <i className={`status-text status-${status.toLowerCase()}`}>{status}</i></span></div>
          <strong className="monthly-due-amount">{formatCurrency(installment.amount)}</strong>
          <button className="button button-small button-primary" onClick={() => onPay(installment.loan, installment)}>Pay EMI</button>
        </div>
      })}</div> : <p className="monthly-due-empty">No unpaid EMIs due in {monthTitle}.</p>}
    </section>}
    {companies.length === 0 && <div className="surface page-empty"><div className="empty-illustration"><Building2 size={28} /></div><h2>Create your first company profile</h2><p>Add a bank or company profile before adding its EMIs.</p><button className="button button-primary" onClick={onAddCompany}><Plus size={17} /> Add company profile</button></div>}
    <div className="company-groups">{groups.map(({ company, loans: companyLoans }) => <section className="company-profile-group" key={company.id}>
      <header className="company-profile-heading"><span className="company-profile-icon"><Building2 size={20} /></span><div className="company-profile-title"><h2>{company.name}</h2><span>{companyLoans.length} EMI {companyLoans.length === 1 ? 'loan' : 'loans'} · {formatCurrency(companyLoans.reduce((sum, loan) => sum + Number(loan.emiAmount), 0))} monthly</span></div><div className="company-profile-actions"><button className="button button-small button-primary" onClick={() => onAdd(company.id)}><Plus size={14} /> Add EMI</button><button className="icon-button" title={`Edit ${company.name} profile`} aria-label={`Edit ${company.name} profile`} onClick={() => onEditCompany(company)}><Pencil size={16} /></button><button className="icon-button danger-hover" title={`Delete ${company.name} profile`} aria-label={`Delete ${company.name} profile`} onClick={() => onDeleteCompany(company)}><Trash2 size={16} /></button></div></header>
      {companyLoans.length ? <div className="loan-list">{companyLoans.map(renderLoan)}</div> : <div className="company-empty">No EMIs linked yet. <button onClick={() => onAdd(company.id)}>Add the first EMI</button></div>}
    </section>)}
    {unassigned.length > 0 && <section className="company-profile-group unassigned-group"><header className="company-profile-heading"><span className="company-profile-icon"><CreditCard size={20} /></span><div className="company-profile-title"><h2>Unassigned EMIs</h2><span>Edit an EMI to link it to a company profile.</span></div></header><div className="loan-list">{unassigned.map(renderLoan)}</div></section>}
    </div>
  </div>
}
