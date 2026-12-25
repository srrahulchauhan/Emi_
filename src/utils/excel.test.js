import { describe, expect, it } from 'vitest'
import { buildCsvReport } from './excel.js'

describe('buildCsvReport', () => {
  it('includes companies, loans, and payments in separate CSV sections', () => {
    const csv = buildCsvReport({
      companies: [{ id: 'c1', name: 'HDFC' }],
      loans: [{ id: 'l1', companyId: 'c1', name: 'Home', totalAmount: 100000, emiAmount: 5000, installmentsCount: 20 }],
      payments: [{ loanName: 'Home', installmentNumber: 1, amount: 5000, paymentDate: '2026-01-01', dueDate: '2026-01-05', method: 'UPI' }]
    })

    expect(csv).toContain('COMPANIES')
    expect(csv).toContain('"HDFC"')
    expect(csv).toContain('LOANS')
    expect(csv).toContain('"Home"')
    expect(csv).toContain('PAYMENTS')
    expect(csv).toContain('"5000"')
  })

  it('escapes CSV quotes and formula-like values', () => {
    const csv = buildCsvReport({
      companies: [{ name: '=SUM(1,2)' }],
      loans: [],
      payments: []
    })

    expect(csv).toContain('"\'=SUM(1,2)"')
  })
})
