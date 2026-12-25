export function linkLoansToCompanies(loans, savedCompanies = []) {
  const companies = []
  const companiesById = new Map()
  const companiesByName = new Map()

  for (const company of savedCompanies) {
    if (!company || typeof company.id !== 'string' || typeof company.name !== 'string' ||
        !company.name.trim() || companiesById.has(company.id)) continue
    const normalizedName = company.name.trim().toLocaleLowerCase()
    if (companiesByName.has(normalizedName)) continue
    const normalized = { ...company, name: company.name.trim() }
    companies.push(normalized)
    companiesById.set(normalized.id, normalized)
    companiesByName.set(normalizedName, normalized)
  }

  const linkedLoans = loans.map(loan => {
    if (loan.companyId === null) return { ...loan, companyId: null }
    const lender = typeof loan.lender === 'string' ? loan.lender.trim() : ''
    const linkedCompany = companiesById.get(loan.companyId) ||
      (lender ? companiesByName.get(lender.toLocaleLowerCase()) : null)

    if (!linkedCompany && lender) {
      const company = { id: crypto.randomUUID(), name: lender }
      companies.push(company)
      companiesById.set(company.id, company)
      companiesByName.set(company.name.toLocaleLowerCase(), company)
      return { ...loan, companyId: company.id, lender: company.name }
    }

    return linkedCompany
      ? { ...loan, companyId: linkedCompany.id, lender: linkedCompany.name }
      : { ...loan, companyId: null }
  })

  return { companies, loans: linkedLoans }
}
