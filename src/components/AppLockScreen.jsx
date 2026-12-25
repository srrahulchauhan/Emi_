import { useState } from 'react'
import { BarChart3, LockKeyhole } from 'lucide-react'
import { verifyAppPin } from '../utils/appLock.js'

export default function AppLockScreen({ record, onUnlock, loadError = '' }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!/^\d{4,6}$/.test(pin)) {
      setError('Enter your 4 to 6 digit PIN.')
      return
    }
    setError('')
    setBusy(true)
    try {
      if (await verifyAppPin(pin, record)) {
        onUnlock()
      } else {
        setPin('')
        setError('Incorrect PIN. Try again.')
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not verify the PIN.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="app-lock-screen">
    <section className="app-lock-card">
      <span className="app-lock-brand"><span className="brand-mark"><BarChart3 size={21} /></span><strong>EMI Manager</strong></span>
      <span className="app-lock-icon"><LockKeyhole size={24} /></span>
      <h1>{loadError ? 'App lock unavailable' : 'Welcome back'}</h1>
      <p>{loadError || 'Enter your PIN to unlock your EMI dashboard.'}</p>
      {loadError ? <p className="app-lock-recovery">Your app data is still stored in this browser. Restore a valid app lock record or clear browser storage to regain access.</p> :
        <form className="app-lock-form" onSubmit={submit}>
          <label htmlFor="app-lock-pin">App PIN</label>
          <input
            id="app-lock-pin"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            pattern="[0-9]{4,6}"
            maxLength={6}
            value={pin}
            onChange={event => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
            autoFocus
            aria-describedby={error ? 'app-lock-error' : undefined}
            disabled={busy}
          />
          {error && <p id="app-lock-error" className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Unlock app'}</button>
          <small>Your PIN is stored only on this device. App lock does not encrypt browser data.</small>
        </form>}
    </section>
  </main>
}
