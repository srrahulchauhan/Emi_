function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export function exportExcelReport(filename, { title, generatedAt = new Date(), sections = [] }) {
  const tableSections = sections.map(section => {
    const header = (section.headers || []).map(header =>
      `<th>${escapeHtml(header)}</th>`
    ).join('')
    const body = (section.rows || []).map(row =>
      `<tr>${row.map((cell, index) => {
        const type = section.numberColumns?.includes(index) ? ' class="number"' : ''
        return `<td${type}>${escapeHtml(cell)}</td>`
      }).join('')}</tr>`
    ).join('')
    const widths = (section.widths || []).map(width =>
      `<col style="width:${width}px">`
    ).join('')

    return `
      <table class="report-section">
        <caption>${escapeHtml(section.title)}</caption>
        ${widths ? `<colgroup>${widths}</colgroup>` : ''}
        <thead><tr>${header}</tr></thead>
        <tbody>${body}</tbody>
      </table>`
  }).join('')

  const html = `<!DOCTYPE html>
  <html xmlns:o="urn:schemas-microsoft-com:office:office"
        xmlns:x="urn:schemas-microsoft-com:office:excel"
        xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <meta charset="UTF-8">
    <meta name="ProgId" content="Excel.Sheet">
    <meta name="Generator" content="EMI Manager">
    <style>
      body { font-family: Arial, sans-serif; color: #202536; }
      .report-title { background: #6657e8; color: #ffffff; font-size: 20px; font-weight: bold; padding: 14px; }
      .generated { color: #697080; font-size: 11px; padding: 8px 2px 14px; }
      .report-section { border-collapse: collapse; width: 100%; margin: 0 0 24px; }
      .report-section caption { background: #f0eeff; color: #5243d3; border: 1px solid #dcd8fb; border-bottom: none; font-size: 13px; font-weight: bold; padding: 9px; text-align: left; }
      .report-section th { background: #6657e8; color: #ffffff; border: 1px solid #5243d3; font-size: 11px; padding: 8px; text-align: left; }
      .report-section td { border: 1px solid #dfe3ec; font-size: 11px; padding: 7px 8px; vertical-align: top; }
      .report-section tbody tr:nth-child(even) td { background: #f7f8fc; }
      .report-section td.number { text-align: right; mso-number-format:"0.00"; }
    </style>
  </head>
  <body>
    <table style="width:100%;border-collapse:collapse">
      <tr><td class="report-title">${escapeHtml(title)}</td></tr>
      <tr><td class="generated">Generated on ${escapeHtml(generatedAt.toLocaleString('en-IN'))}</td></tr>
    </table>
    ${tableSections}
  </body>
  </html>`

  const blob = new Blob(['\uFEFF', html], { type: 'application/vnd.ms-excel;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 100)
}

export function buildCsvReport({ companies = [], loans = [], payments = [] }) {
  const escapeCsv = value => {
    let text = String(value ?? '')
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
  }
  const csvRows = [
    ['EMIWISE GOOGLE SHEETS EXPORT'],
    ['Generated on', new Date().toLocaleString('en-IN')],
    [],
    ['COMPANIES'],
    ['Company name', 'Lender', 'Email', 'Phone', 'Address', 'Notes']
  ]

  companies.forEach(company => {
    csvRows.push([
      company.name,
      company.lender || '',
      company.email || '',
      company.phone || '',
      company.address || '',
      company.notes || ''
    ])
  })

  csvRows.push([], ['LOANS'], [
    'Loan name', 'Company', 'Lender', 'Total amount', 'Monthly EMI',
    'Installments', 'First due date', 'Notes'
  ])
  loans.forEach(loan => {
    const company = companies.find(item => item.id === loan.companyId)
    csvRows.push([
      loan.name,
      company?.name || '',
      loan.lender || '',
      loan.totalAmount,
      loan.emiAmount,
      loan.installments?.length || loan.installmentsCount || 0,
      loan.firstDueDate || '',
      loan.notes || ''
    ])
  })

  csvRows.push([], ['PAYMENTS'], [
    'Loan name', 'Installment', 'Amount', 'Payment date', 'Due date',
    'Payment type', 'Method', 'Reference', 'Notes'
  ])
  payments
    .slice()
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    .forEach(payment => {
      csvRows.push([
        payment.loanName,
        payment.installmentNumber,
        payment.amount,
        payment.paymentDate,
        payment.dueDate,
        payment.paymentType || (payment.paymentDate < payment.dueDate ? 'Advance' : 'Regular'),
        payment.method,
        payment.reference || '',
        payment.notes || ''
      ])
    })

  return csvRows.map(row => row.map(escapeCsv).join(',')).join('\r\n')
}

export function exportGoogleSheetsCsv(filename, data) {
  const blob = new Blob(['\uFEFF', buildCsvReport(data)], {
    type: 'text/csv;charset=utf-8'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 100)
}
