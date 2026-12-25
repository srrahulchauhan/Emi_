import { describe, expect, it } from 'vitest'
import { addMonthsClamped, createInstallments, getInstallmentStatus, getUnpaidInstallmentsForMonth, summarize } from './emi.js'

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
})
