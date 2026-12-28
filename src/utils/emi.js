export const PAYMENT_METHODS = ['Google Pay', 'PhonePe', 'Paytm', 'UPI', 'Bank transfer', 'Auto-debit (NACH)', 'Credit/Debit Card', 'Cash', 'Other']

export const LOAN_CATEGORIES = [
  'Home Loan',
  'Car Loan',
  'Personal Loan',
  'Education Loan',
  'Business Loan',
  'Two-Wheeler',
  'Gadget / Consumer',
  'Credit Card EMI',
  'Gold Loan',
  'Other'
]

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

export function formatShortDate(value) {
  const date = parseDate(value)
  if (!date) return '—'
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatMonthYear(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return '—'
  const [y, m] = monthKey.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

export function getGreeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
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

/**
 * Standard reducing-balance EMI calculation.
 * Returns rounded monthly EMI to 2 decimal places.
 */
export function calculateMonthlyEmi(principal, annualRatePercent, tenureMonths) {
  const p = Number(principal)
  const n = Number(tenureMonths)
  const annual = Number(annualRatePercent) || 0
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(n) || n < 1) return 0
  if (annual <= 0) return Math.round((p / n) * 100) / 100
  const r = annual / 12 / 100
  const factor = Math.pow(1 + r, n)
  const emi = (p * r * factor) / (factor - 1)
  return Math.round(emi * 100) / 100
}

/**
 * Computes Principal vs Interest amortization breakdown for each installment of a loan.
 */
export function buildAmortizationSchedule(loan) {
  const installments = loan?.installments || []
  const count = installments.length
  if (!count) return []

  const principal = Number(loan.principalAmount || loan.totalAmount) || 0
  const annualRate = Number(loan.interestRate) || 0
  const r = annualRate > 0 ? annualRate / 12 / 100 : 0

  if (r > 0 && principal > 0) {
    let balance = principal
    return installments.map((inst, idx) => {
      const amount = Number(inst.amount) || 0
      const interestPart = Math.max(0, Math.round(balance * r * 100) / 100)
      let principalPart = Math.round((amount - interestPart) * 100) / 100
      if (idx === count - 1) {
        principalPart = Math.max(0, Math.round(balance * 100) / 100)
      } else {
        principalPart = Math.max(0, Math.min(balance, principalPart))
      }
      balance = Math.max(0, Math.round((balance - principalPart) * 100) / 100)
      return {
        ...inst,
        principalPart,
        interestPart: Math.max(0, Math.round((amount - principalPart) * 100) / 100),
        openingBalance: Math.round((balance + principalPart) * 100) / 100,
        closingBalance: balance
      }
    })
  }

  // Fallback when interest rate is 0 or unspecified: infer total interest if scheduled sum > totalAmount
  const scheduledTotal = installments.reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
  const inferredInterestTotal = Math.max(0, scheduledTotal - principal)
  const perInstInterest = inferredInterestTotal > 0 ? inferredInterestTotal / count : 0
  let balance = principal > 0 ? principal : scheduledTotal

  return installments.map(inst => {
    const amount = Number(inst.amount) || 0
    const interestPart = Math.min(amount, Math.round(perInstInterest * 100) / 100)
    const principalPart = Math.max(0, Math.round((amount - interestPart) * 100) / 100)
    balance = Math.max(0, Math.round((balance - principalPart) * 100) / 100)
    return {
      ...inst,
      principalPart,
      interestPart,
      openingBalance: Math.round((balance + principalPart) * 100) / 100,
      closingBalance: balance
    }
  })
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

export function getInstallmentPaidAmount(installment, payments = []) {
  if (!installment) return 0
  if (Array.isArray(payments) && payments.length > 0) {
    const sum = payments
      .filter(p => p.installmentId === installment.id)
      .reduce((acc, p) => acc + (Number(p.amount) || 0), 0)
    if (sum > 0) return Math.round(sum * 100) / 100
  }
  return installment.paymentId ? Number(installment.amount) || 0 : 0
}

export function getInstallmentRemaining(installment, payments = []) {
  const paid = getInstallmentPaidAmount(installment, payments)
  return Math.max(0, Math.round(((Number(installment?.amount) || 0) - paid) * 100) / 100)
}

export function isInstallmentFullyPaid(installment, payments = []) {
  if (!installment) return false
  if (installment.paymentId) return true
  const paid = getInstallmentPaidAmount(installment, payments)
  return paid >= (Number(installment.amount) || 0) - 0.01
}

export function getInstallmentStatus(installment, today = localDateString(), payment = null, partialPaid = 0) {
  const due = parseDate(installment.dueDate)
  const current = parseDate(today)
  const amount = Number(installment.amount) || 0

  if (installment.paymentId && payment) {
    const isAdvance = payment.paymentType === 'Advance' ||
      (payment.paymentDate && payment.paymentDate < installment.dueDate)
    return due && current && isAdvance && current < due ? 'Advance' : 'Success'
  }

  if (installment.paymentId && !payment) {
    return 'Success'
  }

  if (partialPaid > 0 && partialPaid < amount - 0.01) {
    return 'Partial'
  }

  if (partialPaid > 0 && partialPaid >= amount - 0.01) {
    return 'Success'
  }

  if (!due || !current) return 'Upcoming'
  const days = Math.round((due - current) / 86400000)
  if (days < 0) return 'Overdue'
  if (days <= 5) return 'Pending'
  return 'Upcoming'
}

export function getDetailedInstallmentStatus(
  installment,
  today = localDateString(),
  payment = null,
  partialPaid = 0,
  reminderDays = 5
) {
  const due = parseDate(installment.dueDate)
  const current = parseDate(today)
  const amount = Number(installment.amount) || 0

  // Paid records ALWAYS take precedence over due date — never show overdue for already-paid EMIs.
  if (installment.paymentId && payment) {
    const isAdvance = payment.paymentType === 'Advance' ||
      (payment.paymentDate && payment.paymentDate < installment.dueDate)
    return due && current && isAdvance && current < due ? 'Advance' : 'Paid'
  }

  if (installment.paymentId && !payment) {
    return 'Paid'
  }

  if (partialPaid > 0 && partialPaid >= amount - 0.01) {
    const isAdvance = payment?.paymentType === 'Advance' ||
      (payment?.paymentDate && payment.paymentDate < installment.dueDate)
    return due && current && isAdvance && current < due ? 'Advance' : 'Paid'
  }

  if (partialPaid > 0 && partialPaid < amount - 0.01) {
    return 'Partial'
  }

  if (!due || !current) return 'Upcoming'
  const days = Math.round((due - current) / 86400000)
  if (days < 0) return 'Overdue'
  if (days === 0) return 'DueToday'
  if (days <= reminderDays) return 'Pending'
  return 'Upcoming'
}

export function getStatusLabel(status) {
  if (status === 'Success' || status === 'Paid') return 'Paid'
  if (status === 'DueToday') return 'Due Today'
  if (status === 'Partial') return 'Partial'
  if (status === 'Advance') return 'Advance'
  return status || 'Upcoming'
}

export function daysUntil(dateValue, today = localDateString()) {
  const date = parseDate(dateValue)
  const current = parseDate(today)
  if (!date || !current) return null
  return Math.round((date - current) / 86400000)
}

export function getRelativeDateLabel(dateValue, today = localDateString()) {
  const diff = daysUntil(dateValue, today)
  if (diff === null) return ''
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff > 1) return `In ${diff} days`
  return `${Math.abs(diff)} days ago`
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(Number(value) || 0)
}

export function formatCompactCurrency(value) {
  const num = Number(value) || 0
  const abs = Math.abs(num)
  const sign = num < 0 ? '-' : ''
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2).replace(/\.00$/, '')}Cr`
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2).replace(/\.00$/, '')}L`
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1).replace(/\.0$/, '')}K`
  return `${sign}₹${Math.round(abs)}`
}

export function getUnpaidInstallmentsForMonth(loans, month) {
  return loans.flatMap(loan => loan.installments
    .filter(installment => !installment.paymentId && installment.dueDate.slice(0, 7) === month)
    .map(installment => ({ ...installment, loan })))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}

export function buildPaymentsByInstallment(payments = []) {
  const map = new Map()
  for (const p of payments) {
    if (!p?.installmentId) continue
    const list = map.get(p.installmentId) || []
    list.push(p)
    map.set(p.installmentId, list)
  }
  return map
}

export function getLoanMetrics(loan, payments = [], today = localDateString()) {
  const amort = buildAmortizationSchedule(loan)
  const byInst = buildPaymentsByInstallment(payments)
  const isClosed = loan.status === 'closed'

  let paidCount = 0
  let partialCount = 0
  let overdueCount = 0
  let pendingCount = 0
  let advanceCount = 0
  let totalPaid = 0
  let principalPaid = 0
  let interestPaid = 0
  let scheduledTotal = 0
  let totalPrincipalScheduled = 0
  let totalInterestScheduled = 0
  let remainingAmount = 0

  for (const inst of amort) {
    const instAmount = Number(inst.amount) || 0
    scheduledTotal += instAmount
    totalPrincipalScheduled += inst.principalPart
    totalInterestScheduled += inst.interestPart

    const instPayments = byInst.get(inst.id) || []
    const paidSum = instPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
    const effectivePaid = inst.paymentId && paidSum === 0 ? instAmount : Math.min(instAmount, paidSum)
    const latestPayment = instPayments.length
      ? instPayments.slice().sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))[0]
      : null

    totalPaid += effectivePaid
    const paidRatio = instAmount > 0 ? Math.min(1, effectivePaid / instAmount) : 0
    principalPaid += inst.principalPart * paidRatio
    interestPaid += inst.interestPart * paidRatio

    const status = getInstallmentStatus(inst, today, latestPayment, effectivePaid)
    if (status === 'Success' || status === 'Advance') {
      paidCount += 1
      if (status === 'Advance') advanceCount += 1
    } else if (!isClosed) {
      remainingAmount += Math.max(0, instAmount - effectivePaid)
      if (status === 'Partial') partialCount += 1
      else if (status === 'Overdue') overdueCount += 1
      else if (status === 'Pending') pendingCount += 1
    }
  }

  const totalCount = amort.length
  const remainingCount = isClosed ? 0 : Math.max(0, totalCount - paidCount)
  const nextInstallment = isClosed
    ? null
    : amort.find(inst => {
        const instPayments = byInst.get(inst.id) || []
        const paidSum = instPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
        return !inst.paymentId && paidSum < (Number(inst.amount) || 0) - 0.01
      }) || null

  const progress = scheduledTotal > 0
    ? Math.min(100, Math.round((totalPaid / scheduledTotal) * 100))
    : (isClosed ? 100 : 0)

  const closureDate = isClosed
    ? (loan.closedAt || localDateString())
    : (amort.length ? amort[amort.length - 1].dueDate : null)

  return {
    paidCount,
    partialCount,
    overdueCount,
    pendingCount,
    advanceCount,
    totalCount,
    remainingCount,
    totalPaid: Math.round(totalPaid * 100) / 100,
    remainingAmount: Math.round(remainingAmount * 100) / 100,
    principalPaid: Math.round(principalPaid * 100) / 100,
    interestPaid: Math.round(interestPaid * 100) / 100,
    scheduledTotal: Math.round(scheduledTotal * 100) / 100,
    totalPrincipalScheduled: Math.round(totalPrincipalScheduled * 100) / 100,
    totalInterestScheduled: Math.round(totalInterestScheduled * 100) / 100,
    progress,
    nextInstallment,
    closureDate,
    isClosed: isClosed || (totalCount > 0 && paidCount === totalCount),
    amortization: amort
  }
}

export function summarize(loans, payments, today = localDateString(), reminderDays = 5) {
  const paymentMap = new Map(payments.map(payment => [payment.id, payment]))
  const paymentsByInstallment = buildPaymentsByInstallment(payments)
  const installments = loans.flatMap(loan => loan.installments.map(item => {
    const instPayments = paymentsByInstallment.get(item.id) || []
    const paidAmount = instPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) ||
      (item.paymentId ? Number(item.amount) || 0 : 0)
    const remainingAmount = Math.max(0, Math.round(((Number(item.amount) || 0) - paidAmount) * 100) / 100)
    const primaryPayment = paymentMap.get(item.paymentId) || (instPayments.length ? instPayments[0] : null)
    const status = getInstallmentStatus(item, today, primaryPayment, paidAmount)
    const detailedStatus = getDetailedInstallmentStatus(item, today, primaryPayment, paidAmount, reminderDays)
    return { ...item, loan, paidAmount, remainingAmount, instPayments, status, detailedStatus, primaryPayment }
  }))

  const activeLoans = loans.filter(loan => loan.status !== 'closed')
  const totalLoan = loans.reduce((sum, loan) => sum + (Number(loan.totalAmount) || 0), 0)
  const totalPaid = payments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0)
  const unpaid = installments.filter(item => !item.paymentId && item.loan.status !== 'closed' && item.remainingAmount > 0.01)

  const dueSoon = unpaid.filter(item => {
    const days = daysUntil(item.dueDate, today)
    return days !== null && days >= 0 && days <= reminderDays
  })

  const overdue = installments.filter(item => item.loan.status !== 'closed' && item.detailedStatus === 'Overdue')
  const dueToday = installments.filter(item => item.loan.status !== 'closed' && item.detailedStatus === 'DueToday')
  const pending = installments.filter(item => item.loan.status !== 'closed' && item.status === 'Pending')
  const pendingOnly = installments.filter(item => item.loan.status !== 'closed' && item.detailedStatus === 'Pending')
  const partial = installments.filter(item => item.loan.status !== 'closed' && item.detailedStatus === 'Partial')
  const paid = installments.filter(item => item.detailedStatus === 'Paid' || item.detailedStatus === 'Advance')
  const advance = installments.filter(item => item.detailedStatus === 'Advance')
  const upcoming = installments.filter(item => item.loan.status !== 'closed' && item.detailedStatus === 'Upcoming')

  const pendingOverdue = installments.filter(item => {
    if (item.loan.status === 'closed') return false
    return item.status === 'Pending' || item.status === 'Overdue'
  })

  const remaining = Math.round(unpaid.reduce((sum, item) => sum + Number(item.remainingAmount), 0) * 100) / 100
  const totalScheduled = installments.reduce((sum, item) => sum + Number(item.amount || 0), 0)

  // Compute principal & interest totals across all loans
  let principalPaid = 0
  let interestPaid = 0
  let totalInterestScheduled = 0
  let totalPrincipalScheduled = 0
  let estimatedClosureDate = null

  for (const loan of loans) {
    const metrics = getLoanMetrics(loan, payments, today)
    principalPaid += metrics.principalPaid
    interestPaid += metrics.interestPaid
    totalInterestScheduled += metrics.totalInterestScheduled
    totalPrincipalScheduled += metrics.totalPrincipalScheduled
    if (!metrics.isClosed && metrics.closureDate) {
      if (!estimatedClosureDate || metrics.closureDate > estimatedClosureDate) {
        estimatedClosureDate = metrics.closureDate
      }
    }
  }

  return {
    totalLoan,
    totalScheduled: Math.round(totalScheduled * 100) / 100,
    monthlyCommitment: activeLoans.reduce((sum, loan) => sum + (Number(loan.emiAmount) || 0), 0),
    remaining,
    totalPaid: Math.round(totalPaid * 100) / 100,
    principalPaid: Math.round(principalPaid * 100) / 100,
    interestPaid: Math.round(interestPaid * 100) / 100,
    totalPrincipalScheduled: Math.round(totalPrincipalScheduled * 100) / 100,
    totalInterestScheduled: Math.round(totalInterestScheduled * 100) / 100,
    pendingOverdueCount: pendingOverdue.length,
    pendingCount: pending.length,
    pendingOnlyCount: pendingOnly.length,
    dueTodayCount: dueToday.length,
    overdueCount: overdue.length,
    partialCount: partial.length,
    paidCount: paid.length,
    upcomingCount: upcoming.length,
    advanceCount: advance.length,
    dueSoon,
    dueToday,
    overdue,
    pending,
    pendingOnly,
    partial,
    paid,
    advance,
    upcoming,
    activeLoansCount: activeLoans.length,
    closedLoansCount: loans.length - activeLoans.length,
    estimatedClosureDate,
    completion: totalLoan > 0 ? Math.min(100, Math.round((totalPaid / totalLoan) * 100)) : 0,
    installments,
    paymentMap,
    paymentsByInstallment
  }
}

export function computeAnalytics(loans, payments, { loanId = 'all', range = '12m', year = 'all', today = localDateString() } = {}) {
  const filteredLoans = loanId === 'all' ? loans : loans.filter(l => l.id === loanId)
  const loanIdSet = new Set(filteredLoans.map(l => l.id))
  const filteredPayments = payments.filter(p => loanIdSet.has(p.loanId))
  const todayDate = parseDate(today) || new Date()
  const currentYear = todayDate.getFullYear()
  const currentMonth = todayDate.getMonth()

  const summary = summarize(filteredLoans, filteredPayments, today)

  // Determine range window
  let monthsWindow = 12
  if (range === '6m') monthsWindow = 6
  else if (range === '3m') monthsWindow = 3
  else if (range === 'all') monthsWindow = 12

  const targetYear = year !== 'all' ? Number(year) : null

  const monthlyCashFlow = []
  if (targetYear) {
    for (let m = 0; m < 12; m++) {
      const key = `${targetYear}-${String(m + 1).padStart(2, '0')}`
      const monthLabel = new Date(targetYear, m, 1).toLocaleDateString('en-IN', { month: 'short' })
      const paid = filteredPayments
        .filter(p => p.paymentDate.startsWith(key))
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      const due = summary.installments
        .filter(i => i.dueDate.startsWith(key))
        .reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
      monthlyCashFlow.push({ key, label: monthLabel, paid: Math.round(paid), due: Math.round(due), pending: Math.max(0, Math.round(due - paid)) })
    }
  } else {
    for (let offset = monthsWindow - 1; offset >= 0; offset--) {
      const d = new Date(currentYear, currentMonth - offset, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const monthLabel = d.toLocaleDateString('en-IN', { month: 'short' })
      const paid = filteredPayments
        .filter(p => p.paymentDate.startsWith(key))
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      const due = summary.installments
        .filter(i => i.dueDate.startsWith(key))
        .reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
      monthlyCashFlow.push({ key, label: monthLabel, paid: Math.round(paid), due: Math.round(due), pending: Math.max(0, Math.round(due - paid)) })
    }
  }

  // Yearly loan expenses
  const yearSet = new Set([currentYear])
  for (const p of filteredPayments) {
    const y = Number(p.paymentDate?.slice(0, 4))
    if (y) yearSet.add(y)
  }
  for (const inst of summary.installments) {
    const y = Number(inst.dueDate?.slice(0, 4))
    if (y) yearSet.add(y)
  }
  const years = [...yearSet].sort((a, b) => a - b)
  const yearlyProgress = years.map(y => {
    const ys = String(y)
    const paid = filteredPayments
      .filter(p => p.paymentDate.startsWith(ys))
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    const scheduled = summary.installments
      .filter(i => i.dueDate.startsWith(ys))
      .reduce((sum, i) => sum + (Number(i.amount) || 0), 0)
    return { year: ys, paid: Math.round(paid), scheduled: Math.round(scheduled), remaining: Math.max(0, Math.round(scheduled - paid)) }
  })

  // Loan distribution
  const distribution = filteredLoans.map(loan => {
    const m = getLoanMetrics(loan, filteredPayments, today)
    return {
      id: loan.id,
      name: loan.name,
      category: loan.category || 'Other',
      totalAmount: Number(loan.totalAmount) || 0,
      remaining: m.remainingAmount,
      paid: m.totalPaid,
      emiAmount: Number(loan.emiAmount) || 0
    }
  })

  // Paid vs Pending vs Overdue status breakdown
  const statusBreakdown = [
    { name: 'Paid', value: Math.round(summary.paid.reduce((s, i) => s + i.paidAmount, 0)), count: summary.paidCount, color: 'success' },
    { name: 'Upcoming', value: Math.round(summary.upcoming.reduce((s, i) => s + i.remainingAmount, 0)), count: summary.upcomingCount, color: 'primary' },
    { name: 'Pending', value: Math.round(summary.pending.reduce((s, i) => s + i.remainingAmount, 0)), count: summary.pendingCount, color: 'warning' },
    { name: 'Partial', value: Math.round(summary.partial.reduce((s, i) => s + i.remainingAmount, 0)), count: summary.partialCount, color: 'info' },
    { name: 'Overdue', value: Math.round(summary.overdue.reduce((s, i) => s + i.remainingAmount, 0)), count: summary.overdueCount, color: 'danger' }
  ].filter(item => item.count > 0 || item.name === 'Paid' || item.name === 'Pending')

  // EMI payment consistency (on-time paid vs total matured installments)
  const matured = summary.installments.filter(i => i.dueDate <= today)
  const onTimeCount = matured.filter(i => {
    if (i.status !== 'Success' && i.status !== 'Advance') return false
    const payDate = i.primaryPayment?.paymentDate
    return !payDate || payDate <= i.dueDate
  }).length
  const consistency = matured.length > 0 ? Math.round((onTimeCount / matured.length) * 100) : (summary.paidCount > 0 ? 100 : 0)

  // Yearly total expense for selected year (or current year)
  const activeYearStr = String(targetYear || currentYear)
  const yearlyExpense = filteredPayments
    .filter(p => p.paymentDate.startsWith(activeYearStr))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

  // Principal vs Interest pie data
  const principalVsInterest = [
    { name: 'Principal Paid', value: Math.round(summary.principalPaid) },
    { name: 'Interest Paid', value: Math.round(summary.interestPaid) }
  ]

  // Loan-by-loan Principal vs Interest bar chart
  const principalInterestByLoan = filteredLoans.map(loan => {
    const m = getLoanMetrics(loan, filteredPayments, today)
    return {
      name: loan.name.length > 14 ? `${loan.name.slice(0, 12)}…` : loan.name,
      principal: Math.round(m.principalPaid),
      interest: Math.round(m.interestPaid),
      remaining: Math.round(m.remainingAmount)
    }
  })

  // Estimated months remaining to closure
  const monthsRemaining = summary.estimatedClosureDate
    ? Math.max(0, Math.round((parseDate(summary.estimatedClosureDate) - todayDate) / (86400000 * 30.44)))
    : 0

  return {
    summary,
    monthlyCashFlow,
    yearlyProgress,
    availableYears: years.map(String).reverse(),
    distribution,
    statusBreakdown,
    principalVsInterest,
    principalInterestByLoan,
    consistency,
    onTimeCount,
    maturedCount: matured.length,
    yearlyExpense: Math.round(yearlyExpense),
    activeYearLabel: activeYearStr,
    monthsRemaining,
    avgMonthlyPaid: monthlyCashFlow.length
      ? Math.round(monthlyCashFlow.reduce((s, m) => s + m.paid, 0) / monthlyCashFlow.length)
      : 0
  }
}

export function buildCalendarMonth(year, monthIndex, installments = [], today = localDateString()) {
  const firstDay = new Date(year, monthIndex, 1)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const leadingBlanks = firstDay.getDay() // 0 = Sun
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`

  const byDate = new Map()
  for (const inst of installments) {
    if (!inst.dueDate?.startsWith(monthKey)) continue
    const list = byDate.get(inst.dueDate) || []
    list.push(inst)
    byDate.set(inst.dueDate, list)
  }

  const cells = []
  for (let i = 0; i < leadingBlanks; i++) {
    cells.push({ empty: true, key: `blank-${i}` })
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${monthKey}-${String(day).padStart(2, '0')}`
    const items = byDate.get(dateStr) || []
    const statuses = new Set(items.map(i => i.detailedStatus || getDetailedInstallmentStatus(i, today, i.primaryPayment, i.paidAmount || 0)))
    // Priority: Overdue (Red) > DueToday (Orange) > Pending (Yellow) > Partial (Purple) > Upcoming (Blue) > Advance (Teal) > Paid (Green)
    let dotType = null
    if (statuses.has('Overdue')) dotType = 'overdue'
    else if (statuses.has('DueToday')) dotType = 'duetoday'
    else if (statuses.has('Pending')) dotType = 'pending'
    else if (statuses.has('Partial')) dotType = 'partial'
    else if (statuses.has('Upcoming')) dotType = 'upcoming'
    else if (statuses.has('Advance')) dotType = 'advance'
    else if (statuses.has('Paid') || statuses.has('Success')) dotType = 'paid'

    cells.push({
      empty: false,
      key: dateStr,
      day,
      date: dateStr,
      isToday: dateStr === today,
      items,
      dotType,
      statuses: [...statuses]
    })
  }
  return cells
}

export function groupInstallmentsByDate(installments = [], today = localDateString()) {
  const map = new Map()
  for (const inst of installments) {
    if (!inst?.dueDate) continue
    const list = map.get(inst.dueDate) || []
    list.push(inst)
    map.set(inst.dueDate, list)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({
      date,
      isToday: date === today,
      relativeLabel: getRelativeDateLabel(date, today),
      items,
      totalAmount: Math.round(items.reduce((s, i) => s + (Number(i.amount) || 0), 0) * 100) / 100,
      remainingAmount: Math.round(items.reduce((s, i) => s + (Number(i.remainingAmount) || 0), 0) * 100) / 100
    }))
}

export function buildYearOverview(year, installments = [], today = localDateString()) {
  const y = Number(year)
  return Array.from({ length: 12 }, (_, monthIndex) => {
    const key = `${y}-${String(monthIndex + 1).padStart(2, '0')}`
    const monthLabel = new Date(y, monthIndex, 1).toLocaleDateString('en-IN', { month: 'short' })
    const fullLabel = new Date(y, monthIndex, 1).toLocaleDateString('en-IN', { month: 'long' })
    const items = installments.filter(i => i.dueDate?.startsWith(key))
    const counts = { paid: 0, advance: 0, partial: 0, duetoday: 0, pending: 0, overdue: 0, upcoming: 0 }
    let scheduled = 0
    let paidAmt = 0
    for (const item of items) {
      const ds = item.detailedStatus || getDetailedInstallmentStatus(item, today, item.primaryPayment, item.paidAmount || 0)
      scheduled += Number(item.amount) || 0
      paidAmt += Number(item.paidAmount) || 0
      if (ds === 'Paid') counts.paid++
      else if (ds === 'Advance') counts.advance++
      else if (ds === 'Partial') counts.partial++
      else if (ds === 'DueToday') counts.duetoday++
      else if (ds === 'Pending') counts.pending++
      else if (ds === 'Overdue') counts.overdue++
      else counts.upcoming++
    }
    const progress = scheduled > 0 ? Math.min(100, Math.round((paidAmt / scheduled) * 100)) : 0
    return {
      monthIndex,
      key,
      monthLabel,
      fullLabel,
      total: items.length,
      counts,
      scheduled: Math.round(scheduled * 100) / 100,
      paidAmount: Math.round(paidAmt * 100) / 100,
      progress
    }
  })
}

export function validateBackup(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.loans) || !Array.isArray(data.payments)) {
    throw new Error('This file is not a valid EMI Master backup.')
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
    if (!entry || entry.loan.id !== payment.loanId) {
      throw new Error('The backup contains a payment that does not match its installment.')
    }
    // Allow partial payments where paymentId on installment is null, or full payment where it matches
    if (entry.installment.paymentId && entry.installment.paymentId !== payment.id && payment.paymentType !== 'Partial') {
      const hasLinked = data.payments.some(p => p.id === entry.installment.paymentId && p.installmentId === entry.installment.id)
      if (!hasLinked) {
        throw new Error('The backup contains a payment that does not match its installment.')
      }
    }
  }
  for (const { installment } of installmentsById.values()) {
    if (installment.paymentId && !paymentIds.has(installment.paymentId)) {
      throw new Error('The backup contains an installment linked to a missing payment.')
    }
  }
  return {
    companies,
    loans: data.loans,
    payments: data.payments,
    profile: data.profile || null,
    notifications: data.notifications || null
  }
}
