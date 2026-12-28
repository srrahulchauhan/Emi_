import { useState } from 'react'
import { motion } from 'framer-motion'
import { Building2 } from 'lucide-react'
import Modal from './Modal.jsx'

export default function CompanyForm({ company, companies = [], onSave, onClose }) {
  const [name, setName] = useState(company?.name || '')
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    const normalizedName = name.trim()
    if (!normalizedName) return setError('Enter a bank or lender name.')
    const duplicate = companies.some(item =>
      item.id !== company?.id &&
      item.name.trim().toLocaleLowerCase() === normalizedName.toLocaleLowerCase()
    )
    if (duplicate) return setError('This bank / lender profile already exists.')
    onSave({ id: company?.id ?? crypto.randomUUID(), name: normalizedName })
  }

  return (
    <Modal
      title={company ? 'Edit Lender Profile' : 'Add Bank / Lender'}
      subtitle="Group multiple loans under the same bank or company."
      onClose={onClose}
    >
      <form className="space-y-4" onSubmit={submit}>
        <div>
          <label className="block text-[12.5px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Bank or Lender Name
          </label>
          <div className="relative">
            <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            <input
              autoFocus
              className="ios-input pl-10"
              value={name}
              onChange={e => { setName(e.target.value); setError('') }}
              placeholder="e.g. HDFC Bank"
              maxLength={80}
              required
            />
          </div>
        </div>
        {error && <p role="alert" className="text-[13px] font-medium" style={{ color: 'var(--danger)' }}>{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="ios-btn ios-btn-ghost" onClick={onClose}>Cancel</button>
          <motion.button whileTap={{ scale: 0.97 }} type="submit" className="ios-btn ios-btn-primary">
            {company ? 'Save Profile' : 'Add Profile'}
          </motion.button>
        </div>
      </form>
    </Modal>
  )
}
