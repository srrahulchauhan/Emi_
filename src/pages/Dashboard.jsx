import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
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
import { useNavigate } from 'react-router-dom'
import {
  computeAnalytics,
  daysUntil,
  formatCompactCurrency,
  formatCurrency,
  formatShortDate,
  getGreeting
} from '../utils/emi.js'
import {
  AnimatedNumber,
  Avatar,
  CategoryIcon,
  ChartTooltip,
  EmptyState,
  ProgressRing,
  StatusBadge,
  ThemeSwitcher
} from '../components/UI.jsx'

const PIE_COLORS = ['#6366F1', '#16A34A', '#D97706', '#2563EB', '#EC4899', '#14B8A6']
const PIE_COLORS_DARK = ['#A5B4FC', '#34D399', '#FBBF24', '#60A5FA', '#F472B6', '#2DD4BF']

export default function Dashboard({
  loans,
  payments,
  profile,
  theme,
  onToggleTheme,
  reminderDays = 5,
  onAddLoan,
  onPay,
  onOpenNotifications,
  onViewLoan
}) {
  const navigate = useNavigate()
  const analytics = useMemo(
    () => computeAnalytics(loans, payments, { range: '6m' }),
    [loans, payments]
  )
  const { summary } = analytics
  const isDark = theme === 'dark'
  const palette = isDark ? PIE_COLORS_DARK : PIE_COLORS
  const primaryColor = isDark ? '#A5B4FC' : '#6366F1'
  const successColor = isDark ? '#34D399' : '#16A34A'
  const warningColor = isDark ? '#FBBF24' : '#D97706'
  const dangerColor = isDark ? '#FB7185' : '#DC2626'

  const greeting = getGreeting()
  const displayName = profile?.name?.trim()
  const currentDateLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })

  const reminders = useMemo(
    () => summary.dueSoon
      .filter(i => {
        const d = daysUntil(i.dueDate)
        return d !== null && d >= 0 && d <= reminderDays
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [summary.dueSoon, reminderDays]
  )

  const paidVsPendingData = useMemo(() => {
    const items = [
      { name: 'Paid', value: Math.round(summary.totalPaid) },
      { name: 'Remaining', value: Math.round(summary.remaining) }
    ].filter(i => i.value > 0)
    return items
  }, [summary.totalPaid, summary.remaining])

  const upcomingPreview = useMemo(
    () => summary.installments
      .filter(i => i.loan.status !== 'closed' && i.status !== 'Success' && i.status !== 'Advance')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4),
    [summary.installments]
  )

  const hasData = loans.length > 0

  return (
    <div className="space-y-5">
      {/* iOS Header */}
      <header className="flex items-center justify-between gap-2.5 sm:gap-3 pt-1">
        <div className="min-w-0">
          <p className="text-[12px] sm:text-[12.5px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
            {currentDateLabel}
          </p>
          <h1 className="text-[22px] sm:text-[30px] font-bold tracking-tight leading-tight truncate" style={{ color: 'var(--text)' }}>
            {displayName ? `${greeting}, ${displayName}` : greeting}
          </h1>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="lg:hidden">
            <ThemeSwitcher theme={theme} onToggle={onToggleTheme} compact />
          </div>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            className="ios-icon-btn w-9 h-9 sm:w-10 sm:h-10"
            onClick={onOpenNotifications}
            aria-label={`Notifications (${reminders.length + summary.overdueCount})`}
          >
            <Bell size={17} />
            {(reminders.length + summary.overdueCount) > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                style={{ background: summary.overdueCount > 0 ? dangerColor : primaryColor }}
              >
                {reminders.length + summary.overdueCount}
              </span>
            )}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.93 }}
            type="button"
            onClick={() => navigate('/profile')}
            className="bg-transparent border-0 p-0 cursor-pointer rounded-full"
            aria-label="Open profile"
          >
            <Avatar name={profile?.name} color={profile?.avatarColor} size={38} />
          </motion.button>
        </div>
      </header>

      {/* Main Balance Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="ios-hero-card p-4 sm:p-7"
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="flex-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-[12px] font-semibold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
              Total Outstanding Loan
            </span>
            <div className="text-[clamp(28px,8vw,44px)] font-bold tracking-tight leading-tight mt-1.5 sm:mt-2 break-words" style={{ color: 'var(--text)' }}>
              <AnimatedNumber value={summary.remaining} formatter={formatCurrency} />
            </div>
            <p className="text-[12.5px] sm:text-[13px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
              {summary.activeLoansCount} active {summary.activeLoansCount === 1 ? 'loan' : 'loans'}
              {summary.estimatedClosureDate ? ` · Est. closure ${formatShortDate(summary.estimatedClosureDate)}` : ''}
            </p>

            <div className="grid grid-cols-3 gap-2 sm:gap-6 mt-5 pt-4 border-t" style={{ borderColor: 'var(--glass-border)' }}>
              <div className="min-w-0">
                <span className="block text-[10.5px] sm:text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>Total Loan</span>
                <strong className="block text-[13.5px] sm:text-[17px] font-bold tabular-nums truncate" style={{ color: 'var(--text)' }}>
                  {formatCompactCurrency(summary.totalLoan)}
                </strong>
              </div>
              <div className="min-w-0">
                <span className="block text-[10.5px] sm:text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>Amount Paid</span>
                <strong className="block text-[13.5px] sm:text-[17px] font-bold tabular-nums truncate" style={{ color: 'var(--success)' }}>
                  {formatCompactCurrency(summary.totalPaid)}
                </strong>
              </div>
              <div className="min-w-0">
                <span className="block text-[10.5px] sm:text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>Remaining</span>
                <strong className="block text-[13.5px] sm:text-[17px] font-bold tabular-nums truncate" style={{ color: 'var(--primary)' }}>
                  {formatCompactCurrency(summary.remaining)}
                </strong>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap md:flex-col items-center justify-between md:justify-center gap-3 sm:gap-4 shrink-0">
            <ProgressRing
              percent={summary.completion}
              size={112}
              strokeWidth={10}
              color={primaryColor}
              label="Repaid"
            />
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onAddLoan}
              className="ios-btn ios-btn-primary ios-btn-sm shrink-0"
            >
              <Plus size={16} /> Add Loan
            </motion.button>
          </div>
        </div>
      </motion.section>

      {/* Upcoming 5-Day Reminder Banner */}
      {(reminders.length > 0 || summary.overdueCount > 0) && (
        <motion.button
          whileTap={{ scale: 0.99 }}
          type="button"
          onClick={() => navigate('/payments')}
          className="w-full ios-card p-4 flex items-center justify-between gap-3 text-left cursor-pointer border"
          style={{
            borderColor: summary.overdueCount > 0 ? 'var(--danger-soft)' : 'var(--warning-soft)',
            background: summary.overdueCount > 0 ? 'var(--danger-soft)' : 'var(--warning-soft)'
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                background: 'var(--card)',
                color: summary.overdueCount > 0 ? 'var(--danger)' : 'var(--warning)'
              }}
            >
              {summary.overdueCount > 0 ? <AlertTriangle size={19} /> : <CalendarClock size={19} />}
            </span>
            <div className="min-w-0">
              <strong className="block text-[14px] truncate" style={{ color: 'var(--text)' }}>
                {summary.overdueCount > 0
                  ? `${summary.overdueCount} overdue EMI${summary.overdueCount > 1 ? 's' : ''} need attention`
                  : `${reminders.length} EMI${reminders.length > 1 ? 's' : ''} due within ${reminderDays} days`}
              </strong>
              <span className="text-[12.5px] truncate block" style={{ color: 'var(--text-secondary)' }}>
                {reminders[0]
                  ? `Next: ${reminders[0].loan.name} · ${formatCurrency(reminders[0].remainingAmount)} due ${formatShortDate(reminders[0].dueDate)}`
                  : 'Tap to review and record payments.'}
              </span>
            </div>
          </div>
          <ArrowRight size={18} style={{ color: 'var(--text-secondary)' }} className="shrink-0" />
        </motion.button>
      )}

      {/* 4 Financial Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Monthly EMI',
            value: formatCurrency(summary.monthlyCommitment),
            sub: `${summary.activeLoansCount} active loans`,
            icon: Wallet,
            color: 'var(--primary)',
            soft: 'var(--primary-soft)',
            to: '/loans'
          },
          {
            label: 'Pending EMI',
            value: summary.pendingCount,
            sub: `Due in ≤${reminderDays} days`,
            icon: Clock,
            color: 'var(--warning)',
            soft: 'var(--warning-soft)',
            to: '/payments'
          },
          {
            label: 'Paid EMI',
            value: summary.paidCount,
            sub: `${formatCompactCurrency(summary.totalPaid)} total`,
            icon: CheckCircle2,
            color: 'var(--success)',
            soft: 'var(--success-soft)',
            to: '/payments'
          },
          {
            label: 'Overdue EMI',
            value: summary.overdueCount,
            sub: summary.overdueCount ? 'Action required' : 'All caught up',
            icon: AlertTriangle,
            color: 'var(--danger)',
            soft: 'var(--danger-soft)',
            to: '/payments'
          }
        ].map((item, idx) => (
          <motion.button
            key={item.label}
            type="button"
            whileTap={{ scale: 0.97 }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 * idx, duration: 0.32 }}
            onClick={() => navigate(item.to)}
            className="ios-card p-4 sm:p-5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className="w-10 h-10 rounded-[14px] flex items-center justify-center"
                style={{ background: item.soft, color: item.color }}
              >
                <item.icon size={19} />
              </span>
            </div>
            <span className="block text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
              {item.label}
            </span>
            <strong className="block text-[20px] sm:text-[22px] font-bold tracking-tight tabular-nums mt-0.5 truncate" style={{ color: 'var(--text)' }}>
              {item.value}
            </strong>
            <span className="block text-[11.5px] mt-1 truncate" style={{ color: 'var(--text-muted)' }}>
              {item.sub}
            </span>
          </motion.button>
        ))}
      </section>

      {!hasData ? (
        <section className="ios-card">
          <EmptyState
            icon={TrendingUp}
            title="Start tracking your EMIs"
            description="Add your first loan to unlock live repayment progress rings, smart calendar reminders, and financial analytics."
            actionLabel="Add Your First Loan"
            onAction={onAddLoan}
          />
        </section>
      ) : (
        <>
          {/* Interactive Charts Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Monthly EMI Analysis */}
            <div className="ios-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Monthly EMI Analysis</h2>
                  <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Paid vs scheduled over last 6 months</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/analytics')}
                  className="text-[12px] font-semibold bg-transparent border-0 cursor-pointer"
                  style={{ color: 'var(--primary)' }}
                >
                  Details →
                </button>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.monthlyCashFlow} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="homePaidGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={primaryColor} stopOpacity={0.34} />
                        <stop offset="100%" stopColor={primaryColor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatCompactCurrency} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                    <Area type="monotone" dataKey="due" name="Scheduled" stroke="var(--text-muted)" strokeDasharray="4 4" strokeWidth={1.8} fill="transparent" />
                    <Area type="monotone" dataKey="paid" name="Paid" stroke={primaryColor} strokeWidth={2.5} fill="url(#homePaidGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Paid vs Pending */}
            <div className="ios-card p-5">
              <div className="mb-4">
                <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Paid vs Pending</h2>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Overall repayment balance</p>
              </div>
              <div className="h-[220px] w-full flex items-center">
                {paidVsPendingData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paidVsPendingData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="62%"
                        outerRadius="86%"
                        paddingAngle={4}
                        stroke="none"
                      >
                        <Cell fill={successColor} />
                        <Cell fill={primaryColor} />
                      </Pie>
                      <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>No balance data yet</div>
                )}
              </div>
              <div className="flex justify-center gap-6 text-[12.5px] mt-1">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <i className="w-2.5 h-2.5 rounded-full" style={{ background: successColor }} /> Paid: <strong className="tabular-nums">{formatCompactCurrency(summary.totalPaid)}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <i className="w-2.5 h-2.5 rounded-full" style={{ background: primaryColor }} /> Pending: <strong className="tabular-nums">{formatCompactCurrency(summary.remaining)}</strong>
                </span>
              </div>
            </div>

            {/* Loan Distribution */}
            <div className="ios-card p-4 sm:p-5">
              <div className="mb-4">
                <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Loan Distribution</h2>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Share of total portfolio by loan</p>
              </div>
              <div className="w-full flex flex-col sm:flex-row sm:h-[220px] items-center gap-4">
                <div className="w-full sm:w-[55%] h-[190px] sm:h-full shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.distribution}
                        dataKey="totalAmount"
                        nameKey="name"
                        innerRadius="58%"
                        outerRadius="84%"
                        paddingAngle={3}
                        stroke="none"
                      >
                        {analytics.distribution.map((entry, idx) => (
                          <Cell key={entry.id} fill={palette[idx % palette.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full sm:w-[45%] space-y-2 max-h-[190px] overflow-y-auto sheet-scroll pr-1">
                  {analytics.distribution.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onViewLoan?.(loans.find(l => l.id === item.id))}
                      className="w-full flex items-center justify-between gap-2 text-[12.5px] bg-transparent border-0 cursor-pointer p-1 rounded-lg hover:opacity-80 text-left"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <i className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: palette[idx % palette.length] }} />
                        <span className="truncate" style={{ color: 'var(--text)' }}>{item.name}</span>
                      </span>
                      <strong className="tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {formatCompactCurrency(item.totalAmount)}
                      </strong>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Principal vs Interest */}
            <div className="ios-card p-5">
              <div className="mb-4">
                <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Principal vs Interest</h2>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Paid breakdown across loans</p>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.principalInterestByLoan} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatCompactCurrency} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                    <Bar dataKey="principal" name="Principal" stackId="a" fill={primaryColor} radius={[0, 0, 6, 6]} />
                    <Bar dataKey="interest" name="Interest" stackId="a" fill={warningColor} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Yearly Repayment Progress */}
          <section className="ios-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Yearly Repayment Progress</h2>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Annual scheduled vs paid installments</p>
              </div>
              <span className="status-badge status-badge-primary shrink-0">
                {analytics.consistency}% Consistency
              </span>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.yearlyProgress} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="year" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={formatCompactCurrency} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip formatter={v => formatCurrency(v)} />} />
                  <Bar dataKey="scheduled" name="Scheduled" fill="var(--border-strong)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="paid" name="Paid" fill={successColor} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Upcoming EMIs Quick List */}
          {upcomingPreview.length > 0 && (
            <section className="ios-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>Upcoming Installments</h2>
                <button
                  type="button"
                  onClick={() => navigate('/payments')}
                  className="text-[12.5px] font-semibold bg-transparent border-0 cursor-pointer"
                  style={{ color: 'var(--primary)' }}
                >
                  View All →
                </button>
              </div>
              <div className="space-y-2.5">
                {upcomingPreview.map(item => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-[18px]"
                    style={{ background: 'var(--card-subtle)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                        style={{ background: 'var(--card)', color: 'var(--primary)' }}
                      >
                        <CategoryIcon category={item.loan.category} size={18} />
                      </span>
                      <div className="min-w-0">
                        <strong className="block text-[14px] truncate" style={{ color: 'var(--text)' }}>
                          {item.loan.name}
                        </strong>
                        <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          #{item.number} · Due {formatShortDate(item.dueDate)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right hidden sm:block">
                        <strong className="block text-[14px] tabular-nums" style={{ color: 'var(--text)' }}>
                          {formatCurrency(item.remainingAmount)}
                        </strong>
                        <StatusBadge status={item.status} />
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => onPay(item.loan, item, item.paidAmount)}
                        className="ios-btn ios-btn-primary ios-btn-sm"
                      >
                        Pay
                      </motion.button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
