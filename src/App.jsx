import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarClock,
  CreditCard,
  Home,
  Plus,
  User,
  Wallet
} from 'lucide-react'
import Dashboard from './pages/Dashboard.jsx'
import Loans from './pages/Loans.jsx'
import Payments from './pages/Payments.jsx'
import Analytics from './pages/Analytics.jsx'
import Settings from './pages/Settings.jsx'
import LoanForm from './components/LoanForm.jsx'
import CompanyForm from './components/CompanyForm.jsx'
import PaymentForm from './components/PaymentForm.jsx'
import LoanDetailsSheet from './components/LoanDetailsSheet.jsx'
import AppLockScreen from './components/AppLockScreen.jsx'
import ConfirmDialog from './components/ConfirmDialog.jsx'
import Toast from './components/Toast.jsx'
import Modal from './components/Modal.jsx'
import { Avatar, EmptyState, StatusBadge, ThemeSwitcher } from './components/UI.jsx'
import { linkLoansToCompanies } from './utils/companies.js'
import {
  clearAllStorageData,
  loadAppLock,
  loadCompanies,
  loadLoans,
  loadNotifications,
  loadPayments,
  loadProfile,
  loadTheme,
  removeAppLock,
  saveAppLock,
  saveCompanies,
  saveLoans,
  saveNotifications,
  savePayments,
  saveProfile,
  saveTheme
} from './utils/storage.js'
import { daysUntil, formatCurrency, formatShortDate, summarize } from './utils/emi.js'

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/loans', label: 'My Loans', icon: CreditCard },
  { to: '/payments', label: 'Payments', icon: Wallet },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: User }
]

