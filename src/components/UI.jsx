import { useEffect, useState } from 'react'
import { animate, motion } from 'framer-motion'
import {
  Bike,
  Briefcase,
  Car,
  CreditCard,
  Gem,
  GraduationCap,
  Home,
  Moon,
  Smartphone,
  Sun,
  User,
  Wallet
} from 'lucide-react'
import { getStatusLabel } from '../utils/emi.js'

export function AnimatedNumber({ value, formatter = v => Math.round(v).toLocaleString('en-IN'), className = '' }) {
  const numeric = Number(value) || 0
  const [display, setDisplay] = useState(numeric)

  useEffect(() => {
    const controls = animate(display, numeric, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: latest => setDisplay(latest)
    })
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numeric])

  return <span className={`tabular-nums ${className}`}>{formatter(display)}</span>
}

export function ProgressRing({
  percent = 0,
  size = 132,
  strokeWidth = 12,
  label = 'Repaid',
  color = 'var(--primary)',
  children
}) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (clamped / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children || (
          <>
            <span className="text-[24px] font-bold tracking-tight tabular-nums leading-none" style={{ color: 'var(--text)' }}>
              {Math.round(clamped)}%
            </span>
            <span className="text-[11px] font-medium mt-1" style={{ color: 'var(--text-muted)' }}>
              {label}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

export function ThemeSwitcher({ theme, onToggle, compact = false }) {
  const isDark = theme === 'dark'
  if (compact) {
    return (
      <motion.button
        whileTap={{ scale: 0.92 }}
        type="button"
        onClick={onToggle}
        className="ios-icon-btn"
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      >
        <motion.span
          key={theme}
          initial={{ rotate: -40, opacity: 0, scale: 0.7 }}
          animate={{ rotate: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="inline-flex"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </motion.span>
      </motion.button>
    )
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle dark mode"
      className="relative inline-flex items-center p-1 rounded-full cursor-pointer border"
      style={{ background: 'var(--card-subtle)', borderColor: 'var(--border)' }}
    >
      <span className="relative z-10 flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold transition-colors"
        style={{ color: !isDark ? 'var(--text)' : 'var(--text-muted)' }}>
        <Sun size={14} /> Light
      </span>
      <span className="relative z-10 flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold transition-colors"
        style={{ color: isDark ? 'var(--text)' : 'var(--text-muted)' }}>
        <Moon size={14} /> Dark
      </span>
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
        className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full"
        style={{
          left: isDark ? 'calc(50%)' : '4px',
          background: 'var(--card)',
          boxShadow: 'var(--shadow-sm)'
        }}
      />
    </button>
  )
}

export function StatusBadge({ status, label }) {
  const key = (status || 'upcoming').toLowerCase()
  const text = label || getStatusLabel(status)
  return <span className={`status-badge status-badge-${key}`}>{text}</span>
}

export function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-2xl px-3.5 py-2.5 text-[12.5px]"
      style={{
        background: 'var(--glass-strong)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid var(--glass-border)',
        boxShadow: 'var(--shadow-md)',
        color: 'var(--text)'
      }}
    >
      {label && <div className="font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>{label}</div>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: entry.color || entry.fill }} />
              {entry.name}
            </span>
            <strong className="tabular-nums font-semibold">
              {formatter ? formatter(entry.value, entry.name) : entry.value}
            </strong>
          </div>
        ))}
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon = Wallet, title, description, actionLabel, onAction, compact = false }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'py-8 px-4' : 'py-12 px-6'}`}>
      <div
        className="w-14 h-14 rounded-[18px] flex items-center justify-center mb-4"
        style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
      >
        <Icon size={26} strokeWidth={1.8} />
      </div>
      <h3 className="text-[17px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>{title}</h3>
      {description && (
        <p className="text-[13.5px] mt-1.5 max-w-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={onAction}
          className="ios-btn ios-btn-primary mt-5"
        >
          {actionLabel}
        </motion.button>
      )}
    </div>
  )
}

export function SkeletonBlock({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      className="ios-switch"
      onClick={() => onChange(!checked)}
    >
      <span className="ios-switch-thumb" />
    </button>
  )
}

const AVATAR_GRADIENTS = {
  indigo: 'linear-gradient(135deg, #6366F1, #818CF8)',
  emerald: 'linear-gradient(135deg, #10B981, #34D399)',
  sky: 'linear-gradient(135deg, #0EA5E9, #38BDF8)',
  amber: 'linear-gradient(135deg, #F59E0B, #FBBF24)',
  rose: 'linear-gradient(135deg, #F43F5E, #FB7185)',
  slate: 'linear-gradient(135deg, #475569, #64748B)'
}

export function Avatar({ name = '', color = 'indigo', size = 38, className = '' }) {
  const initials = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('')

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full text-white font-semibold select-none shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: AVATAR_GRADIENTS[color] || AVATAR_GRADIENTS.indigo,
        boxShadow: '0 4px 12px rgba(0,0,0,0.12)'
      }}
    >
      {initials || <User size={Math.round(size * 0.48)} />}
    </span>
  )
}

export const AVATAR_COLOR_OPTIONS = Object.keys(AVATAR_GRADIENTS)

export function CategoryIcon({ category = 'Other', size = 18 }) {
  const key = (category || '').toLowerCase()
  if (key.includes('home')) return <Home size={size} />
  if (key.includes('car')) return <Car size={size} />
  if (key.includes('bike') || key.includes('two')) return <Bike size={size} />
  if (key.includes('edu')) return <GraduationCap size={size} />
  if (key.includes('bus')) return <Briefcase size={size} />
  if (key.includes('gadget') || key.includes('consumer')) return <Smartphone size={size} />
  if (key.includes('credit')) return <CreditCard size={size} />
  if (key.includes('gold')) return <Gem size={size} />
  if (key.includes('personal')) return <User size={size} />
  return <Wallet size={size} />
}
