import { useRef, useState } from 'react'
import { Download, Moon, Sun, Trash2, Upload } from 'lucide-react'
import { validateBackup } from '../utils/emi.js'
import { exportGoogleSheetsCsv } from '../utils/excel.js'

export default function Settings({ theme, onTheme, loans, payments, companies, onImport, onDemo, onClearData }) {
  const fileRef = useRef(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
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
      <section className="surface settings-card demo-card"><div className="settings-card-heading"><div><span className="settings-icon"><Moon size={19} /></span><h2>Explore with demo data</h2></div><p>Populate this dashboard with sample loans and payments. Existing data will be replaced.</p></div><button className="button button-secondary" onClick={() => { if (window.confirm('Replace your current loans and payments with the demo data?')) onDemo() }}>Load demo data</button></section>
      <section className="surface settings-card demo-card"><div className="settings-card-heading"><div><span className="settings-icon"><Trash2 size={19} /></span><h2>Clear profile data</h2></div><p>Permanently remove every company profile, loan, and payment record stored on this device.</p></div><button className="button button-danger" onClick={clearProfileData} disabled={!loans.length && !payments.length && !companies.length}><Trash2 size={17} /> Clear all data</button></section>
      <p className="privacy-note">🔒 Your loan and payment information is stored locally on this device and is not sent to a server.</p>
    </div>
  </div>
}