export default function App() {
  const [initialData] = useState(() => {
    const rawLoans = loadLoans()
    const rawPayments = loadPayments()
    const rawCompanies = loadCompanies()
    const linked = linkLoansToCompanies(rawLoans, rawCompanies)
    return { loans: linked.loans, payments: rawPayments, companies: linked.companies }
  })

  const [loans, setLoans] = useState(initialData.loans)
  const [payments, setPayments] = useState(initialData.payments)
  const [companies, setCompanies] = useState(initialData.companies)
  const [profile, setProfile] = useState(loadProfile)
  const [notifications, setNotifications] = useState(loadNotifications)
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
  const [detailLoanId, setDetailLoanId] = useState(null)
  const [notifOpen, setNotifOpen] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState(null)
  const [toast, setToast] = useState(null)
  const [recentlyPaidId, setRecentlyPaidId] = useState(null)
  const toastTimer = useRef(null)
  const recentPaidTimer = useRef(null)
  const location = useLocation()

  const reminderDays = notifications?.enabled === false ? 0 : (notifications?.daysBefore ?? 5)
  const summary = useMemo(() => summarize(loans, payments, undefined, reminderDays || 5), [loans, payments, reminderDays])
  const detailLoan = useMemo(() => loans.find(l => l.id === detailLoanId) || null, [loans, detailLoanId])

  const alertCount = useMemo(() => {
    let count = 0
    if (notifications?.enabled !== false) count += summary.dueSoon.length
    if (notifications?.overdueAlerts !== false) count += summary.overdueCount
    return count
  }, [notifications, summary.dueSoon.length, summary.overdueCount])

  useEffect(() => { saveLoans(loans) }, [loans])
  useEffect(() => { savePayments(payments) }, [payments])
  useEffect(() => { saveCompanies(companies) }, [companies])
  useEffect(() => { saveProfile(profile) }, [profile])
  useEffect(() => { saveNotifications(notifications) }, [notifications])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#09090B' : '#F5F5F7')
    saveTheme(theme)
  }, [theme])

  // Refresh due statuses once per minute while open
  useEffect(() => {
    const timer = window.setInterval(() => setLoans(curr => [...curr]), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  // Scroll to top smoothly on route switch
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  const notify = useCallback((message, tone = 'success') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 3000)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  function saveLoan(next) {
    // Auto-create/link lender profile seamlessly
    let companyId = next.companyId
    const lenderName = (next.lender || '').trim()
    if (lenderName) {
      const existingCompany = companies.find(
        c => c.id === companyId || c.name.trim().toLowerCase() === lenderName.toLowerCase()
      )
      if (existingCompany) {
        companyId = existingCompany.id
      } else {
        const newCompany = { id: crypto.randomUUID(), name: lenderName }
        setCompanies(curr => [newCompany, ...curr])
        companyId = newCompany.id
      }
    }
    const normalized = { ...next, companyId, lender: lenderName }
    const exists = loans.some(item => item.id === normalized.id)
    setLoans(curr => exists ? curr.map(item => item.id === normalized.id ? normalized : item) : [normalized, ...curr])
    setLoanModal(null)
    notify(exists ? 'Loan updated' : 'Loan added to your portfolio')
  }

  function saveCompany(next) {
    const exists = companies.some(item => item.id === next.id)
    setCompanies(curr => exists ? curr.map(item => item.id === next.id ? next : item) : [next, ...curr])
    if (exists) {
      setLoans(items => items.map(loan => loan.companyId === next.id ? { ...loan, lender: next.name } : loan))
    }
    setCompanyModal(null)
    notify(exists ? 'Lender updated' : 'Lender added')
  }

  function deleteCompany(company) {
    setConfirmDialog({
      title: `Delete "${company.name}"?`,
      message: 'Existing loans and payment history will be kept safely without a linked lender profile.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        setCompanies(items => items.filter(item => item.id !== company.id))
        setLoans(items => items.map(loan => loan.companyId === company.id ? { ...loan, companyId: null } : loan))
        notify('Lender profile removed', 'info')
      }
    })
  }

  function deleteLoan(loan) {
    setConfirmDialog({
      title: `Delete "${loan.name}"?`,
      message: 'This will permanently remove the loan and all associated payment records.',
      confirmLabel: 'Delete Loan',
      danger: true,
      onConfirm: () => {
        const instIds = new Set((loan.installments || []).map(i => i.id))
        setPayments(items => items.filter(item => item.loanId !== loan.id && !instIds.has(item.installmentId)))
        setLoans(items => items.filter(item => item.id !== loan.id))
        if (detailLoanId === loan.id) setDetailLoanId(null)
        notify('Loan deleted', 'info')
      }
    })
  }

  function toggleCloseLoan(loan) {
    const closing = loan.status !== 'closed'
    setConfirmDialog({
      title: closing ? `Close "${loan.name}"?` : `Reopen "${loan.name}"?`,
      message: closing
        ? 'This marks the loan as closed and removes future installments from your active monthly dues.'
        : 'This restores the loan to active tracking with its remaining installments.',
      confirmLabel: closing ? 'Close Loan' : 'Reopen',
      danger: false,
      onConfirm: () => {
        setLoans(items => items.map(item => item.id === loan.id
          ? { ...item, status: closing ? 'closed' : 'active', closedAt: closing ? new Date().toISOString().slice(0, 10) : null }
          : item
        ))
        notify(closing ? 'Loan marked as closed' : 'Loan reopened')
      }
    })
  }

  function recordPayment(paymentData) {
    const { completesInstallment, ...payment } = paymentData
    const loan = loans.find(item => item.id === payment.loanId)
    const installment = loan?.installments.find(item => item.id === payment.installmentId)
    if (!loan || !installment) {
      setPaymentTarget(null)
      notify('Installment not found', 'error')
      return
    }

    const existingPaid = payments
      .filter(p => p.installmentId === installment.id)
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    const newTotal = existingPaid + Number(payment.amount)
    const isFull = completesInstallment || newTotal >= (Number(installment.amount) || 0) - 0.01

    setPayments(items => [payment, ...items])
    setLoans(items => items.map(item => item.id === loan.id ? {
      ...item,
      installments: item.installments.map(entry =>
        entry.id === installment.id
          ? { ...entry, paymentId: isFull ? payment.id : null }
          : entry
      )
    } : item))
    setPaymentTarget(null)
    if (recentPaidTimer.current) window.clearTimeout(recentPaidTimer.current)
    setRecentlyPaidId(installment.id)
    recentPaidTimer.current = window.setTimeout(() => setRecentlyPaidId(null), 3200)
    notify(
      isFull
        ? (payment.paymentType === 'Advance' ? 'Advance payment recorded' : 'EMI marked as paid')
        : `Partial payment of ${formatCurrency(payment.amount)} saved`
    )
  }

  function correctPayment(payment) {
    setConfirmDialog({
      title: 'Undo this payment?',
      message: `Remove ${formatCurrency(payment.amount)} for ${payment.loanName} (EMI #${payment.installmentNumber}) and update the installment balance?`,
      confirmLabel: 'Undo Payment',
      danger: true,
      onConfirm: () => {
        const remainingForInst = payments.filter(
          p => p.installmentId === payment.installmentId && p.id !== payment.id
        )
        setPayments(items => items.filter(item => item.id !== payment.id))
        setLoans(items => items.map(loan => ({
          ...loan,
          installments: loan.installments.map(inst => {
            if (inst.id !== payment.installmentId) return inst
            const sumLeft = remainingForInst.reduce((s, p) => s + (Number(p.amount) || 0), 0)
            const stillFull = sumLeft >= (Number(inst.amount) || 0) - 0.01
            return { ...inst, paymentId: stillFull && remainingForInst.length ? remainingForInst[0].id : null }
          })
        })))
        notify('Payment undone & balance updated', 'info')
      }
    })
  }

  function importData(data) {
    const linked = linkLoansToCompanies(data.loans, data.companies || [])
    setCompanies(linked.companies)
    setLoans(linked.loans)
    setPayments(data.payments)
    if (data.profile) setProfile(prev => ({ ...prev, ...data.profile }))
    if (data.notifications) setNotifications(prev => ({ ...prev, ...data.notifications }))
  }

  function clearAllData() {
    setConfirmDialog({
      title: 'Clear all data?',
      message: 'This permanently deletes every loan, lender profile, and payment record stored on this device. This cannot be undone.',
      confirmLabel: 'Clear Everything',
      danger: true,
      onConfirm: () => {
        clearAllStorageData()
        setCompanies([])
        setLoans([])
        setPayments([])
        setDetailLoanId(null)
        notify('All data cleared', 'info')
      }
    })
  }

  function enableAppLock(record) {
    saveAppLock(record)
    setAppLockState({ record, unlocked: true, error: '' })
  }

  function disableAppLock() {
    removeAppLock()
    setAppLockState({ record: null, unlocked: true, error: '' })
  }

  function openPayModal(loan, installment, alreadyPaid = 0, initialMode = 'full') {
    setPaymentTarget({ loan, installment, alreadyPaid, initialMode })
  }

  if (appLockState.error) return <AppLockScreen loadError={appLockState.error} />
  if (appLockState.record && !appLockState.unlocked) {
    return (
      <AppLockScreen
        record={appLockState.record}
        onUnlock={() => setAppLockState(state => ({ ...state, unlocked: true }))}
      />
    )
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="app-shell">
      <div className="app-ambient" />

      {/* Desktop Frosted Glass Sidebar */}
      <aside className="desktop-sidebar">
        <NavLink to="/" className="flex items-center gap-3 px-2 mb-7 no-underline">
          <span
            className="w-10 h-10 rounded-[14px] flex items-center justify-center text-white font-bold text-[19px] shadow-md"
            style={{ background: 'linear-gradient(135deg, #6366F1, #4F46E5)' }}
          >
            ₹
          </span>
          <div className="min-w-0">
            <strong className="block text-[17px] font-bold tracking-tight leading-tight" style={{ color: 'var(--text)' }}>
              EMI Master
            </strong>
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              Personal Finance
            </span>
          </div>
        </NavLink>

        <nav className="space-y-1 flex-1" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => {
            const active = end ? location.pathname === '/' : location.pathname.startsWith(to) || (to === '/profile' && location.pathname.startsWith('/settings'))
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                className="relative flex items-center gap-3 px-3.5 py-2.5 rounded-[16px] text-[14px] font-semibold no-underline transition-colors"
                style={{ color: active ? 'var(--primary)' : 'var(--text-secondary)' }}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute inset-0 rounded-[16px]"
                    style={{ background: 'var(--primary-soft)' }}
                  />
                )}
                <Icon size={19} className="relative z-10" strokeWidth={active ? 2.3 : 1.9} />
                <span className="relative z-10">{label}</span>
                {label === 'Payments' && alertCount > 0 && (
                  <span
                    className="relative z-10 ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full"
                    style={{
                      background: summary.overdueCount > 0 ? 'var(--danger-soft)' : 'var(--warning-soft)',
                      color: summary.overdueCount > 0 ? 'var(--danger)' : 'var(--warning)'
                    }}
                  >
                    {alertCount}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setLoanModal({})}
            className="ios-btn ios-btn-primary w-full"
          >
            <Plus size={17} /> Add New Loan
          </motion.button>

          <div className="flex items-center justify-between gap-2 px-2 pt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar name={profile?.name} color={profile?.avatarColor} size={34} />
              <div className="min-w-0">
                <strong className="block text-[13px] truncate" style={{ color: 'var(--text)' }}>
                  {profile?.name?.trim() || 'Personal'}
                </strong>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>INR (₹)</span>
              </div>
            </div>
            <ThemeSwitcher theme={theme} onToggle={toggleTheme} compact />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-viewport">
        <div className="page-container">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <Routes location={location}>
                <Route
                  path="/"
                  element={
                    <Dashboard
                      loans={loans}
                      payments={payments}
                      profile={profile}
                      theme={theme}
                      onToggleTheme={toggleTheme}
                      reminderDays={reminderDays || 5}
                      onAddLoan={() => setLoanModal({})}
                      onPay={openPayModal}
                      onOpenNotifications={() => setNotifOpen(true)}
                      onViewLoan={loan => loan && setDetailLoanId(loan.id)}
                    />
                  }
                />
                <Route
                  path="/loans"
                  element={
                    <Loans
                      loans={loans}
                      payments={payments}
                      companies={companies}
                      onAdd={companyId => setLoanModal(companyId ? { companyId } : {})}
                      onEdit={loan => setLoanModal(loan)}
                      onDelete={deleteLoan}
                      onViewDetails={loan => setDetailLoanId(loan.id)}
                      onToggleCloseLoan={toggleCloseLoan}
                      onPay={openPayModal}
                      onAddCompany={() => setCompanyModal({})}
                      onDeleteCompany={deleteCompany}
                    />
                  }
                />
                <Route
                  path="/payments"
                  element={
                    <Payments
                      loans={loans}
                      payments={payments}
                      reminderDays={reminderDays || 5}
                      recentlyPaidId={recentlyPaidId}
                      onPay={openPayModal}
                      onCorrect={correctPayment}
                      onAddLoan={() => setLoanModal({})}
                    />
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <Analytics
                      loans={loans}
                      payments={payments}
                      theme={theme}
                      onAddLoan={() => setLoanModal({})}
                    />
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <Settings
                      theme={theme}
                      onToggleTheme={toggleTheme}
                      loans={loans}
                      payments={payments}
                      companies={companies}
                      profile={profile}
                      onUpdateProfile={setProfile}
                      notifications={notifications}
                      onUpdateNotifications={setNotifications}
                      onImport={importData}
                      onClearData={clearAllData}
                      appLock={appLockState.record}
                      onSetAppLock={enableAppLock}
                      onRemoveAppLock={disableAppLock}
                      onNotify={notify}
                    />
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <Settings
                      theme={theme}
                      onToggleTheme={toggleTheme}
                      loans={loans}
                      payments={payments}
                      companies={companies}
                      profile={profile}
                      onUpdateProfile={setProfile}
                      notifications={notifications}
                      onUpdateNotifications={setNotifications}
                      onImport={importData}
                      onClearData={clearAllData}
                      appLock={appLockState.record}
                      onSetAppLock={enableAppLock}
                      onRemoveAppLock={disableAppLock}
                      onNotify={notify}
                    />
                  }
                />
                <Route
                  path="*"
                  element={
                    <Dashboard
                      loans={loans}
                      payments={payments}
                      profile={profile}
                      theme={theme}
                      onToggleTheme={toggleTheme}
                      reminderDays={reminderDays || 5}
                      onAddLoan={() => setLoanModal({})}
                      onPay={openPayModal}
                      onOpenNotifications={() => setNotifOpen(true)}
                      onViewLoan={loan => loan && setDetailLoanId(loan.id)}
                    />
                  }
                />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Floating Glass iPhone Bottom Tab Navigation */}
      <div className="ios-tabbar-wrap">
        <nav className="ios-tabbar" aria-label="Bottom navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => {
            const active = end
              ? location.pathname === '/'
              : location.pathname.startsWith(to) || (to === '/profile' && location.pathname.startsWith('/settings'))
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={`ios-tab-item ${active ? 'active' : ''}`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-tab-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="ios-tab-pill"
                  />
                )}
                <span className="relative z-10 inline-flex">
                  <Icon size={20} strokeWidth={active ? 2.3 : 1.8} />
                  {label === 'Payments' && alertCount > 0 && (
                    <span
                      className="w-2 h-2 rounded-full absolute -top-0.5 -right-1"
                      style={{ background: summary.overdueCount > 0 ? 'var(--danger)' : 'var(--warning)' }}
                    />
                  )}
                </span>
                <span className="relative z-10 leading-none truncate max-w-full">
                  {label === 'My Loans' ? 'Loans' : label}
                </span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      {/* Modals & Sheets */}
      {loanModal && (
        <LoanForm
          loan={loanModal.id ? loanModal : null}
          loans={loans}
          companies={companies}
          initialCompanyId={loanModal.companyId}
          onSave={saveLoan}
          onClose={() => setLoanModal(null)}
        />
      )}

      {companyModal && (
        <CompanyForm
          company={companyModal.id ? companyModal : null}
          companies={companies}
          onSave={saveCompany}
          onClose={() => setCompanyModal(null)}
        />
      )}

      {paymentTarget && (
        <PaymentForm
          loan={paymentTarget.loan}
          installment={paymentTarget.installment}
          alreadyPaid={paymentTarget.alreadyPaid || 0}
          initialMode={paymentTarget.initialMode || 'full'}
          onConfirm={recordPayment}
          onClose={() => setPaymentTarget(null)}
        />
      )}

      {detailLoan && (
        <LoanDetailsSheet
          loan={detailLoan}
          payments={payments}
          onClose={() => setDetailLoanId(null)}
          onEdit={loan => { setDetailLoanId(null); setLoanModal(loan) }}
          onDelete={deleteLoan}
          onToggleCloseLoan={toggleCloseLoan}
          onPay={(loan, inst, paidSum) => openPayModal(loan, inst, paidSum, 'full')}
        />
      )}

      {/* Notifications Sheet */}
      {notifOpen && (
        <Modal
          title="EMI Alerts"
          subtitle={`Showing overdue & upcoming reminders (${reminderDays || 5}-day window)`}
          onClose={() => setNotifOpen(false)}
        >
          {summary.overdue.length === 0 && summary.dueSoon.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="You're all caught up"
              description="No overdue installments or upcoming EMIs due within your reminder window."
              compact
            />
          ) : (
            <div className="space-y-3">
              {summary.overdue.map(item => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl flex items-center justify-between gap-3"
                  style={{ background: 'var(--danger-soft)' }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AlertTriangle size={18} style={{ color: 'var(--danger)' }} className="shrink-0" />
                    <div className="min-w-0">
                      <strong className="block text-[14px] truncate" style={{ color: 'var(--text)' }}>{item.loan.name}</strong>
                      <span className="text-[12px] tabular-nums" style={{ color: 'var(--danger)' }}>
                        EMI #{item.number} · Overdue since {formatShortDate(item.dueDate)} · {formatCurrency(item.remainingAmount)}
                      </span>
                    </div>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    className="ios-btn ios-btn-primary ios-btn-sm shrink-0"
                    onClick={() => { setNotifOpen(false); openPayModal(item.loan, item, item.paidAmount, 'full') }}
                  >
                    Pay
                  </motion.button>
                </div>
              ))}
              {summary.dueSoon.map(item => {
                const days = daysUntil(item.dueDate)
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl flex items-center justify-between gap-3"
                    style={{ background: 'var(--warning-soft)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CalendarClock size={18} style={{ color: 'var(--warning)' }} className="shrink-0" />
                      <div className="min-w-0">
                        <strong className="block text-[14px] truncate" style={{ color: 'var(--text)' }}>{item.loan.name}</strong>
                        <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                          EMI #{item.number} · {days === 0 ? 'Due today' : `Due in ${days} day${days === 1 ? '' : 's'}`} · {formatCurrency(item.remainingAmount)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={item.status} />
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        className="ios-btn ios-btn-primary ios-btn-sm"
                        onClick={() => { setNotifOpen(false); openPayModal(item.loan, item, item.paidAmount, 'full') }}
                      >
                        Pay
                      </motion.button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Modal>
      )}

      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
      <Toast toast={toast} />
    </div>
    </MotionConfig>
  )
}
