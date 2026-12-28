import { describe, expect, it } from 'vitest'
import {
  addMonthsClamped,
  buildAmortizationSchedule,
  buildCalendarMonth,
  buildYearOverview,
  calculateMonthlyEmi,
  computeAnalytics,
  createInstallments,
  getDetailedInstallmentStatus,
  getInstallmentStatus,
  getRelativeDateLabel,
  getUnpaidInstallmentsForMonth,
  groupInstallmentsByDate,
  summarize,
  validateBackup
} from './emi.js'

describe('EMI schedule and balances', () => {
  it('clamps each monthly installment to the last valid day', () => {
    expect(addMonthsClamped('2024-01-31', 1)).toBe('2024-02-29')
    expect(addMonthsClamped('2024-01-31', 2)).toBe('2024-03-31')
    expect(addMonthsClamped('2023-01-31', 1)).toBe('2023-02-28')
  })

  it('categorizes reminders at five days, today, and overdue', () => {
    const due = date => ({ dueDate: date, paymentId: null })
    expect(getInstallmentStatus(due('2025-06-16'), '2025-06-10')).toBe('Upcoming')
    expect(getInstallmentStatus(due('2025-06-15'), '2025-06-10')).toBe('Pending')
    expect(getInstallmentStatus(due('2025-06-10'), '2025-06-10')).toBe('Pending')
    expect(getInstallmentStatus(due('2025-06-09'), '2025-06-10')).toBe('Overdue')
  })

  it('assigns all 7 detailed statuses accurately and never marks paid EMIs overdue', () => {
    const base = date => ({ dueDate: date, amount: 1000, paymentId: null })
    expect(getDetailedInstallmentStatus(base('2026-12-20'), '2026-12-10')).toBe('Upcoming')
    expect(getDetailedInstallmentStatus(base('2026-12-15'), '2026-12-10')).toBe('Pending')
    expect(getDetailedInstallmentStatus(base('2026-12-10'), '2026-12-10')).toBe('DueToday')
    expect(getDetailedInstallmentStatus(base('2026-12-09'), '2026-12-10')).toBe('Overdue')
    expect(getDetailedInstallmentStatus(base('2026-12-10'), '2026-12-10', null, 400)).toBe('Partial')
    expect(getDetailedInstallmentStatus(
      { dueDate: '2026-12-20', amount: 1000, paymentId: 'p1' },
      '2026-12-10',
      { id: 'p1', paymentDate: '2026-12-09', paymentType: 'Advance' }
    )).toBe('Advance')
    // Past due date with payment record must ALWAYS be Paid, never Overdue
    expect(getDetailedInstallmentStatus(
      { dueDate: '2026-11-01', amount: 1000, paymentId: 'p2' },
      '2026-12-10',
      { id: 'p2', paymentDate: '2026-11-05', paymentType: 'Regular' }
    )).toBe('Paid')
  })

  it('computes relative date labels, timeline groups, and 12-month year overview', () => {
    expect(getRelativeDateLabel('2026-12-10', '2026-12-10')).toBe('Today')
    expect(getRelativeDateLabel('2026-12-11', '2026-12-10')).toBe('Tomorrow')
    expect(getRelativeDateLabel('2026-12-09', '2026-12-10')).toBe('Yesterday')
    expect(getRelativeDateLabel('2026-12-14', '2026-12-10')).toBe('In 4 days')
    expect(getRelativeDateLabel('2026-12-07', '2026-12-10')).toBe('3 days ago')

    const items = [
      { id: 'a', dueDate: '2026-12-10', amount: 500, remainingAmount: 500, paidAmount: 0, detailedStatus: 'DueToday' },
      { id: 'b', dueDate: '2026-12-10', amount: 700, remainingAmount: 0, paidAmount: 700, detailedStatus: 'Paid' },
      { id: 'c', dueDate: '2026-01-05', amount: 1000, remainingAmount: 1000, paidAmount: 0, detailedStatus: 'Overdue' }
    ]
    const groups = groupInstallmentsByDate(items, '2026-12-10')
    expect(groups).toHaveLength(2)
    expect(groups[1].totalAmount).toBe(1200)
    expect(groups[1].isToday).toBe(true)

    const overview = buildYearOverview(2026, items, '2026-12-10')
    expect(overview).toHaveLength(12)
    expect(overview[0].counts.overdue).toBe(1)
    expect(overview[11].counts.duetoday).toBe(1)
    expect(overview[11].counts.paid).toBe(1)
  })

  it('changes an advance payment to success on its due date', () => {
    const item = { dueDate: '2025-06-15', paymentId: 'p1' }
    const payment = { id: 'p1', paymentDate: '2025-06-01' }
    expect(getInstallmentStatus(item, '2025-06-14', payment)).toBe('Advance')
    expect(getInstallmentStatus(item, '2025-06-15', payment)).toBe('Success')
  })

  it('recognizes an explicitly marked advance payment', () => {
    const item = { dueDate: '2025-06-15', paymentId: 'p1' }
    const payment = { id: 'p1', paymentDate: '2025-06-01', paymentType: 'Advance' }
    expect(getInstallmentStatus(item, '2025-06-10', payment)).toBe('Advance')
  })

  it('detects partial payments accurately until full amount is paid', () => {
    const item = { dueDate: '2025-06-15', amount: 1000, paymentId: null }
    expect(getInstallmentStatus(item, '2025-06-10', null, 400)).toBe('Partial')
    expect(getInstallmentStatus(item, '2025-06-10', null, 1000)).toBe('Success')
  })

  it('retains installment IDs and payments when regenerating a schedule', () => {
    const prior = [{ id: 'i1', number: 1, dueDate: '2025-01-01', amount: 10, paymentId: 'p1' }]
    const next = createInstallments('2025-02-01', 2, 12, prior)
    expect(next[0]).toMatchObject({ id: 'i1', paymentId: 'p1', dueDate: '2025-02-01', amount: 12 })
    expect(next[1].dueDate).toBe('2025-03-01')
  })

  it('recalculates unpaid balance and paid total without double counting', () => {
    const loans = [{ totalAmount: 100, emiAmount: 50, installments: [
      { id: 'i1', number: 1, dueDate: '2025-01-01', amount: 50, paymentId: 'p1' },
      { id: 'i2', number: 2, dueDate: '2025-02-01', amount: 50, paymentId: null }
    ] }]
    const payments = [{ id: 'p1', installmentId: 'i1', paymentDate: '2025-01-01', amount: 50 }]
    expect(summarize(loans, payments, '2025-01-15')).toMatchObject({ remaining: 50, totalPaid: 50, completion: 50 })
  })

  it('handles partial payment totals in summarize without losing remaining balance', () => {
    const loans = [{ id: 'l1', totalAmount: 1000, emiAmount: 500, installments: [
      { id: 'i1', number: 1, dueDate: '2025-06-05', amount: 500, paymentId: null },
      { id: 'i2', number: 2, dueDate: '2025-07-05', amount: 500, paymentId: null }
    ] }]
    const payments = [{ id: 'p1', loanId: 'l1', installmentId: 'i1', paymentDate: '2025-06-03', amount: 200, paymentType: 'Partial' }]
    const result = summarize(loans, payments, '2025-06-04')
    expect(result.totalPaid).toBe(200)
    expect(result.remaining).toBe(800)
    expect(result.partialCount).toBe(1)
  })

  it('returns only unpaid installments for the selected month in due-date order', () => {
    const loan = {
      name: 'Home loan',
      installments: [
        { id: 'i1', number: 1, dueDate: '2025-06-20', amount: 50, paymentId: null },
        { id: 'i2', number: 2, dueDate: '2025-06-05', amount: 40, paymentId: null },
        { id: 'i3', number: 3, dueDate: '2025-06-01', amount: 30, paymentId: 'p1' },
        { id: 'i4', number: 4, dueDate: '2026-06-01', amount: 20, paymentId: null }
      ]
    }

    expect(getUnpaidInstallmentsForMonth([loan], '2025-06')).toEqual([
      { ...loan.installments[1], loan },
      { ...loan.installments[0], loan }
    ])
  })

  it('calculates reducing-balance EMI accurately', () => {
    expect(calculateMonthlyEmi(100000, 12, 12)).toBeCloseTo(8884.88, 1)
    expect(calculateMonthlyEmi(120000, 0, 12)).toBe(10000)
    expect(calculateMonthlyEmi(0, 10, 12)).toBe(0)
  })

  it('builds amortization schedule summing to principal', () => {
    const loan = {
      principalAmount: 100000,
      totalAmount: 100000,
      interestRate: 12,
      installments: Array.from({ length: 12 }, (_, i) => ({
        id: `i${i + 1}`,
        number: i + 1,
        dueDate: addMonthsClamped('2026-01-05', i),
        amount: 8884.88,
        paymentId: null
      }))
    }
    const schedule = buildAmortizationSchedule(loan)
    const principalSum = schedule.reduce((s, i) => s + i.principalPart, 0)
    expect(principalSum).toBeCloseTo(100000, 0)
    expect(schedule[schedule.length - 1].closingBalance).toBe(0)
  })

  it('computes analytics and smart calendar dots correctly', () => {
    const loans = [{
      id: 'l1',
      name: 'Car Loan',
      totalAmount: 100000,
      principalAmount: 100000,
      interestRate: 10,
      emiAmount: 10000,
      installments: [
        { id: 'i1', number: 1, dueDate: '2026-06-05', amount: 10000, paymentId: 'p1' },
        { id: 'i2', number: 2, dueDate: '2026-06-20', amount: 10000, paymentId: null }
      ]
    }]
    const payments = [
      { id: 'p1', loanId: 'l1', installmentId: 'i1', dueDate: '2026-06-05', paymentDate: '2026-06-04', amount: 10000, method: 'UPI' }
    ]
    const analytics = computeAnalytics(loans, payments, { today: '2026-06-10' })
    expect(analytics.consistency).toBe(100)
    const cells = buildCalendarMonth(2026, 5, analytics.summary.installments, '2026-06-10')
    expect(cells.find(c => !c.empty && c.day === 5).dotType).toBe('paid')
    expect(cells.find(c => !c.empty && c.day === 20).dotType).toBe('upcoming')
  })

  it('validates backups containing partial payments', () => {
    const backup = {
      version: 1,
      companies: [{ id: 'c1', name: 'HDFC' }],
      loans: [{
        id: 'l1',
        companyId: 'c1',
        name: 'Test',
        totalAmount: 1000,
        emiAmount: 1000,
        installments: [{ id: 'i1', number: 1, dueDate: '2026-01-05', amount: 1000, paymentId: null }]
      }],
      payments: [
        { id: 'p1', loanId: 'l1', installmentId: 'i1', dueDate: '2026-01-05', paymentDate: '2026-01-04', amount: 400, paymentType: 'Partial', method: 'UPI' }
      ]
    }
    expect(validateBackup(backup).payments).toHaveLength(1)
  })
})
