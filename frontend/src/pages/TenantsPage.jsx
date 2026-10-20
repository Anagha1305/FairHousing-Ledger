import { useState, useEffect } from 'react'
import { tenantService } from '../services/housingServices'
import StatusBadge from '../components/StatusBadge'
import { Modal, ConfirmDialog } from '../components/Modal'
import { Plus, Search, Edit, UserX, RefreshCw } from 'lucide-react'

const EMPTY = { name: '', email: '', phone: '', occupation: '', annual_income: '', date_of_birth: '', status: 'Active' }

export default function TenantsPage() {
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deactivating, setDeactivating] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await tenantService.list()
      setTenants(res.data || [])
    } catch { setTenants([]) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = tenants.filter(t =>
    t.name?.toLowerCase().includes(search.toLowerCase()) ||
    t.email?.toLowerCase().includes(search.toLowerCase()) ||
    t.occupation?.toLowerCase().includes(search.toLowerCase()) ||
    (t.tenant_id && String(t.tenant_id).toLowerCase().includes(search.toLowerCase()))
  )

  const openCreate = () => { setForm(EMPTY); setError(''); setShowCreate(true) }
  const openEdit = (t) => { setForm({ ...t }); setError(''); setEditing(t) }

  const handleSave = async () => {
    if (!form.name || !form.email) { setError('Name and email are required'); return }
    setSaving(true)
    try {
      if (editing) {
        await tenantService.update(editing.id, form)
      } else {
        await tenantService.create(form)
      }
      setShowCreate(false); setEditing(null); load()
    } catch (e) { setError(e?.response?.data?.detail || 'Save failed') }
    setSaving(false)
  }

  const handleDeactivate = async () => {
    try { await tenantService.deactivate(deactivating.id || deactivating.tenant_id); load() }
    catch {
      try { await tenantService.update(deactivating.id, { status: 'Inactive' }); load() } catch {}
    }
    setDeactivating(null)
  }

  const TenantForm = (
    <div className="space-y-3">
      {error && <p className="text-red-600 text-sm">{error}</p>}
      {[['name','Full Name','text'],['email','Email','email'],['phone','Phone','text'],['occupation','Occupation','text'],['date_of_birth','Date of Birth','date'],['annual_income','Annual Income ($)','number']].map(([k,label,type]) => (
        <div key={k}>
          <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
          <input type={type} value={form[k]||''} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      ))}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
        <select value={form.status||'Active'} onChange={e=>setForm(f=>({...f,status:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tenant Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage registered tenants and their profiles</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
          <button onClick={openCreate} className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
            <Plus size={16}/> Add Tenant
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-100">
          <div className="relative w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search tenants..."
              className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"/>
          </div>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-gray-400">Loading tenants...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['Tenant ID','Name','Email','Phone','Occupation','Annual Income','Status','Actions'].map(h=>(
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No tenants found</td></tr>
                ) : filtered.map(t => (
                  <tr key={t.id || t.tenant_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-blue-700 font-semibold">{t.tenant_id || `TEN-${t.id}`}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{t.name}</td>
                    <td className="px-4 py-3 text-gray-600">{t.email}</td>
                    <td className="px-4 py-3 text-gray-600">{t.phone || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{t.occupation || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{t.annual_income ? `$${Number(t.annual_income).toLocaleString()}` : '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={t.status}/></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={()=>openEdit(t)} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="Edit"><Edit size={14}/></button>
                        {String(t.status).toUpperCase() !== 'INACTIVE' && String(t.status).toUpperCase() !== 'DEACTIVATED' && (
                          <button onClick={()=>setDeactivating(t)} className="p-1 text-red-500 hover:bg-red-50 rounded" title="Deactivate"><UserX size={14}/></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal isOpen={showCreate || !!editing} onClose={()=>{setShowCreate(false);setEditing(null)}}
        title={editing ? 'Edit Tenant' : 'Add New Tenant'}
        footer={<div className="flex justify-end gap-3">
          <button onClick={()=>{setShowCreate(false);setEditing(null)}} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60">{saving?'Saving…':'Save Tenant'}</button>
        </div>}>
        {TenantForm}
      </Modal>

      <ConfirmDialog isOpen={!!deactivating} onClose={()=>setDeactivating(null)} onConfirm={handleDeactivate}
        title="Deactivate Tenant" message={`Are you sure you want to deactivate ${deactivating?.name}?`} confirmText="Deactivate" danger/>
    </div>
  )
}
