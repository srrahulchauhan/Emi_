import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart3,
  CalendarCheck2,
  Percent,
  ShieldCheck,
  TrendingUp,
  Wallet
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import {
  computeAnalytics,
  formatCompactCurrency,
  formatCurrency,
  formatShortDate
} from '../utils/emi.js'
import { ChartTooltip, EmptyState, ProgressRing } from '../components/UI.jsx'

const PIE_LIGHT = ['#6366F1', '#16A34A', '#D97706', '#2563EB', '#EC4899', '#14B8A6']
const PIE_DARK = ['#A5B4FC', '#34D399', '#FBBF24', '#60A5FA', '#F472B6', '#2DD4BF']

export default function Analytics({ loans, payments, theme, onAddLoan }) {
  const [loanFilter, setLoanFilter] = useState('all')
  const [range, setRange] = useState('12m') // 3m | 6m | 12m
  const [year, setYear] = useState('all')

  const isDark = theme === 'dark'
  const palette = isDark ? PIE_DARK : PIE_LIGHT
  const primary = isDark ? '#A5B4FC' : '#6366F1'
  const success = isDark ? '#34D399' : '#16A34A'
  const warning = isDark ? '#FBBF24' : '#D97706'
  const danger = isDark ? '#FB7185' : '#DC2626'

  const data = useMemo(
    () => computeAnalytics(loans, payments, { loanId: loanFilter, range, year }),
    [loans, payments, loanFilter, range, year]
  )
  const { summary } = data

  const statusColorMap = {
    success,
    primary,
    warning,
    info: '#3B82F6',
    danger
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div>
          <p className="text-[12.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
            Insights computed live from your saved loans &amp; payments
          </p>
          <h1 className="text-[28px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
            Analytics
          </h1>
        </div>
      </header>

      {loans.length === 0 ? (
        <div className="ios-card">
          <EmptyState
            icon={BarChart3}
            title="No analytics data yet"
            description="Add a loan and record payments to explore cash flow, interest paid, consistency score, and closure predictions."
            actionLabel="Add New Loan"
            onAction={onAddLoan}
          />
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="ios-card p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-full shrink-0" style={{ background: 'var(--card-subtle)' }}>
              {[
                { id: '3m', label: '3M' },
                { id: '6m', label: '6M' },
                { id: '12m', label: '12M' }
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => { setYear('all'); setRange(opt.id) }}
                  className="relative px-4 py-1.5 rounded-full text-[12.5px] font-semibold cursor-pointer border-0 bg-transparent transition-colors"
                  style={{ color: year === 'all' && range === opt.id ? 'var(--primary-ink)' : 'var(--text-muted)' }}
                >
                  {year === 'all' && range === opt.id && (
                    <motion.span
                      layoutId="analytics-range-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'var(--primary)' }}
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full sm:w-[340px]">
              <select
                className="ios-input min-w-0"
                value={year}
                onChange={e => setYear(e.target.value)}
                aria-label="Filter by year"
              >
                <option value="all">Rolling Window</option>
                {data.availableYears.map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
              <select
                className="ios-input min-w-0"
                value={loanFilter}
                onChange={e => setLoanFilter(e.target.value)}
                aria-label="Filter by loan"
              >
                <option value="all">All Loans</option>
                {loans.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          </div>

          {/* Key Metric Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: 'Monthly Expenditure', value: formatCurrency(summary.monthlyCommitment), sub: `Avg paid: ${formatCompactCurrency(data.avgMonthlyPaid)}`, icon: Wallet, color: primary, soft: 'var(--primary-soft)' },
              { label: `${data.activeYearLabel} Loan Expenses`, value: formatCurrency(data.yearlyExpense), sub: 'Recorded payments', icon: TrendingUp, color: success, soft: 'var(--success-soft)' },
              { label: 'Total Interest Paid', value: formatCurrency(summary.interestPaid), sub: `of ${formatCompactCurrency(summary.totalInterestScheduled)} est.`, icon: Percent, color: warning, soft: 'var(--warning-soft)' },
              { label: 'Principal Paid', value: formatCurrency(summary.principalPaid), sub: `of ${formatCompactCurrency(summary.totalPrincipalScheduled)}`, icon: ShieldCheck, color: primary, soft: 'var(--primary-soft)' }
            ].map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="ios-card p-3.5 sm:p-5 min-w-0"
              >
                <span className="w-9 h-9 rounded-[13px] flex items-center justify-center mb-3" style={{ background: card.soft, color: card.color }}>
                  <card.icon size={18} />
                </span>
                <span className="block text-[11px] sm:text-[11.5px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>{card.label}</span>
                <strong className="block text-[17px] sm:text-[21px] font-bold tabular-nums tracking-tight mt-0.5 truncate" style={{ color: 'var(--text)' }}>
                  {card.value}
                </strong>
                <span className="block text-[11px] sm:text-[11.5px] mt-1 truncate" style={{ color: 'var(--text-muted)' }}>{card.sub}</span>
              </motion.div>
            ))}
          </section>

          {/* Consistency & Loan Closure Prediction Row */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="ios-card p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: 'var(--success)' }}>
                  <ShieldCheck size={14} className="shrink-0" /> Payment Consistency
                </span>
                <h2 className="text-[26px] sm:text-[28px] font-bold tabular-nums tracking-tight mt-1" style={{ color: 'var(--text)' }}>
                  {data.consistency}%
                </h2>
                <p className="text-[12.5px] mt-1" style={{ color: 'var(--text-muted)' }}>
                  {data.maturedCount > 0
                    ? `${data.onTimeCount} of ${data.maturedCount} due installments paid on or before due date.`
                    : 'All upcoming payments are on track.'}
                </p>
              </div>
              <ProgressRing percent={data.consistency} size={88} strokeWidth={9} color={success} label="On Time" />
            </div>

            <div className="ios-card p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                  <CalendarCheck2 size={14} className="shrink-0" /> Loan Closure Prediction
                </span>
                <h2 className="text-[22px] sm:text-[24px] font-bold tracking-tight mt-1" style={{ color: 'var(--text)' }}>
                  {summary.estimatedClosureDate ? formatShortDate(summary.estimatedClosureDate) : 'Debt Free!'}
                </h2>
                <p className="text-[12.5px] mt-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {summary.estimatedClosureDate
                    ? `Estimated ~${data.monthsRemaining} months remaining · ${formatCurrency(summary.remaining)} left`
                    : 'No remaining active installments.'}
                </p>
              </div>
              <ProgressRing percent={summary.completion} size={88} strokeWidth={9} color={primary} label="Complete" />
            </div>
          </section>

          {/* Monthly Cash Flow */}
          <section className="ios-card p-5">
            <div className="mb-4">
              <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Monthly Cash Flow</h2>
              <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Scheduled EMI obligation vs actual payments recorded</p>
            </div>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.monthlyCashFlow} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cfPaid" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={success} stopOpacity={0.32} />
                      <stop offset="100%" stopColor={success} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="cfDue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={primary} stopOpacity={0.22} />
                      <stop offset="100%" stopColor={primary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={formatCompactCurrency} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                  <Area type="monotone" dataKey="due" name="Scheduled" stroke={primary} strokeWidth={2} fill="url(#cfDue)" />
                  <Area type="monotone" dataKey="paid" name="Paid" stroke={success} strokeWidth={2.5} fill="url(#cfPaid)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Breakdown Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Principal vs Interest Donut */}
            <div className="ios-card p-5">
              <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Principal vs Interest Paid</h2>
              <p className="text-[12px] mb-4" style={{ color: 'var(--text-muted)' }}>Cumulative split of your recorded repayments</p>
              <div className="h-[220px] w-full">
                {(summary.principalPaid > 0 || summary.interestPaid > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.principalVsInterest} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="85%" paddingAngle={4} stroke="none">
                        <Cell fill={primary} />
                        <Cell fill={warning} />
                      </Pie>
                      <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
                    Record a payment to see the Principal vs Interest split.
                  </div>
                )}
              </div>
              <div className="flex justify-center gap-6 text-[12.5px]">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <i className="w-2.5 h-2.5 rounded-full" style={{ background: primary }} /> Principal: <strong className="tabular-nums">{formatCompactCurrency(summary.principalPaid)}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <i className="w-2.5 h-2.5 rounded-full" style={{ background: warning }} /> Interest: <strong className="tabular-nums">{formatCompactCurrency(summary.interestPaid)}</strong>
                </span>
              </div>
            </div>

            {/* Installment Status Breakdown */}
            <div className="ios-card p-5">
              <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Installment Status Breakdown</h2>
              <p className="text-[12px] mb-4" style={{ color: 'var(--text-muted)' }}>Value across Paid, Upcoming, Pending &amp; Overdue</p>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.statusBreakdown} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatCompactCurrency} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                    <Bar dataKey="value" name="Amount" radius={[8, 8, 0, 0]}>
                      {data.statusBreakdown.map((entry, idx) => (
                        <Cell key={entry.name} fill={statusColorMap[entry.color] || palette[idx % palette.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Yearly Loan Expenses */}
          <section className="ios-card p-5">
            <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Yearly Loan Expenses</h2>
            <p className="text-[12px] mb-4" style={{ color: 'var(--text-muted)' }}>Scheduled vs paid totals across every active year</p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.yearlyProgress} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="year" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={formatCompactCurrency} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                  <Bar dataKey="scheduled" name="Scheduled" fill="var(--border-strong)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="paid" name="Paid" fill={primary} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
