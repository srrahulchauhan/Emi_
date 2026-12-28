import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export default function ConfirmDialog({ dialog, onClose }) {
  useEffect(() => {
    if (!dialog) return
    const handleKey = event => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [dialog, onClose])

  return (
    <AnimatePresence>
      {dialog && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-5"
          style={{
            background: 'rgba(0,0,0,0.45)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)'
          }}
          onMouseDown={e => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="w-full max-w-[320px] rounded-[26px] overflow-hidden text-center"
            style={{
              background: 'var(--glass-strong)',
              backdropFilter: 'saturate(180%) blur(30px)',
              WebkitBackdropFilter: 'saturate(180%) blur(30px)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'var(--shadow-lg)'
            }}
          >
            <div className="px-6 pt-6 pb-5">
              <h3 id="confirm-title" className="text-[17px] font-bold tracking-tight" style={{ color: 'var(--text)' }}>
                {dialog.title}
              </h3>
              {dialog.message && (
                <p className="text-[13.5px] mt-1.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {dialog.message}
                </p>
              )}
            </div>
            <div
              className="grid border-t"
              style={{
                borderColor: 'var(--border)',
                gridTemplateColumns: dialog.singleAction ? '1fr' : '1fr 1fr'
              }}
            >
              {!dialog.singleAction && (
                <button
                  type="button"
                  onClick={onClose}
                  className="py-3.5 text-[15.5px] font-medium border-r transition-colors hover:opacity-80 cursor-pointer bg-transparent border-0"
                  style={{ color: 'var(--text-secondary)', borderRight: '1px solid var(--border)' }}
                >
                  {dialog.cancelLabel || 'Cancel'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const fn = dialog.onConfirm
                  onClose()
                  fn?.()
                }}
                className="py-3.5 text-[15.5px] font-semibold transition-colors hover:opacity-80 cursor-pointer bg-transparent border-0"
                style={{ color: dialog.danger ? 'var(--danger)' : 'var(--primary)' }}
              >
                {dialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
