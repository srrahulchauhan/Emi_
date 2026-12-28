import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet
} from 'lucide-react'
import {
  formatCurrency,
  formatShortDate,
  getLoanMetrics
} from '../utils/emi.js'
import { CategoryIcon, EmptyState, StatusBadge } from '../components/UI.jsx'

export default function Loans({
  loans,
  payments,
  companies,
  onAdd,
  onEdit,
  onDelete,
  onViewDetails,
  onToggleCloseLoan,
  onPay,
  onAddCompany,
  onDeleteCompany
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // all | active | closed
  const [lenderFilter, setLenderFilter] = useState('all')

  const filteredLoans = useMemo(() => {
    const q = query.trim().toLowerCase()
    return loans.filter(loan => {
      const m = getLoanMetrics(loan, payments)
      const matchesStatus = statusFilter === 'all' || (statusFilter === 'closed' ? m.isClosed : !m.isClosed)
      const matchesLender = lenderFilter === 'all' ||
        loan.companyId === lenderFilter ||
        (loan.lender || '').toLowerCase() === lenderFilter.toLowerCase()
      const matchesQuery = !q ||
        `${loan.name} ${loan.lender || ''} ${loan.category || ''}`.toLowerCase().includes(q)
      return matchesStatus && matchesLender && matchesQuery
    })
  }, [loans, payments, query, statusFilter, lenderFilter])

  const portfolioTotals = useMemo(() => {
    let active = 0
    let closed = 0
    let monthly = 0
    for (const loan of loans) {
      const m = getLoanMetrics(loan, payments)
      if (m.isClosed) closed++
      else {
        active++
        monthly += Number(loan.emiAmount) || 0
      }
    }
    return { active, closed, monthly }
  }, [loans, payments])

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div>
          <p className="text-[12.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {portfolioTotals.active} active · {portfolioTotals.closed} closed · {formatCurrency(portfolioTotals.monthly)}/mo
          </p>
          <h1 className="text-[28px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
            My Loans
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <motion.button whileTap={{ scale: 0.96 }} type="button" onClick={onAddCompany} className="ios-btn ios-btn-secondary ios-btn-sm flex-1 sm:flex-none">
            <Building2 size={15} /> Lenders
          </motion.button>
          <motion.button whileTap={{ scale: 0.96 }} type="button" onClick={() => onAdd()} className="ios-btn ios-btn-primary ios-btn-sm flex-1 sm:flex-none">
            <Plus size={16} /> Add New Loan
          </motion.button>
        </div>
      </header>

      {/* Search & Segmented Filters */}
      {loans.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                className="ios-input pl-10"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search loans, lenders, categories..."
                aria-label="Search loans"
              />
            </div>
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-full shrink-0 w-full sm:w-auto"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
            >
              {[
                { id: 'all', label: `All (${loans.length})` },
                { id: 'active', label: `Active (${portfolioTotals.active})` },
                { id: 'closed', label: `Closed (${portfolioTotals.closed})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className="relative px-2 sm:px-3.5 py-2 rounded-full text-[11.5px] sm:text-[12.5px] font-semibold cursor-pointer border-0 bg-transparent transition-colors whitespace-nowrap"
                  style={{ color: statusFilter === tab.id ? 'var(--primary-ink)' : 'var(--text-muted)' }}
                >
                  {statusFilter === tab.id && (
                    <motion.span
                      layoutId="loans-filter-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'var(--primary)' }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Swipeable Lender Chips */}
          {companies.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setLenderFilter('all')}
                className="ios-btn ios-btn-sm shrink-0"
                style={{
                  background: lenderFilter === 'all' ? 'var(--primary-soft)' : 'var(--card)',
                  color: lenderFilter === 'all' ? 'var(--primary)' : 'var(--text-secondary)',
                  border: '1px solid var(--border)'
                }}
              >
                All Lenders
              </button>
              {companies.map(comp => {
                const selected = lenderFilter === comp.id
                return (
                  <div key={comp.id} className="inline-flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setLenderFilter(selected ? 'all' : comp.id)}
                      className="ios-btn ios-btn-sm"
                      style={{
                        background: selected ? 'var(--primary-soft)' : 'var(--card)',
                        color: selected ? 'var(--primary)' : 'var(--text-secondary)',
                        border: '1px solid var(--border)',
                        paddingRight: selected ? 10 : 14
                      }}
                    >
                      <Building2 size={13} />
                      <span>{comp.name}</span>
                      {selected && (
                        <span
                          role="button"
                          tabIndex={0}
                          aria-label={`Delete ${comp.name}`}
                          onClick={e => { e.stopPropagation(); onDeleteCompany(comp) }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); onDeleteCompany(comp) } }}
                          className="ml-1 p-0.5 rounded-full hover:opacity-70"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 size={12} />
                        </span>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Loan Cards */}
      {loans.length === 0 ? (
        <div className="ios-card">
          <EmptyState
            icon={Wallet}
            title="No loans yet"
            description="Add your home loan, car loan, personal loan, or gadget EMI to start tracking installments effortlessly."
            actionLabel="Add New Loan"
            onAction={() => onAdd()}
          />
        </div>
      ) : filteredLoans.length === 0 ? (
        <div className="ios-card">
          <EmptyState
            icon={Search}
            title="No matching loans"
            description="Try clearing your search or switching your active filter."
            actionLabel="Reset Filters"
            onAction={() => { setQuery(''); setStatusFilter('all'); setLenderFilter('all') }}
            compact
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLoans.map((loan, idx) => {
            const m = getLoanMetrics(loan, payments)
            const next = m.nextInstallment
            return (
              <motion.article
                key={loan.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.3 }}
                className="ios-card p-5 flex flex-col justify-between gap-4"
              >
                {/* Card Top */}
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0"
                        style={{
                          background: m.isClosed ? 'var(--success-soft)' : 'var(--primary-soft)',
                          color: m.isClosed ? 'var(--success)' : 'var(--primary)'
                        }}
                      >
                        <CategoryIcon category={loan.category} size={20} />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[17px] font-bold tracking-tight truncate" style={{ color: 'var(--text)' }}>
                          {loan.name}
                        </h2>
                        <p className="text-[12.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                          {loan.lender || 'Unassigned'} · {loan.category || 'Loan'}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={m.isClosed ? 'paid' : (m.overdueCount > 0 ? 'overdue' : 'primary')}
                      label={m.isClosed ? 'Closed' : (m.overdueCount > 0 ? `${m.overdueCount} Overdue` : 'Active')}
                    />
                  </div>

                  {/* Stats Row */}
                  <div className="grid grid-cols-2 gap-3 mt-4 p-3.5 rounded-[18px]" style={{ background: 'var(--card-subtle)' }}>
                    <div>
                      <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>Total Loan</span>
                      <strong className="text-[15.5px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                        {formatCurrency(loan.totalAmount)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>Monthly EMI</span>
                      <strong className="text-[15.5px] font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                        {formatCurrency(loan.emiAmount)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>Paid Installments</span>
                      <strong className="text-[14px] font-semibold tabular-nums" style={{ color: 'var(--success)' }}>
                        {m.paidCount} <span className="font-normal" style={{ color: 'var(--text-muted)' }}>/ {m.totalCount}</span>
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>Remaining</span>
                      <strong className="text-[14px] font-semibold tabular-nums" style={{ color: 'var(--primary)' }}>
                        {m.remainingCount} left
                      </strong>
                    </div>
                  </div>

                  {/* Repayment Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[12px] mb-1.5">
                      <span className="inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                        <CalendarDays size={13} />
                        {m.isClosed
                          ? 'Loan closed'
                          : next
                            ? `Next due ${formatShortDate(next.dueDate)}`
                            : 'All EMIs paid'}
                      </span>
                      <strong className="tabular-nums font-semibold" style={{ color: 'var(--text)' }}>
                        {m.progress}%
                      </strong>
                    </div>
                    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--ring-track)' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${m.progress}%` }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full"
                        style={{ background: m.isClosed ? 'var(--success)' : 'var(--primary)' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-1">
                    <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={() => onViewDetails(loan)} className="ios-icon-btn w-9 h-9" title="View details" aria-label={`View details for ${loan.name}`}>
                      <Eye size={15} />
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={() => onEdit(loan)} className="ios-icon-btn w-9 h-9" title="Edit loan" aria-label={`Edit ${loan.name}`}>
                      <Pencil size={15} />
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={() => onToggleCloseLoan(loan)} className="ios-icon-btn w-9 h-9" title={m.isClosed ? 'Reopen loan' : 'Close loan'} aria-label={`${m.isClosed ? 'Reopen' : 'Close'} ${loan.name}`}>
                      <CheckCircle2 size={15} style={{ color: m.isClosed ? 'var(--success)' : undefined }} />
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={() => onDelete(loan)} className="ios-icon-btn w-9 h-9" title="Delete loan" aria-label={`Delete ${loan.name}`}>
                      <Trash2 size={15} style={{ color: 'var(--danger)' }} />
                    </motion.button>
                  </div>
                  {next && !m.isClosed ? (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => onPay(loan, next, 0)}
                      className="ios-btn ios-btn-primary ios-btn-sm shrink-0"
                    >
                      Pay EMI
                    </motion.button>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => onViewDetails(loan)}
                      className="ios-btn ios-btn-secondary ios-btn-sm shrink-0"
                    >
                      Details
                    </motion.button>
                  )}
                </div>
              </motion.article>
            )
          })}
        </div>
      )}
    </div>
  )
}
