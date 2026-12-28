import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Bell,
  Download,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  LockKeyhole,
  ShieldCheck,
  Trash2,
  Upload,
  User
} from 'lucide-react'
import { createAppPinRecord, verifyAppPin } from '../utils/appLock.js'
import { formatDate, getLoanMetrics, summarize, validateBackup } from '../utils/emi.js'
import { exportExcelReport, exportGoogleSheetsCsv } from '../utils/excel.js'
import { exportPdfReport } from '../utils/pdf.js'
import { AVATAR_COLOR_OPTIONS, Avatar, ThemeSwitcher, ToggleSwitch } from '../components/UI.jsx'

export default function Settings({
  theme,
  onToggleTheme,
  loans,
  payments,
  companies,
  profile,
  onUpdateProfile,
  notifications,
  onUpdateNotifications,
  onImport,
  onClearData,
  appLock,
  onSetAppLock,
  onRemoveAppLock,
  onNotify
}) {
  const fileRef = useRef(null)
  const [nameInput, setNameInput] = useState(profile?.name || '')
  const [emailInput, setEmailInput] = useState(profile?.email || '')
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [currentPin, setCurrentPin] = useState('')
  const [lockBusy, setLockBusy] = useState(false)
  const [lockError, setLockError] = useState('')

  const hasData = loans.length > 0 || payments.length > 0 || companies.length > 0

  function saveProfileDetails(event) {
    event.preventDefault()
    onUpdateProfile({
      ...profile,
      name: nameInput.trim(),
      email: emailInput.trim()
    })
    onNotify?.('Profile updated')
  }

  function downloadBackup() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      companies,
      loans,
      payments,
      profile,
      notifications
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `emi-master-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    onNotify?.('Backup downloaded')
  }

  function handleExportExcel() {
    const summary = summarize(loans, payments)
    exportExcelReport(`emi-master-report-${new Date().toISOString().slice(0, 10)}.xls`, {
      title: 'EMI Master Financial Report',
      sections: [
        {
          title: 'Portfolio Summary',
          headers: ['Metric', 'Value'],
          widths: [220, 150],
          numberColumns: [1],
          rows: [
            ['Total Loan Amount', summary.totalLoan],
            ['Monthly EMI Commitment', summary.monthlyCommitment],
            ['Amount Paid', summary.totalPaid],
            ['Outstanding Balance', summary.remaining],
            ['Principal Paid', summary.principalPaid],
            ['Interest Paid', summary.interestPaid],
            ['Overdue EMIs', summary.overdueCount],
            ['Completion', `${summary.completion}%`]
          ]
        },
        {
          title: 'Loan Portfolio',
          headers: ['Loan Name', 'Lender', 'Category', 'Principal', 'Rate %', 'Monthly EMI', 'Paid / Total', 'Remaining', 'Status'],
          widths: [160, 130, 120, 110, 70, 110, 90, 110, 90],
          numberColumns: [3, 4, 5, 7],
          rows: loans.map(loan => {
            const m = getLoanMetrics(loan, payments)
            return [
              loan.name,
              loan.lender || '',
              loan.category || 'Loan',
              loan.totalAmount,
              loan.interestRate || 0,
              loan.emiAmount,
              `${m.paidCount}/${m.totalCount}`,
              m.remainingAmount,
              m.isClosed ? 'Closed' : 'Active'
            ]
          })
        },
        {
          title: 'Payment History',
          headers: ['Loan', 'Installment', 'Amount', 'Payment Date', 'Due Date', 'Method', 'Type', 'Reference', 'Notes'],
          widths: [160, 80, 100, 100, 100, 120, 90, 120, 180],
          numberColumns: [1, 2],
          rows: payments.map(p => [
            p.loanName,
            p.installmentNumber,
            p.amount,
            formatDate(p.paymentDate),
            formatDate(p.dueDate),
            p.method,
            p.paymentType || 'Regular',
            p.reference || '',
            p.notes || ''
          ])
        }
      ]
    })
    onNotify?.('Excel report exported')
  }

  function handleExportCsv() {
    exportGoogleSheetsCsv(`emi-master-sheets-${new Date().toISOString().slice(0, 10)}.csv`, {
      companies,
      loans,
      payments
    })
    onNotify?.('CSV exported for Google Sheets')
  }

  function handleExportPdf() {
    const opened = exportPdfReport({ loans, payments, profile })
    onNotify?.(opened ? 'Print dialog opened for PDF' : 'Printable report downloaded')
  }

  async function importBackup(event) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const validated = validateBackup(JSON.parse(await file.text()))
      onImport(validated)
      if (validated.profile) {
        setNameInput(validated.profile.name || '')
        setEmailInput(validated.profile.email || '')
      }
      onNotify?.('Backup restored successfully')
    } catch (issue) {
      onNotify?.(issue instanceof SyntaxError ? 'Invalid JSON file.' : issue.message, 'error')
    } finally {
      event.target.value = ''
    }
  }

  async function enableAppLock(event) {
    event.preventDefault()
    setLockError('')
    if (!/^\d{4,6}$/.test(pin)) return setLockError('Choose a PIN with 4 to 6 digits.')
    if (pin !== confirmPin) return setLockError('PINs do not match.')
    setLockBusy(true)
    try {
      onSetAppLock(await createAppPinRecord(pin))
      setPin('')
      setConfirmPin('')
      onNotify?.('App lock enabled')
    } catch (issue) {
      setLockError(issue instanceof Error ? issue.message : 'Could not enable app lock.')
    } finally {
      setLockBusy(false)
    }
  }

  async function disableAppLock(event) {
    event.preventDefault()
    setLockError('')
    if (!appLock) return
    setLockBusy(true)
    try {
      if (!await verifyAppPin(currentPin, appLock)) {
        setCurrentPin('')
        return setLockError('Incorrect PIN.')
      }
      onRemoveAppLock()
      setCurrentPin('')
      onNotify?.('App lock turned off')
    } catch (issue) {
      setLockError(issue instanceof Error ? issue.message : 'Could not disable app lock.')
    } finally {
      setLockBusy(false)
    }
  }

  const AVATAR_SWATCH = {
    indigo: '#6366F1',
    emerald: '#10B981',
    sky: '#0EA5E9',
    amber: '#F59E0B',
    rose: '#F43F5E',
    slate: '#64748B'
  }

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <header className="pt-1">
        <p className="text-[12.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
          Personalize EMI Master, manage backups &amp; security
        </p>
        <h1 className="text-[28px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
          Profile &amp; Settings
        </h1>
      </header>

      {/* User Profile Card */}
      <section className="ios-card p-4 sm:p-6">
        <div className="flex items-center gap-3.5 sm:gap-4 mb-5">
          <Avatar name={nameInput} color={profile?.avatarColor} size={58} />
          <div className="min-w-0">
            <h2 className="text-[17px] sm:text-[18px] font-bold tracking-tight truncate" style={{ color: 'var(--text)' }}>
              {nameInput.trim() || 'Personal Account'}
            </h2>
            <p className="text-[12.5px] sm:text-[13px] truncate" style={{ color: 'var(--text-muted)' }}>
              {emailInput.trim() || 'Stored privately on this device'}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {AVATAR_COLOR_OPTIONS.map(color => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Choose ${color} avatar color`}
                  onClick={() => onUpdateProfile({ ...profile, avatarColor: color })}
                  className="w-5 h-5 rounded-full cursor-pointer border-2 transition-transform hover:scale-110"
                  style={{
                    background: AVATAR_SWATCH[color],
                    borderColor: profile?.avatarColor === color ? 'var(--text)' : 'transparent'
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={saveProfileDetails} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Display Name
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                className="ios-input pl-10"
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                placeholder="Your name"
                maxLength={60}
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Email <span className="font-normal" style={{ color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <input
              type="email"
              className="ios-input"
              value={emailInput}
              onChange={e => setEmailInput(e.target.value)}
              placeholder="name@example.com"
              maxLength={100}
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <motion.button whileTap={{ scale: 0.96 }} type="submit" className="ios-btn ios-btn-primary ios-btn-sm w-full sm:w-auto">
              Save Profile
            </motion.button>
          </div>
        </form>
      </section>

      {/* Appearance & Currency */}
      <section className="ios-card divide-y" style={{ borderColor: 'var(--border)' }}>
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15.5px] font-semibold" style={{ color: 'var(--text)' }}>Appearance</h3>
            <p className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>Switch between Apple Light &amp; Dark mode</p>
          </div>
          <div className="shrink-0">
            <ThemeSwitcher theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
        <div className="p-4 sm:p-5 flex items-center justify-between gap-3" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
              <IndianRupee size={18} />
            </span>
            <div className="min-w-0">
              <h3 className="text-[15.5px] font-semibold" style={{ color: 'var(--text)' }}>Currency</h3>
              <p className="text-[12px] sm:text-[12.5px] truncate" style={{ color: 'var(--text-muted)' }}>Indian Rupee (₹ · Lakh / Crore format)</p>
            </div>
          </div>
          <span className="status-badge status-badge-primary shrink-0">INR (₹)</span>
        </div>
      </section>

      {/* Notification Settings */}
      <section className="ios-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <Bell size={18} style={{ color: 'var(--primary)' }} />
          <h3 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Notification Settings</h3>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <strong className="block text-[14px]" style={{ color: 'var(--text)' }}>Upcoming EMI Reminders</strong>
            <span className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>Show alerts before each installment due date</span>
          </div>
          <ToggleSwitch
            checked={notifications?.enabled ?? true}
            onChange={val => onUpdateNotifications({ ...notifications, enabled: val })}
            label="Toggle upcoming EMI reminders"
          />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
          <div className="min-w-0">
            <strong className="block text-[14px]" style={{ color: 'var(--text)' }}>Alert Lead Time</strong>
            <span className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>How many days before due date to warn</span>
          </div>
          <select
            className="ios-input w-full sm:w-[130px] min-h-[38px] py-1.5 text-[13px] shrink-0"
            value={notifications?.daysBefore ?? 5}
            onChange={e => onUpdateNotifications({ ...notifications, daysBefore: Number(e.target.value) })}
          >
            {[1, 3, 5, 7, 10, 15].map(d => (
              <option key={d} value={d}>{d} {d === 1 ? 'day' : 'days'}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <strong className="block text-[14px]" style={{ color: 'var(--text)' }}>Overdue Alerts</strong>
            <span className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>Highlight missed installments in red</span>
          </div>
          <ToggleSwitch
            checked={notifications?.overdueAlerts ?? true}
            onChange={val => onUpdateNotifications({ ...notifications, overdueAlerts: val })}
            label="Toggle overdue alerts"
          />
        </div>
      </section>

      {/* Data Backup & Exports */}
      <section className="ios-card p-5 space-y-4">
        <div>
          <h3 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Backup &amp; Export</h3>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            All data stays locally in your browser. Export reports or restore from a JSON backup anytime.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={handleExportExcel} disabled={!hasData} className="ios-btn ios-btn-secondary justify-start">
            <FileSpreadsheet size={17} style={{ color: 'var(--success)' }} /> Export Excel (.xls)
          </motion.button>
          <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={handleExportPdf} disabled={!hasData} className="ios-btn ios-btn-secondary justify-start">
            <FileText size={17} style={{ color: 'var(--danger)' }} /> Export PDF Report
          </motion.button>
          <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={handleExportCsv} disabled={!hasData} className="ios-btn ios-btn-secondary justify-start">
            <Download size={17} style={{ color: 'var(--primary)' }} /> Export CSV (Sheets)
          </motion.button>
          <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={downloadBackup} className="ios-btn ios-btn-secondary justify-start">
            <Download size={17} /> Data Backup (.json)
          </motion.button>
        </div>
        <div className="pt-2 border-t flex flex-wrap gap-2.5" style={{ borderColor: 'var(--border)' }}>
          <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={() => fileRef.current?.click()} className="ios-btn ios-btn-primary ios-btn-sm">
            <Upload size={15} /> Import / Restore Data
          </motion.button>
          <input ref={fileRef} className="hidden" type="file" accept=".json,application/json" onChange={importBackup} />
        </div>
      </section>

      {/* App Lock */}
      <section className="ios-card p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <LockKeyhole size={18} style={{ color: 'var(--primary)' }} />
          <div>
            <h3 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>App Lock (PIN)</h3>
            <p className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>Require a 4–6 digit passcode when reopening EMI Master</p>
          </div>
        </div>
        {appLock ? (
          <form onSubmit={disableAppLock} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Current PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="ios-input"
                value={currentPin}
                onChange={e => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter PIN to disable"
              />
            </div>
            <motion.button whileTap={{ scale: 0.96 }} type="submit" disabled={lockBusy} className="ios-btn ios-btn-secondary">
              {lockBusy ? 'Checking…' : 'Turn Off Lock'}
            </motion.button>
          </form>
        ) : (
          <form onSubmit={enableAppLock} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
            <div>
              <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>New PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="ios-input"
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="4–6 digits"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Confirm PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="ios-input"
                value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Repeat PIN"
                required
              />
            </div>
            <motion.button whileTap={{ scale: 0.96 }} type="submit" disabled={lockBusy} className="ios-btn ios-btn-primary">
              {lockBusy ? 'Saving…' : 'Enable Lock'}
            </motion.button>
          </form>
        )}
        {lockError && <p role="alert" className="text-[12.5px] font-medium" style={{ color: 'var(--danger)' }}>{lockError}</p>}
      </section>

      {/* Danger Zone */}
      <section className="ios-card p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderColor: 'var(--danger-soft)' }}>
        <div>
          <h3 className="text-[16px] font-bold" style={{ color: 'var(--danger)' }}>Clear All Data</h3>
          <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Permanently remove all loans, lenders, and payment history from this browser.
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={onClearData}
          disabled={!hasData}
          className="ios-btn ios-btn-danger shrink-0"
        >
          <Trash2 size={16} /> Clear All Data
        </motion.button>
      </section>

      <p className="flex items-center justify-center gap-1.5 text-[12px] pb-4" style={{ color: 'var(--text-muted)' }}>
        <ShieldCheck size={14} style={{ color: 'var(--success)' }} />
        100% private &amp; offline-ready · Data never leaves your device.
      </p>
    </div>
  )
}
