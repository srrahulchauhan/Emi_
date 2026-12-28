import { formatCurrency, formatDate, getLoanMetrics, getStatusLabel, summarize } from './emi.js'

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

/**
 * Generates a crisp Apple-styled printable PDF report and triggers the browser PDF print dialog.
 * Zero external dependencies, works offline on Desktop, iOS Safari, and Android Chrome.
 */
export function exportPdfReport({ loans = [], payments = [], profile = {} }) {
  const summary = summarize(loans, payments)
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  const loanRows = loans.map(loan => {
    const m = getLoanMetrics(loan, payments)
    return `
      <tr>
        <td><strong>${escapeHtml(loan.name)}</strong><div class="sub">${escapeHtml(loan.lender || '—')} · ${escapeHtml(loan.category || 'Loan')}</div></td>
        <td class="num">${escapeHtml(formatCurrency(loan.totalAmount))}</td>
        <td class="num">${escapeHtml(formatCurrency(loan.emiAmount))}</td>
        <td class="num">${m.paidCount} / ${m.totalCount}</td>
        <td class="num">${escapeHtml(formatCurrency(m.remainingAmount))}</td>
        <td>${m.isClosed ? 'Closed' : (m.nextInstallment ? escapeHtml(formatDate(m.nextInstallment.dueDate)) : 'Completed')}</td>
      </tr>`
  }).join('')

  const paymentRows = payments
    .slice()
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    .slice(0, 150)
    .map(p => {
      const loan = loans.find(l => l.id === p.loanId)
      const label = p.paymentType === 'Partial' ? 'Partial' : getStatusLabel(p.paymentType === 'Advance' ? 'Advance' : 'Success')
      return `
        <tr>
          <td>${escapeHtml(formatDate(p.paymentDate))}</td>
          <td><strong>${escapeHtml(loan?.name || p.loanName)}</strong><div class="sub">Installment #${escapeHtml(p.installmentNumber)}</div></td>
          <td>${escapeHtml(p.method)}</td>
          <td>${escapeHtml(p.reference || '—')}</td>
          <td><span class="badge">${escapeHtml(label)}</span></td>
          <td class="num">${escapeHtml(formatCurrency(p.amount))}</td>
        </tr>`
    }).join('')

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>EMI Master Report — ${escapeHtml(new Date().toISOString().slice(0, 10))}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif;
      color: #171717;
      margin: 0;
      padding: 24px;
      background: #FFFFFF;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1.5px solid #E5E7EB;
      padding-bottom: 16px;
      margin-bottom: 20px;
    }
    .brand { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; color: #171717; }
    .brand span { color: #6366F1; }
    .meta { text-align: right; font-size: 12px; color: #6B7280; }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 24px;
    }
    .stat {
      background: #F5F5F7;
      border-radius: 14px;
      padding: 12px 14px;
    }
    .stat label { display: block; font-size: 11px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
    .stat strong { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
    h2 { font-size: 14px; font-weight: 700; margin: 22px 0 10px; letter-spacing: -0.01em; color: #171717; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th {
      text-align: left;
      padding: 9px 10px;
      background: #F5F5F7;
      color: #4B5563;
      font-weight: 600;
      border-bottom: 1px solid #E5E7EB;
    }
    td { padding: 9px 10px; border-bottom: 1px solid #F3F4F6; vertical-align: top; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .sub { font-size: 11px; color: #6B7280; margin-top: 2px; }
    .badge {
      display: inline-block;
      background: #EEF2FF;
      color: #4F46E5;
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .footer { margin-top: 28px; font-size: 11px; color: #9CA3AF; text-align: center; }
    @media print {
      body { padding: 0; }
      .stat { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .badge { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">EMI <span>Master</span></div>
      <div style="font-size:12px;color:#6B7280;margin-top:4px;">Personal Loan &amp; Repayment Statement${profile?.name ? ` · ${escapeHtml(profile.name)}` : ''}</div>
    </div>
    <div class="meta">
      <div>Generated on ${escapeHtml(generatedAt)}</div>
      <div>Currency: INR (₹)</div>
    </div>
  </div>

  <div class="summary-grid">
    <div class="stat"><label>Total Loan</label><strong>${escapeHtml(formatCurrency(summary.totalLoan))}</strong></div>
    <div class="stat"><label>Amount Paid</label><strong style="color:#16A34A">${escapeHtml(formatCurrency(summary.totalPaid))}</strong></div>
    <div class="stat"><label>Outstanding</label><strong style="color:#6366F1">${escapeHtml(formatCurrency(summary.remaining))}</strong></div>
    <div class="stat"><label>Monthly EMI</label><strong>${escapeHtml(formatCurrency(summary.monthlyCommitment))}</strong></div>
  </div>

  <h2>Loan Portfolio (${loans.length})</h2>
  ${loans.length ? `
  <table>
    <thead>
      <tr><th>Loan</th><th class="num">Total</th><th class="num">Monthly EMI</th><th class="num">Progress</th><th class="num">Remaining</th><th>Next Due</th></tr>
    </thead>
    <tbody>${loanRows}</tbody>
  </table>` : '<p style="font-size:12px;color:#6B7280;">No loans recorded yet.</p>'}

  <h2>Recent Payment History (${payments.length})</h2>
  ${payments.length ? `
  <table>
    <thead>
      <tr><th>Date</th><th>Loan / Installment</th><th>Method</th><th>Reference</th><th>Type</th><th class="num">Amount</th></tr>
    </thead>
    <tbody>${paymentRows}</tbody>
  </table>` : '<p style="font-size:12px;color:#6B7280;">No payments recorded yet.</p>'}

  <div class="footer">Generated locally by EMI Master. No data was transmitted to external servers.</div>
</body>
</html>`

  const win = window.open('', '_blank', 'width=960,height=720')
  if (!win) {
    // Fallback: download printable HTML report if popups are blocked
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `emi-master-report-${new Date().toISOString().slice(0, 10)}.html`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    return false
  }
  win.document.open()
  win.document.write(html)
  win.document.close()
  win.focus()
  window.setTimeout(() => {
    try { win.print() } catch { /* ignore */ }
  }, 350)
  return true
}
