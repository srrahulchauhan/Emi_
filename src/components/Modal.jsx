import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export default function Modal({ title, subtitle = '', onClose, children, wide = false, open = true }) {
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = event => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-5"
          style={{
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)'
          }}
          onMouseDown={event => event.target === event.currentTarget && onClose()}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 60, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 50, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={`w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] overflow-hidden`}
            style={{
              background: 'var(--card)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-lg)',
              paddingBottom: 'var(--safe-bottom)'
            }}
          >
            {/* iOS Mobile Sheet Drag Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="w-10 h-1 rounded-full" style={{ background: 'var(--border-strong)' }} />
            </div>

            <header
              className="flex items-start justify-between gap-3 px-4 sm:px-6 pt-3 sm:pt-5 pb-3.5 shrink-0 border-b"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="min-w-0">
                <h2 className="text-[18px] sm:text-[19px] font-bold tracking-tight truncate" style={{ color: 'var(--text)' }}>{title}</h2>
                {subtitle && (
                  <p className="text-[12.5px] sm:text-[13px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>
                )}
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                className="ios-icon-btn w-9 h-9 shrink-0"
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
              >
                <X size={17} />
              </motion.button>
            </header>

            <div className="sheet-scroll overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 flex-1">
              {children}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
