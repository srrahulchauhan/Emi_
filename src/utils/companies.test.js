import { describe, expect, it } from 'vitest'
import { linkLoansToCompanies } from './companies.js'

describe('company profile links', () => {
  it('creates one profile for loans with the same lender, ignoring letter case', () => {
    const loans = [
      { id: 'home', lender: 'HDFC Bank' },
      { id: 'car', lender: 'hdfc bank' },
      { id: 'bike', lender: 'Axis Bank' }
    ]

    const result = linkLoansToCompanies(loans)

    expect(result.companies).toHaveLength(2)
    expect(result.loans[0].companyId).toBe(result.loans[1].companyId)
    expect(result.loans[2].companyId).not.toBe(result.loans[0].companyId)
    expect(result.loans[1].lender).toBe('HDFC Bank')
  })

  it('preserves existing profile IDs and keeps explicitly unassigned loans unassigned', () => {
    const company = { id: 'company-1', name: 'HDFC Bank' }
    const loans = [
      { id: 'home', lender: 'HDFC Bank', companyId: 'company-1' },
      { id: 'personal', lender: '', companyId: null },
      { id: 'deleted-profile', lender: 'Closed Bank', companyId: null }
    ]

    const result = linkLoansToCompanies(loans, [company])

    expect(result.companies).toEqual([company])
    expect(result.loans.map(loan => loan.companyId)).toEqual(['company-1', null, null])
    expect(result.companies).toEqual([company])
  })
})
