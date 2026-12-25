import { useMemo, useState } from 'react'
import { Building2, CalendarDays, ChevronDown, ChevronUp, CreditCard, Pencil, Plus, Trash2 } from 'lucide-react'
import { formatCurrency, formatDate, getInstallmentStatus, summarize } from '../utils/emi.js'

function LoanCard({ loan, paymentMap, onEdit, onDelete, onPay, expanded, onToggle }) {
  const paidCount = loan.installments.filter(item => item.paymentId).length
  const next = loan.installments.find(item => !item.paymentId)
  return <article className="surface loan-card" key={loan.id}>
    <div className="loan-card-top"><div className="lender-mark">{(loan.lender || 'E').trim().slice(0, 1).toUpperCase()}</div><div className="loan-title"><h2>{loan.name}</h2><span>{loan.lender || 'Company profile not assigned'}</span></div><div className="loan-actions"><button className="icon-button" title="Edit loan" onClick={() => onEdit(loan)}><Pencil size={17} /></button><button className="icon-button danger-hover" title="Delete loan" onClick={() => onDelete(loan)}><Trash2 size={17} /></button></div></div>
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
  const paymentMap = useMemo(() => summarize(loans, payments).paymentMap, [loans, payments])
  const groups = companies.map(company => ({
    company,
    loans: loans.filter(loan => loan.companyId === company.id)
  }))
  const unassigned = loans.filter(loan => !companies.some(company => company.id === loan.companyId))
  const renderLoan = loan => <LoanCard key={loan.id} loan={loan} paymentMap={paymentMap} onEdit={onEdit} onDelete={onDelete} onPay={onPay} expanded={expanded === loan.id} onToggle={() => setExpanded(expanded === loan.id ? '' : loan.id)} />

  return <div className="page-content">
    <div className="welcome-row portfolio-welcome-row"><div><span className="eyebrow">YOUR LOAN PORTFOLIO</span><h1>Company profiles</h1><p>Organize each bank or company and manage all its EMIs together.</p></div><div className="portfolio-actions"><button className="button button-secondary" onClick={onAddCompany}><Plus size={17} /> Add company</button><button className="button button-primary" onClick={() => onAdd()} disabled={!companies.length}><Plus size={18} /> Add new EMI</button></div></div>
    {companies.length === 0 && <div className="surface page-empty"><div className="empty-illustration"><Building2 size={28} /></div><h2>Create your first company profile</h2><p>Add a bank or company profile before adding its EMIs.</p><button className="button button-primary" onClick={onAddCompany}><Plus size={17} /> Add company profile</button></div>}
    <div className="company-groups">{groups.map(({ company, loans: companyLoans }) => <section className="company-profile-group" key={company.id}>
      <header className="company-profile-heading"><span className="company-profile-icon"><Building2 size={20} /></span><div className="company-profile-title"><h2>{company.name}</h2><span>{companyLoans.length} EMI {companyLoans.length === 1 ? 'loan' : 'loans'} · {formatCurrency(companyLoans.reduce((sum, loan) => sum + Number(loan.emiAmount), 0))} monthly</span></div><div className="company-profile-actions"><button className="button button-small button-primary" onClick={() => onAdd(company.id)}><Plus size={14} /> Add EMI</button><button className="icon-button" title={`Edit ${company.name} profile`} onClick={() => onEditCompany(company)}><Pencil size={16} /></button><button className="icon-button danger-hover" title={`Delete ${company.name} profile`} onClick={() => onDeleteCompany(company)}><Trash2 size={16} /></button></div></header>
      {companyLoans.length ? <div className="loan-list">{companyLoans.map(renderLoan)}</div> : <div className="company-empty">No EMIs linked yet. <button onClick={() => onAdd(company.id)}>Add the first EMI</button></div>}
    </section>)}
    {unassigned.length > 0 && <section className="company-profile-group unassigned-group"><header className="company-profile-heading"><span className="company-profile-icon"><CreditCard size={20} /></span><div className="company-profile-title"><h2>Unassigned EMIs</h2><span>Edit an EMI to link it to a company profile.</span></div></header><div className="loan-list">{unassigned.map(renderLoan)}</div></section>}
    </div>
  </div>
}
