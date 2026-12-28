import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

export default function Toast({ toast }) {
  return (
    <div
      className="fixed left-0 right-0 flex justify-center z-[70] pointer-events-none px-4"
      style={{ top: 'calc(14px + var(--safe-top))' }}
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ y: -32, opacity: 0, scale: 0.92 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -24, opacity: 0, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="pointer-events-auto inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full text-[13.5px] font-medium max-w-md"
            style={{
              background: 'var(--glass-strong)',
              backdropFilter: 'saturate(180%) blur(28px)',
              WebkitBackdropFilter: 'saturate(180%) blur(28px)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-lg)',
              color: 'var(--text)'
            }}
          >
            {toast.tone === 'error' ? (
              <AlertCircle size={17} style={{ color: 'var(--danger)' }} />
            ) : toast.tone === 'info' ? (
              <Info size={17} style={{ color: 'var(--primary)' }} />
            ) : (
              <CheckCircle2 size={17} style={{ color: 'var(--success)' }} />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
