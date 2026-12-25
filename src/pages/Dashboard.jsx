import { ArrowUpRight, CalendarDays, Check, CircleDollarSign, Clock3, CreditCard, Download, Eye, Home, Pencil, Plus, Trash2, TrendingUp, Wallet } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { daysUntil, formatCurrency, formatDate, getInstallmentStatus, summarize } from '../utils/emi.js'
import { exportExcelReport } from '../utils/excel.js'

function MetricCard({ icon: Icon, label, value, detail, tone = 'blue', onClick }) {
  return <article
    className={`metric-card ${onClick ? 'metric-card-clickable' : ''}`}
    onClick={onClick}
    onKeyDown={event => {
      if (onClick && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        onClick()
      }
    }}
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
  ><span className="metric-live-dot" /><div className={`metric-icon ${tone}`}><Icon size={19} /></div><p>{label}</p><strong>{value}</strong><span>{detail}</span></article>
}

export default function Dashboard({ loans, payments, onPay, onAdd, onEdit, onDelete }) {
  const navigate = useNavigate()
  const summary = summarize(loans, payments)
  const paymentMap = summary.paymentMap
  const nextDues = summary.installments.filter(item => !item.paymentId)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4)
  const monthly = Array.from({ length: 6 }, (_, offset) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - (5 - offset))
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    return {
      label: date.toLocaleDateString('en-IN', { month: 'short' }),
      total: payments.filter(payment => payment.paymentDate.startsWith(key))
        .reduce((sum, payment) => sum + Number(payment.amount), 0)
    }
  })
  const max = Math.max(...monthly.map(item => item.total), 1)
  const reminders = summary.dueSoon.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 2)
  const recentPayments = [...payments].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)).slice(0, 3)
  const firstReminderDays = reminders.length ? daysUntil(reminders[0].dueDate) : null

  function downloadReport() {
    const loanRows = loans.map(loan => {
      const paidCount = loan.installments.filter(item => item.paymentId).length
      const next = loan.installments.find(item => !item.paymentId)
      return [
        loan.name,
        loan.lender || '',
        loan.totalAmount,
        loan.emiAmount,
        paidCount,
        loan.installments.length,
        next ? formatDate(next.dueDate) : 'Completed',
        next ? next.amount : 0
      ]
    })
    const paymentRows = payments
      .slice()
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
      .map(payment => {
        const loan = loans.find(item => item.id === payment.loanId)
        const installment = loan?.installments.find(item => item.id === payment.installmentId)
        return [
          loan?.name || payment.loanName,
          installment?.number ?? payment.installmentNumber,
          payment.amount,
          formatDate(payment.paymentDate),
          formatDate(payment.dueDate),
          payment.method,
          payment.reference || '',
          payment.notes || ''
        ]
      })

    exportExcelReport(`emiwise-report-${new Date().toISOString().slice(0, 10)}.xls`, {
      title: 'EMI Management Report',
      sections: [
        {
          title: 'Report Summary',
          headers: ['Metric', 'Value'],
          widths: [220, 140],
          numberColumns: [1],
          rows: [
            ['Total loan amount', loanRows.length ? summary.totalLoan : 0],
            ['Monthly commitment', summary.monthlyCommitment],
            ['Pending amount', summary.remaining],
            ['Total amount paid', summary.totalPaid],
            ['Pending / overdue EMIs', summary.pendingOverdueCount],
            ['Advance paid', summary.advanceCount],
            ['Loan completion', `${summary.completion}%`]
          ]
        },
        {
          title: 'Loan Portfolio',
          headers: ['Loan name', 'Bank / lender', 'Total amount', 'Monthly EMI', 'Paid installments', 'Total installments', 'Next due', 'Next EMI amount'],
          widths: [160, 130, 110, 110, 100, 100, 100, 110],
          numberColumns: [2, 3, 4, 5, 7],
          rows: loanRows
        },
        {
          title: 'Payment History',
          headers: ['Loan name', 'Installment', 'Amount', 'Payment date', 'Due date', 'Method', 'Reference', 'Notes'],
          widths: [160, 80, 100, 100, 100, 110, 120, 180],
          numberColumns: [1, 2],
          rows: paymentRows
        }
      ]
    })
  }

  return (
    <div className="page-content">
      <section className="hero-banner"><div><h1>EMI Manager</h1><p>Track your EMIs, get reminders and never miss a payment!</p></div><div className="hero-actions"><button className="hero-report-button" type="button" title="Download report" aria-label="Download report" onClick={downloadReport}><Download size={18} /></button><div className="hero-calendar"><CalendarDays size={42} /><span>✓</span></div></div></section>
      <section
        className={`reminder-strip dashboard-clickable ${reminders.length ? 'has-reminder' : 'no-reminder-soon'}`}
        role="button"
        tabIndex={0}
        onClick={() => navigate('/loans')}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            navigate('/loans')
          }
        }}
      >
        <span className="reminder-strip-icon">{reminders.length ? <Clock3 size={18} /> : <Check size={18} />}</span>
        <div className="reminder-strip-copy"><strong>EMI Reminder</strong>{reminders.length ?
          <><b>{reminders[0].loan.name}</b><span>{formatCurrency(reminders[0].amount)} · Due: {formatDate(reminders[0].dueDate)}</span></> :
          <><b>No upcoming EMIs due in the next 5 days.</b><span>You’ll see a reminder here when an EMI is coming up.</span></>}
        </div>
        {reminders.length ? <div className="reminder-strip-actions"><span className="reminder-strip-days">{firstReminderDays === 0 ? 'Due today' : `${firstReminderDays} ${firstReminderDays === 1 ? 'day' : 'days'} left`}</span><button className="reminder-strip-pay" aria-label={`Pay ${reminders[0].loan.name} EMI`} onClick={event => { event.stopPropagation(); onPay(reminders[0].loan, reminders[0]) }}>Pay now →</button></div> : <span className="reminder-strip-check"><Check size={25} /></span>}
      </section>
      <section className="metrics-grid">
        <MetricCard icon={CircleDollarSign} label="Total loan amount" value={formatCurrency(summary.totalLoan)} detail={`${loans.length} active ${loans.length === 1 ? 'loan' : 'loans'}`} onClick={() => navigate('/loans')} />
        <MetricCard icon={CreditCard} label="Monthly commitment" value={formatCurrency(summary.monthlyCommitment)} detail="Across all active loans" tone="violet" onClick={() => navigate('/loans')} />
        <MetricCard icon={Wallet} label="Pending amount" value={formatCurrency(summary.remaining)} detail="Due payments" tone="orange" onClick={() => navigate('/loans')} />
        <MetricCard icon={Check} label="Total amount paid" value={formatCurrency(summary.totalPaid)} detail={`${summary.completion}% of loan amount`} tone="green" onClick={() => navigate('/payments')} />
        <MetricCard icon={Clock3} label="Pending EMI" value={summary.pendingOverdueCount} detail="Needs attention" tone="rose" onClick={() => navigate('/loans')} />
        <MetricCard icon={CalendarDays} label="Next 5 days" value={`${summary.dueSoon.length} Alert${summary.dueSoon.length === 1 ? '' : 's'}`} detail={summary.dueSoon.length ? formatCurrency(summary.dueSoon.reduce((sum, item) => sum + item.amount, 0)) : 'Nothing due soon'} tone="violet" onClick={() => navigate('/loans')} />
        <MetricCard icon={TrendingUp} label="Advance paid" value={summary.advanceCount} detail="Paid ahead of schedule" tone="blue" onClick={() => navigate('/payments')} />
        <article className="metric-card completion-card metric-card-clickable" onClick={() => navigate('/loans')} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); navigate('/loans') } }} role="button" tabIndex={0}><span className="metric-live-dot" /><div className="completion-head"><div className="metric-icon violet"><ArrowUpRight size={19} /></div><span>{summary.completion}%</span></div><p>Loan completion</p><div className="progress-track"><span style={{ width: `${summary.completion}%` }} /></div><small>Based on total paid vs. loan amount</small></article>
      </section>

      <section className="dashboard-lower">
        <article
          className="surface chart-card dashboard-clickable"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/payments')}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              navigate('/payments')
            }
          }}
        >
          <div className="section-heading"><div><h2>Payment activity</h2><p>Payments recorded over the last 6 months</p></div><span className="chart-legend"><i /> Paid</span></div>
          <div className="chart-area" role="img" aria-label="Monthly payment activity chart">
            <div className="chart-y-labels"><span>₹{Math.round(max / 1000)}k</span><span>₹{Math.round(max / 2000)}k</span><span>₹0</span></div>
            <div className="bars">{monthly.map(item => <div className="bar-column" key={item.label}><div className="bar-holder"><span className="bar-value" style={{ height: `${item.total ? Math.max(6, (item.total / max) * 100) : 2}%` }} title={formatCurrency(item.total)} /></div><small>{item.label}</small></div>)}</div>
          </div>
        </article>
      </section>
      <section className="dashboard-lists">
        <article
          className="surface list-card dashboard-clickable"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/loans')}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              navigate('/loans')
            }
          }}
        >
          <div className="section-heading"><div><h2><CalendarDays size={17} /> Upcoming EMI</h2></div><Link className="text-link" to="/loans">View All →</Link></div>
          {nextDues.length === 0 ? <div className="mini-empty"><span className="empty-icon"><Check size={20} /></span><strong>All caught up!</strong><p>No unpaid installments to show.</p></div> :
            <div className="upcoming-list">{nextDues.slice(0, 3).map(item => {
              const status = getInstallmentStatus(item, undefined, paymentMap.get(item.paymentId))
              return <div className="upcoming-item" key={item.id}><div className="due-date-icon"><Home size={17} /></div><div className="upcoming-info"><strong>{item.loan.name}</strong><span>{formatCurrency(item.amount)} · {formatDate(item.dueDate)}</span></div><span className={`upcoming-badge status-${status.toLowerCase()}`}>{daysUntil(item.dueDate) >= 0 && daysUntil(item.dueDate) <= 5 ? `${daysUntil(item.dueDate)} Days` : status === 'Overdue' ? 'Overdue' : 'Next Month'}</span><button className="pay-quick" onClick={event => { event.stopPropagation(); onPay(item.loan, item) }} aria-label={`Pay installment ${item.number}`}>Pay</button></div>
            })}</div>}
        </article>
        <article
          className="surface list-card history-card dashboard-clickable"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/payments')}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              navigate('/payments')
            }
          }}
        >
          <div className="section-heading"><div><h2><Check size={17} /> Payment History</h2></div><Link className="text-link" to="/payments">View All →</Link></div>
          {recentPayments.length ? <div className="recent-payment-list">{recentPayments.map(payment => <div className="recent-payment" key={payment.id}><span className="recent-payment-icon">{payment.method.toLowerCase().includes('upi') ? 'UPI' : '₹'}</span><div><strong>{formatCurrency(payment.amount)} · {formatDate(payment.paymentDate)}</strong><small>{loans.find(loan => loan.id === payment.loanId)?.name || payment.loanName}</small></div><b>Success</b></div>)}</div> : <div className="mini-empty recent-empty"><strong>No payments yet</strong><p>Recorded payments will show here.</p></div>}
        </article>
      </section>
      {loans.length > 0 && <section
        className="surface loans-preview dashboard-clickable"
        role="button"
        tabIndex={0}
        onClick={() => navigate('/loans')}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            navigate('/loans')
          }
        }}
      >
        <div className="section-heading"><div><h2><Wallet size={17} /> Your EMI Loans</h2></div><Link className="manage-all" to="/loans">Manage All →</Link></div>
        <div className="loans-table-wrap"><table className="loans-table"><thead><tr><th>Loan Name</th><th>Bank/Lender</th><th>Total Amount</th><th>Monthly EMI</th><th>Next Due</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {loans.slice(0, 4).map(loan => {
            const next = loan.installments.find(item => !item.paymentId)
            const status = next ? getInstallmentStatus(next) : 'Success'
            return <tr key={loan.id} className="loans-preview-row" onClick={() => navigate('/loans')}><td><span className="table-loan-name"><span><Home size={16} /></span>{loan.name}</span></td><td>{loan.lender}</td><td>{formatCurrency(loan.totalAmount)}</td><td>{formatCurrency(loan.emiAmount)}</td><td>{next ? formatDate(next.dueDate) : 'Completed'}</td><td><span className={`table-status status-${status.toLowerCase()}`}>{status}</span></td><td><span className="table-actions"><button aria-label={`View ${loan.name}`} onClick={event => { event.stopPropagation(); navigate('/loans') }}><Eye size={15} /></button>{onEdit && <button aria-label={`Edit ${loan.name}`} onClick={event => { event.stopPropagation(); onEdit(loan) }}><Pencil size={15} /></button>}{onDelete && <button className="table-delete" aria-label={`Delete ${loan.name}`} onClick={event => { event.stopPropagation(); onDelete(loan) }}><Trash2 size={15} /></button>}</span></td></tr>
          })}
        </tbody></table></div>
      </section>}
      {loans.length === 0 && <section
        className="welcome-empty dashboard-clickable"
        role="button"
        tabIndex={0}
        onClick={onAdd}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onAdd()
          }
        }}
      ><div className="empty-illustration"><Wallet size={27} /></div><div><strong>Your EMI journey starts here</strong><p>Add a loan to build a clear picture of your payments.</p></div><button className="button button-primary" onClick={event => { event.stopPropagation(); onAdd() }}><Plus size={17} /> Add your first EMI</button></section>}
    </div>
  )
}
