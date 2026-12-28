const KEYS = {
  loans: 'emiwise.loans',
  payments: 'emiwise.payments',
  companies: 'emiwise.companies',
  theme: 'emiwise.theme',
  appLock: 'emiwise.appLock',
  profile: 'emiwise.profile',
  notifications: 'emiwise.notifications'
}

export const DEFAULT_PROFILE = {
  name: '',
  email: '',
  avatarColor: 'indigo',
  currency: 'INR'
}

export const DEFAULT_NOTIFICATIONS = {
  enabled: true,
  daysBefore: 5,
  overdueAlerts: true,
  advanceConfirm: true
}

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function readObject(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null')
    return value && typeof value === 'object' && !Array.isArray(value)
      ? { ...fallback, ...value }
      : { ...fallback }
  } catch {
    return { ...fallback }
  }
}

export function loadLoans() {
  return readArray(KEYS.loans)
}

export function loadPayments() {
  return readArray(KEYS.payments)
}

export function loadCompanies() {
  return readArray(KEYS.companies)
}

export function saveLoans(loans) {
  localStorage.setItem(KEYS.loans, JSON.stringify(loans))
}

export function savePayments(payments) {
  localStorage.setItem(KEYS.payments, JSON.stringify(payments))
}

export function saveCompanies(companies) {
  localStorage.setItem(KEYS.companies, JSON.stringify(companies))
}

export function loadProfile() {
  return readObject(KEYS.profile, DEFAULT_PROFILE)
}

export function saveProfile(profile) {
  localStorage.setItem(KEYS.profile, JSON.stringify(profile))
}

export function loadNotifications() {
  return readObject(KEYS.notifications, DEFAULT_NOTIFICATIONS)
}

export function saveNotifications(notifications) {
  localStorage.setItem(KEYS.notifications, JSON.stringify(notifications))
}

export function loadTheme() {
  const stored = localStorage.getItem(KEYS.theme)
  if (stored === 'dark' || stored === 'light') return stored
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

export function saveTheme(theme) {
  localStorage.setItem(KEYS.theme, theme)
}

export function loadAppLock() {
  const value = localStorage.getItem(KEYS.appLock)
  if (!value) return null
  const record = JSON.parse(value)
  if (!isAppLockRecord(record)) throw new Error('Saved app lock settings are invalid.')
  return record
}

export function saveAppLock(record) {
  if (!isAppLockRecord(record)) throw new Error('Cannot save invalid app lock settings.')
  localStorage.setItem(KEYS.appLock, JSON.stringify(record))
}

export function removeAppLock() {
  localStorage.removeItem(KEYS.appLock)
}

export function clearAllStorageData() {
  localStorage.removeItem(KEYS.loans)
  localStorage.removeItem(KEYS.payments)
  localStorage.removeItem(KEYS.companies)
}

function isAppLockRecord(record) {
  return Boolean(record &&
    record.version === 1 &&
    Number.isInteger(record.iterations) &&
    record.iterations >= 100_000 &&
    record.iterations <= 1_000_000 &&
    /^[a-f\d]{32}$/i.test(record.salt) &&
    /^[a-f\d]{64}$/i.test(record.hash))
}
