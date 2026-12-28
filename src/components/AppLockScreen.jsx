import { useState } from 'react'
import { motion } from 'framer-motion'
import { LockKeyhole } from 'lucide-react'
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
        setError('Incorrect PIN. Please try again.')
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not verify the PIN.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-5 relative" style={{ background: 'var(--bg)' }}>
      <div className="app-ambient" />
      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-sm rounded-[30px] p-7 text-center ios-glass"
      >
        <div
          className="w-14 h-14 mx-auto rounded-[18px] flex items-center justify-center mb-5"
          style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
        >
          <LockKeyhole size={26} />
        </div>
        <div className="text-[12px] font-semibold uppercase tracking-widest mb-1" style={{ color: 'var(--primary)' }}>
          EMI Master
        </div>
        <h1 className="text-[24px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
          {loadError ? 'App lock unavailable' : 'Welcome back'}
        </h1>
        <p className="text-[13.5px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
          {loadError || 'Enter your passcode to unlock your finance vault.'}
        </p>

        {loadError ? (
          <p className="text-[13px] mt-5 leading-relaxed p-3.5 rounded-2xl" style={{ background: 'var(--card-subtle)', color: 'var(--text-secondary)' }}>
            Your app data is still stored safely in this browser. Clear the app lock key from browser storage to regain access.
          </p>
        ) : (
          <form className="mt-6 space-y-4 text-left" onSubmit={submit}>
            <div>
              <label htmlFor="app-lock-pin" className="block text-[12px] font-semibold mb-1.5 text-center" style={{ color: 'var(--text-muted)' }}>
                App Passcode
              </label>
              <input
                id="app-lock-pin"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                pattern="[0-9]{4,6}"
                maxLength={6}
                value={pin}
                onChange={event => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                autoFocus
                disabled={busy}
                className="ios-input text-center text-[22px] tracking-[0.4em] font-semibold"
              />
            </div>
            {error && <p role="alert" className="text-[13px] text-center font-medium" style={{ color: 'var(--danger)' }}>{error}</p>}
            <motion.button
              whileTap={{ scale: 0.97 }}
              className="ios-btn ios-btn-primary w-full"
              type="submit"
              disabled={busy}
            >
              {busy ? 'Unlocking…' : 'Unlock EMI Master'}
            </motion.button>
            <p className="text-[11.5px] text-center leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Stored as a salted PBKDF2 hash on this device.
            </p>
          </form>
        )}
      </motion.section>
    </main>
  )
}
