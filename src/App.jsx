import { useEffect, useMemo, useState } from 'react'
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, Bell, CreditCard, LayoutDashboard, Moon, Plus, Search, Settings as SettingsIcon, Sun, Wallet } from 'lucide-react'
import Dashboard from './pages/Dashboard.jsx'
import Loans from './pages/Loans.jsx'
import Payments from './pages/Payments.jsx'
import Settings from './pages/Settings.jsx'
import LoanForm from './components/LoanForm.jsx'
import CompanyForm from './components/CompanyForm.jsx'
import PaymentForm from './components/PaymentForm.jsx'
import AppLockScreen from './components/AppLockScreen.jsx'
import { linkLoansToCompanies } from './utils/companies.js'
import { summarize } from './utils/emi.js'
import { loadAppLock, loadCompanies, loadLoans, loadPayments, loadTheme, removeAppLock, saveAppLock, saveCompanies, saveLoans, savePayments, saveTheme } from './utils/storage.js'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/loans', label: 'EMI List', icon: CreditCard },
  { to: '/payments', label: 'Payments', icon: Wallet },
  { to: '/settings', label: 'Settings', icon: SettingsIcon }
]

function demoData() {
  const today = new Date()
  const dateValue = (offset, day = today.getDate()) => {
    const date = new Date(today.getFullYear(), today.getMonth() + offset, 1)
    const validDay = Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate())
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(validDay).padStart(2, '0')}`
  }
  const loans = [
    { id: crypto.randomUUID(), name: 'Home sweet home', lender: 'HDFC Bank', totalAmount: 4200000, emiAmount: 38500, installmentsCount: 240, firstDueDate: dateValue(-10, 5), notes: 'Home loan' },
    { id: crypto.randomUUID(), name: 'City ride', lender: 'Axis Bank', totalAmount: 780000, emiAmount: 16200, installmentsCount: 48, firstDueDate: dateValue(-4, 18), notes: 'Car loan' }
  ]
  let payments = []
  loans.forEach((loan, loanIndex) => {
    const start = new Date(`${loan.firstDueDate}T00:00:00`)
    loan.installments = Array.from({ length: loan.installmentsCount }, (_, index) => {
      const month = start.getMonth() + index
      const date = new Date(start.getFullYear() + Math.floor(month / 12), ((month % 12) + 12) % 12, Math.min(start.getDate(), new Date(start.getFullYear() + Math.floor(month / 12), ((month % 12) + 12) % 12 + 1, 0).getDate()))
      let dueDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      if (loanIndex === 0 && index >= 7) {
        const reminderDate = new Date(today.getFullYear(), today.getMonth() + (index - 7), 30)
        reminderDate.setDate(Math.min(30, new Date(reminderDate.getFullYear(), reminderDate.getMonth() + 1, 0).getDate()))
        dueDate = `${reminderDate.getFullYear()}-${String(reminderDate.getMonth() + 1).padStart(2, '0')}-${String(reminderDate.getDate()).padStart(2, '0')}`
      }
      const installment = { id: crypto.randomUUID(), number: index + 1, dueDate, amount: loan.emiAmount, paymentId: null }
      if (index < (loanIndex ? 4 : 7)) {
        const paidDate = `${dueDate.slice(0, 7)}-${String(Math.max(1, Number(dueDate.slice(8)) - 2)).padStart(2, '0')}`
        const payment = { id: crypto.randomUUID(), installmentId: installment.id, loanId: loan.id, loanName: loan.name, installmentNumber: index + 1, amount: loan.emiAmount, dueDate, paymentDate: paidDate, method: index % 2 ? 'UPI' : 'Google Pay', reference: '', notes: '' }
        installment.paymentId = payment.id
        payments.push(payment)
      }
      return installment
    })
  })
  return { loans, payments }
}

export default function App() {
  const [initialData] = useState(() => {
    const storedLoans = loadLoans()
    const data = storedLoans.length
      ? { loans: storedLoans, payments: loadPayments(), companies: loadCompanies() }
      : { ...demoData(), companies: loadCompanies() }
    return { ...data, ...linkLoansToCompanies(data.loans, data.companies) }
  })
  const [loans, setLoans] = useState(initialData.loans)
  const [payments, setPayments] = useState(initialData.payments)
  const [companies, setCompanies] = useState(initialData.companies)
  const [theme, setTheme] = useState(loadTheme)
  const [appLockState, setAppLockState] = useState(() => {
    try {
      const record = loadAppLock()
      return { record, unlocked: !record, error: '' }
    } catch (issue) {
      return {
        record: null,
        unlocked: false,
        error: issue instanceof Error ? issue.message : 'Could not load saved app lock settings.'
      }
    }
  })
  const [loanModal, setLoanModal] = useState(null)
  const [companyModal, setCompanyModal] = useState(null)
  const [paymentTarget, setPaymentTarget] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()
  const summary = useMemo(() => summarize(loans, payments), [loans, payments])
  const remindersCount = summary.dueSoon.length

  useEffect(() => { saveLoans(loans) }, [loans])
  useEffect(() => { savePayments(payments) }, [payments])
  useEffect(() => { saveCompanies(companies) }, [companies])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    saveTheme(theme)
  }, [theme])
  useEffect(() => {
    const timer = window.setInterval(() => {
      setLoans(current => [...current])
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  function saveLoan(next) {
    const exists = loans.some(item => item.id === next.id)
    setLoans(exists ? loans.map(item => item.id === next.id ? next : item) : [next, ...loans])
    setLoanModal(null)
  }
  function saveCompany(next) {
    const exists = companies.some(item => item.id === next.id)
    setCompanies(exists ? companies.map(item => item.id === next.id ? next : item) : [next, ...companies])
    if (exists) setLoans(items => items.map(loan => loan.companyId === next.id ? { ...loan, lender: next.name } : loan))
    setCompanyModal(null)
  }
  function deleteCompany(company) {
    if (!window.confirm(`Delete the "${company.name}" profile? Its EMI records and payment history will be kept, but the loans will need a new company profile.`)) return
    setCompanies(items => items.filter(item => item.id !== company.id))
    setLoans(items => items.map(loan => loan.companyId === company.id ? { ...loan, companyId: null } : loan))
  }
  function deleteLoan(loan) {
    if (!window.confirm(`Delete "${loan.name}" and its payment history? This cannot be undone.`)) return
    const paymentIds = new Set(loan.installments.map(item => item.paymentId).filter(Boolean))
    setPayments(items => items.filter(item => !paymentIds.has(item.id)))
    setLoans(items => items.filter(item => item.id !== loan.id))
  }
  function recordPayment(payment) {
    const loan = loans.find(item => item.id === payment.loanId)
    const installment = loan?.installments.find(item => item.id === payment.installmentId)
    if (!loan || !installment || installment.paymentId || payments.some(item => item.installmentId === payment.installmentId)) {
      window.alert('This installment has already been paid or no longer exists.')
      setPaymentTarget(null)
      return
    }
    setPayments(items => [payment, ...items])
    setLoans(items => items.map(item => item.id === loan.id ? {
      ...item, installments: item.installments.map(entry => entry.id === installment.id ? { ...entry, paymentId: payment.id } : entry)
    } : item))
    setPaymentTarget(null)
  }
  function correctPayment(payment) {
    if (!window.confirm(`Correct this payment for ${payment.loanName} — installment ${payment.installmentNumber}? The payment record will be removed and the installment marked unpaid.`)) return
    setPayments(items => items.filter(item => item.id !== payment.id))
    setLoans(items => items.map(loan => ({
      ...loan, installments: loan.installments.map(item => item.paymentId === payment.id ? { ...item, paymentId: null } : item)
    })))
  }
  function importData(data) {
    const linked = linkLoansToCompanies(data.loans, data.companies || [])
    setCompanies(linked.companies)
    setLoans(linked.loans)
    setPayments(data.payments)
  }
  function loadDemo() {
    const data = demoData()
    const linked = linkLoansToCompanies(data.loans)
    setCompanies(linked.companies)
    setLoans(linked.loans)
    setPayments(data.payments)
  }
  function clearProfileData() {
    setCompanies([])
    setLoans([])
    setPayments([])
  }
  function enableAppLock(record) {
    saveAppLock(record)
    setAppLockState({ record, unlocked: true, error: '' })
  }
  function disableAppLock() {
    removeAppLock()
    setAppLockState({ record: null, unlocked: true, error: '' })
  }

  if (appLockState.error) return <AppLockScreen loadError={appLockState.error} />
  if (appLockState.record && !appLockState.unlocked) {
    return <AppLockScreen record={appLockState.record} onUnlock={() => setAppLockState(state => ({ ...state, unlocked: true }))} />
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <NavLink to="/" className="brand"><span className="brand-mark"><BarChart3 size={20} strokeWidth={2.5} /></span><span>EMI Manager<small>Plan · Pay · Relax</small></span></NavLink>
      <span className="nav-caption">WORKSPACE</span>
      <nav className="side-nav">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={19} /><span>{label}</span>{label === 'Dashboard' && remindersCount > 0 && <i className="nav-dot" />}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-tip"><span className="tip-icon">✦</span><strong>Stay on top of it</strong><p>Track your EMIs and make every payment count.</p><button onClick={() => setLoanModal({})}>Add an EMI <Plus size={14} /></button></div><div className="sidebar-profile"><span className="avatar">E</span><span><strong>Your workspace</strong><small>Personal account</small></span><button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label="Toggle theme">{theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}</button></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="mobile-brand"><span className="brand-mark"><BarChart3 size={18} /></span><strong>{location.pathname === '/' ? 'EMI Manager' : links.find(item => item.to === location.pathname)?.label || 'EMI Manager'}</strong></div><label className="top-search"><Search size={18} /><input aria-label="Search loans or EMI" placeholder="Search Loan or EMI..." onKeyDown={event => { if (event.key === 'Enter') navigate('/loans') }} /></label><div className="topbar-actions"><span className="today-label">{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span><button className="icon-button notification-button" onClick={() => navigate('/loans')} aria-label={`${remindersCount} upcoming EMI reminders`}><Bell size={19} />{remindersCount > 0 && <span className="notification-count">{remindersCount}</span>}</button><button className="top-profile"><span className="avatar">R</span><strong>Rahul</strong><span>⌄</span></button><button className="top-theme-toggle icon-button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label="Toggle theme">{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button></div></header>
      <Routes>
        <Route path="/" element={<Dashboard loans={loans} payments={payments} onPay={(loan, installment) => setPaymentTarget({ loan, installment })} onAdd={() => setLoanModal({})} onEdit={loan => setLoanModal(loan)} onDelete={deleteLoan} />} />
        <Route path="/loans" element={<Loans loans={loans} payments={payments} companies={companies} onAdd={companyId => setLoanModal(companyId ? { companyId } : {})} onEdit={loan => setLoanModal(loan)} onDelete={deleteLoan} onPay={(loan, installment) => setPaymentTarget({ loan, installment })} onAddCompany={() => setCompanyModal({})} onEditCompany={company => setCompanyModal(company)} onDeleteCompany={deleteCompany} />} />
        <Route path="/payments" element={<Payments loans={loans} payments={payments} onCorrect={correctPayment} />} />
        <Route path="/settings" element={<Settings theme={theme} onTheme={setTheme} loans={loans} payments={payments} companies={companies} onImport={importData} onDemo={loadDemo} onClearData={clearProfileData} appLock={appLockState.record} onSetAppLock={enableAppLock} onRemoveAppLock={disableAppLock} />} />
        <Route path="*" element={<Dashboard loans={loans} payments={payments} onPay={(loan, installment) => setPaymentTarget({ loan, installment })} onAdd={() => setLoanModal({})} />} />
      </Routes>
    </main>
    <nav className="mobile-nav" aria-label="Main navigation">
      {links.slice(0, 2).map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}><span className="mobile-nav-icon"><Icon size={20} /></span><span>{label}</span></NavLink>)}
      <button className="mobile-nav-add" type="button" onClick={() => setLoanModal({})} aria-label="Add EMI"><span><Plus size={20} /></span><small>Add EMI</small></button>
      {links.slice(2).map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}><span className="mobile-nav-icon"><Icon size={20} /></span><span>{label}</span></NavLink>)}
    </nav>
    {loanModal && <LoanForm loan={loanModal.id ? loanModal : null} loans={loans} companies={companies} initialCompanyId={loanModal.companyId} onSave={saveLoan} onAddCompany={() => { setLoanModal(null); setCompanyModal({}) }} onClose={() => setLoanModal(null)} />}
    {companyModal && <CompanyForm company={companyModal.id ? companyModal : null} companies={companies} onSave={saveCompany} onClose={() => setCompanyModal(null)} />}
    {paymentTarget && <PaymentForm loan={paymentTarget.loan} installment={paymentTarget.installment} onConfirm={recordPayment} onClose={() => setPaymentTarget(null)} />}
  </div>
}
