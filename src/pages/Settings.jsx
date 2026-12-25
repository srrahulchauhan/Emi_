import { useRef, useState } from 'react'
import { Download, LockKeyhole, Moon, Sun, Trash2, Upload } from 'lucide-react'
import { createAppPinRecord, verifyAppPin } from '../utils/appLock.js'
import { validateBackup } from '../utils/emi.js'
import { exportGoogleSheetsCsv } from '../utils/excel.js'

export default function Settings({ theme, onTheme, loans, payments, companies, onImport, onDemo, onClearData, appLock, onSetAppLock, onRemoveAppLock }) {
  const fileRef = useRef(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [currentPin, setCurrentPin] = useState('')
  const [lockMessage, setLockMessage] = useState('')
  const [lockError, setLockError] = useState('')
  const [lockBusy, setLockBusy] = useState(false)
  function downloadBackup() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), companies, loans, payments }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `emiwise-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }
  function downloadGoogleSheetsData() {
    exportGoogleSheetsCsv(`emiwise-google-sheets-${new Date().toISOString().slice(0, 10)}.csv`, {
      companies,
      loans,
      payments
    })
  }
  function clearProfileData() {
    if (!window.confirm('Clear all company profiles, loans, and payment history? This cannot be undone.')) return
    onClearData()
    setMessage('Profile data cleared successfully.')
    setError('')
  }
  async function enableAppLock(event) {
    event.preventDefault()
    setLockMessage('')
    setLockError('')
    if (!/^\d{4,6}$/.test(pin)) {
      setLockError('Choose a PIN with 4 to 6 digits.')
      return
    }
    if (pin !== confirmPin) {
      setLockError('PINs do not match.')
      return
    }
    setLockBusy(true)
    try {
      onSetAppLock(await createAppPinRecord(pin))
      setPin('')
      setConfirmPin('')
      setLockMessage('App lock enabled. Your PIN will be required the next time you open the app.')
    } catch (issue) {
      setLockError(issue instanceof Error ? issue.message : 'Could not enable app lock.')
    } finally {
      setLockBusy(false)
    }
  }
  async function disableAppLock(event) {
    event.preventDefault()
    setLockMessage('')
    setLockError('')
    if (!appLock) return
    setLockBusy(true)
    try {
      if (!await verifyAppPin(currentPin, appLock)) {
        setCurrentPin('')
        setLockError('Incorrect PIN. App lock is still enabled.')
        return
      }
      onRemoveAppLock()
      setCurrentPin('')
      setLockMessage('App lock disabled.')
    } catch (issue) {
      setLockError(issue instanceof Error ? issue.message : 'Could not disable app lock.')
    } finally {
      setLockBusy(false)
    }
  }
  async function importBackup(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setMessage('')
    setError('')
    try {
      const validated = validateBackup(JSON.parse(await file.text()))
      onImport(validated)
      setMessage('Backup imported successfully.')
    } catch (issue) {
      setError(issue instanceof SyntaxError ? 'This file is not valid JSON.' : issue.message)
    } finally {
      event.target.value = ''
    }
  }
  return <div className="page-content">
    <div className="welcome-row"><div><span className="eyebrow">MAKE EMIWISE YOURS</span><h1>Settings</h1><p>Manage how your dashboard looks and your data is saved.</p></div></div>
    <div className="settings-grid">
      <section className="surface settings-card"><div className="settings-card-heading"><div><span className="settings-icon"><Sun size={19} /></span><h2>Appearance</h2></div><p>Choose a theme that feels right for you.</p></div><div className="theme-options"><button className={`theme-option ${theme === 'light' ? 'selected' : ''}`} onClick={() => onTheme('light')}><Sun size={19} /><span><strong>Light</strong><small>Bright and clear</small></span><i /></button><button className={`theme-option ${theme === 'dark' ? 'selected' : ''}`} onClick={() => onTheme('dark')}><Moon size={19} /><span><strong>Dark</strong><small>Easy on the eyes</small></span><i /></button></div></section>
      <section className="surface settings-card"><div className="settings-card-heading"><div><span className="settings-icon"><Download size={19} /></span><h2>Backup & restore</h2></div><p>Your data stays in this browser. Export a copy, open it in Google Sheets, or restore from a backup.</p></div><div className="backup-actions"><button className="button button-primary" onClick={downloadGoogleSheetsData} disabled={!loans.length && !payments.length && !companies.length}><Download size={17} /> Download for Google Sheets</button><button className="button button-secondary" onClick={downloadBackup}><Download size={17} /> Download backup</button><button className="button button-secondary" onClick={() => fileRef.current?.click()}><Upload size={17} /> Import backup</button><input ref={fileRef} className="visually-hidden" type="file" accept=".json,application/json" onChange={importBackup} /></div>{message && <p className="success-message">{message}</p>}{error && <p className="form-error" role="alert">{error}</p>}</section>
      <section className="surface settings-card app-lock-settings">
        <div className="settings-card-heading"><div><span className="settings-icon"><LockKeyhole size={19} /></span><h2>App lock</h2></div><p>Protect this browser with a PIN. You’ll need it whenever you reopen Emiwise.</p></div>
        {appLock ? <form className="app-lock-settings-form" onSubmit={disableAppLock}>
          <p className="app-lock-enabled"><LockKeyhole size={15} /> PIN lock is enabled on this device.</p>
          <label className="field">Current PIN<input type="password" inputMode="numeric" autoComplete="current-password" maxLength={6} value={currentPin} onChange={event => setCurrentPin(event.target.value.replace(/\D/g, '').slice(0, 6))} /></label>
          <button className="button button-secondary" type="submit" disabled={lockBusy}>{lockBusy ? 'Checking…' : 'Turn off app lock'}</button>
        </form> : <form className="app-lock-settings-form" onSubmit={enableAppLock}>
          <label className="field">Create PIN<input type="password" inputMode="numeric" autoComplete="new-password" pattern="[0-9]{4,6}" maxLength={6} value={pin} onChange={event => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))} required /></label>
          <label className="field">Confirm PIN<input type="password" inputMode="numeric" autoComplete="new-password" pattern="[0-9]{4,6}" maxLength={6} value={confirmPin} onChange={event => setConfirmPin(event.target.value.replace(/\D/g, '').slice(0, 6))} required /></label>
          <button className="button button-primary" type="submit" disabled={lockBusy}>{lockBusy ? 'Setting PIN…' : 'Enable app lock'}</button>
        </form>}
        {lockMessage && <p className="success-message" role="status">{lockMessage}</p>}
        {lockError && <p className="form-error" role="alert">{lockError}</p>}
        <p className="app-lock-note">PINs are stored as a salted hash on this device. This screen lock does not encrypt browser data; download a backup before enabling it.</p>
      </section>
      <section className="surface settings-card demo-card"><div className="settings-card-heading"><div><span className="settings-icon"><Moon size={19} /></span><h2>Explore with demo data</h2></div><p>Populate this dashboard with sample loans and payments. Existing data will be replaced.</p></div><button className="button button-secondary" onClick={() => { if (window.confirm('Replace your current loans and payments with the demo data?')) onDemo() }}>Load demo data</button></section>
      <section className="surface settings-card demo-card"><div className="settings-card-heading"><div><span className="settings-icon"><Trash2 size={19} /></span><h2>Clear profile data</h2></div><p>Permanently remove every company profile, loan, and payment record stored on this device.</p></div><button className="button button-danger" onClick={clearProfileData} disabled={!loans.length && !payments.length && !companies.length}><Trash2 size={17} /> Clear all data</button></section>
      <p className="privacy-note">🔒 Your loan and payment information is stored locally on this device and is not sent to a server.</p>
    </div>
  </div>
}
