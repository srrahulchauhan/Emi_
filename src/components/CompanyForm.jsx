import { useState } from 'react'
import { Building2 } from 'lucide-react'
import Modal from './Modal.jsx'

export default function CompanyForm({ company, companies, onSave, onClose }) {
  const [name, setName] = useState(company?.name || '')
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    const normalizedName = name.trim()
    if (!normalizedName) {
      setError('Enter a company or bank name.')
      return
    }
    const duplicate = companies.some(item => item.id !== company?.id &&
      item.name.trim().toLocaleLowerCase() === normalizedName.toLocaleLowerCase())
    if (duplicate) {
      setError('This company profile already exists.')
      return
    }
    onSave({ id: company?.id ?? crypto.randomUUID(), name: normalizedName })
  }

  return <Modal title={company ? 'Edit company profile' : 'Add company profile'} onClose={onClose}>
    <form className="company-form" onSubmit={submit}>
      <p className="company-form-intro">Keep all EMIs from the same bank or company together in one profile.</p>
      <label className="field">Company or bank name
        <div className="input-icon"><Building2 size={16} /><input autoFocus value={name} onChange={event => { setName(event.target.value); setError('') }} placeholder="e.g. HDFC Bank" maxLength="80" required /></div>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">{company ? 'Save profile' : 'Add profile'}</button></div>
    </form>
  </Modal>
}
