export const PAYMENT_METHODS = ['Google Pay', 'PhonePe', 'Paytm', 'UPI', 'Bank transfer', 'Cash', 'Other']

export function localDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const result = new Date(year, month - 1, day)
  return result.getFullYear() === year && result.getMonth() === month - 1 && result.getDate() === day
    ? result
    : null
}

export function formatDate(value) {
  const date = parseDate(value)
  if (!date) return '—'
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`
}

export function addMonthsClamped(dateValue, months) {
  const date = parseDate(dateValue)
  if (!date) throw new Error('A valid first EMI due date is required.')
  const targetMonth = date.getMonth() + months
  const year = date.getFullYear() + Math.floor(targetMonth / 12)
  const month = ((targetMonth % 12) + 12) % 12
  const day = Math.min(date.getDate(), new Date(year, month + 1, 0).getDate())
  return localDateString(new Date(year, month, day))
}

export function createInstallments(firstDueDate, count, amount, previous = []) {
  const byNumber = new Map(previous.map(item => [item.number, item]))
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1
    const prior = byNumber.get(number)
    return {
      id: prior?.id ?? crypto.randomUUID(),
      number,
      dueDate: addMonthsClamped(firstDueDate, index),
      amount: Number(amount),
      paymentId: prior?.paymentId ?? null
    }
  })
}

export function getInstallmentStatus(installment, today = localDateString(), payment = null) {
  const due = parseDate(installment.dueDate)
  const current = parseDate(today)
  if (installment.paymentId && payment) {
    const isAdvance = payment.paymentType === 'Advance' ||
      (payment.paymentDate && payment.paymentDate < installment.dueDate)
    return due && current && isAdvance && current < due ? 'Advance' : 'Success'
  }
  if (!due || !current) return 'Upcoming'
  const days = Math.round((due - current) / 86400000)
  if (days < 0) return 'Overdue'
  if (days <= 5) return 'Pending'
  return 'Upcoming'
}

export function daysUntil(dateValue, today = localDateString()) {
  const date = parseDate(dateValue)
  const current = parseDate(today)
  if (!date || !current) return null
  return Math.round((date - current) / 86400000)
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(Number(value) || 0)
}

export function getUnpaidInstallmentsForMonth(loans, month) {
  return loans.flatMap(loan => loan.installments
    .filter(installment => !installment.paymentId && installment.dueDate.slice(0, 7) === month)
    .map(installment => ({ ...installment, loan })))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}

export function summarize(loans, payments, today = localDateString()) {
  const paymentMap = new Map(payments.map(payment => [payment.id, payment]))
  const installments = loans.flatMap(loan => loan.installments.map(item => ({ ...item, loan })))
  const totalLoan = loans.reduce((sum, loan) => sum + Number(loan.totalAmount), 0)
  const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.amount), 0)
  const unpaid = installments.filter(item => !item.paymentId)
  const dueSoon = unpaid.filter(item => {
    const days = daysUntil(item.dueDate, today)
    return days !== null && days >= 0 && days <= 5
  })
  const pendingOverdue = installments.filter(item => {
    const status = getInstallmentStatus(item, today, paymentMap.get(item.paymentId))
    return status === 'Pending' || status === 'Overdue'
  })
  const advance = installments.filter(item =>
    getInstallmentStatus(item, today, paymentMap.get(item.paymentId)) === 'Advance'
  )
  const remaining = unpaid.reduce((sum, item) => sum + Number(item.amount), 0)
  return {
    totalLoan,
    monthlyCommitment: loans.reduce((sum, loan) => sum + Number(loan.emiAmount), 0),
    remaining,
    totalPaid,
    pendingOverdueCount: pendingOverdue.length,
    dueSoon,
    advanceCount: advance.length,
    completion: totalLoan > 0 ? Math.min(100, Math.round((totalPaid / totalLoan) * 100)) : 0,
    installments,
    paymentMap
  }
}

export function validateBackup(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.loans) || !Array.isArray(data.payments)) {
    throw new Error('This file is not a valid Emiwise backup.')
  }
  const companies = data.companies ?? []
  if (!Array.isArray(companies)) throw new Error('The backup contains an invalid company profile list.')
  const companyIds = new Set()
  const companyNames = new Set()
  for (const company of companies) {
    if (!company || typeof company.id !== 'string' || typeof company.name !== 'string' ||
        !company.name.trim() || companyIds.has(company.id)) {
      throw new Error('The backup contains an invalid company profile.')
    }
    const normalizedName = company.name.trim().toLocaleLowerCase()
    if (companyNames.has(normalizedName)) throw new Error('The backup contains duplicate company names.')
    companyIds.add(company.id)
    companyNames.add(normalizedName)
  }
  const paymentIds = new Set()
  const installmentsById = new Map()
  for (const payment of data.payments) {
    if (!payment?.id || !payment.installmentId || !Number.isFinite(Number(payment.amount)) ||
        !parseDate(payment.paymentDate) || !parseDate(payment.dueDate) || !payment.method) {
      throw new Error('The backup contains an invalid payment record.')
    }
    if (paymentIds.has(payment.id)) throw new Error('The backup contains duplicate payment IDs.')
    paymentIds.add(payment.id)
  }
  for (const loan of data.loans) {
    if (!loan?.id || !loan.name || !Array.isArray(loan.installments) ||
        !Number.isFinite(Number(loan.totalAmount)) || !Number.isFinite(Number(loan.emiAmount))) {
      throw new Error('The backup contains an invalid loan record.')
    }
    if (loan.companyId && companies.length && !companyIds.has(loan.companyId)) {
      throw new Error('The backup contains a loan linked to a missing company profile.')
    }
    if (loan.installments.some(item => !item.id || !parseDate(item.dueDate) ||
        !Number.isFinite(Number(item.amount)))) {
      throw new Error('The backup contains an invalid installment.')
    }
    for (const installment of loan.installments) {
      if (installmentsById.has(installment.id)) throw new Error('The backup contains duplicate installment IDs.')
      installmentsById.set(installment.id, { loan, installment })
    }
  }
  for (const payment of data.payments) {
    const entry = installmentsById.get(payment.installmentId)
    if (!entry || entry.loan.id !== payment.loanId || entry.installment.paymentId !== payment.id) {
      throw new Error('The backup contains a payment that does not match its installment.')
    }
  }
  for (const { installment } of installmentsById.values()) {
    if (installment.paymentId && !paymentIds.has(installment.paymentId)) {
      throw new Error('The backup contains an installment linked to a missing payment.')
    }
  }
  return { companies, loans: data.loans, payments: data.payments }
}
