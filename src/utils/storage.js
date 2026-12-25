const KEYS = {
  loans: 'emiwise.loans',
  payments: 'emiwise.payments',
  companies: 'emiwise.companies',
  theme: 'emiwise.theme'
}

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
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

export function loadTheme() {
  return localStorage.getItem(KEYS.theme) === 'dark' ? 'dark' : 'light'
}

export function saveTheme(theme) {
  localStorage.setItem(KEYS.theme, theme)
}
