import { useState, useEffect } from 'react'
import { applicationService, tenantService, propertyService } from '../services/housingServices'
import StatusBadge from '../components/StatusBadge'
import { Modal } from '../components/Modal'
import { Plus, Search, Edit, RefreshCw, CheckCircle, XCircle, Clock } from 'lucide-react'

const EMPTY = { tenant_id: '', property_id: '', application_date: new Date().toISOString().slice(0,10), status: 'Submitted', decision_reason: '' }

const STATUS_ICONS = {
  SUBMITTED: <Clock size={14} className="text-blue-500"/>,
  UNDER_REVIEW: <Clock size={14} className="text-yellow-500"/>,
  APPROVED: <CheckCircle size={14} className="text-green-500"/>,
  REJECTED: <XCircle size={14} className="text-red-500"/>,
  WITHDRAWN: <XCircle size={14} className="text-gray-400"/>,
}

export default function ApplicationsPage() {
  const [apps, setApps] = useState([])
  const [tenants, setTenants] = useState([])
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const [ar, tr, pr] = await Promise.all([
        applicationService.list().catch(() => ({ data: [] })),
        tenantService.list().catch(() => ({ data: [] })),
        propertyService.list().catch(() => ({ data: [] }))
      ])
      setApps(ar.data || [])
      setTenants(tr.data || [])
      setProperties(pr.data || [])
    } catch {
      setApps([])
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = apps.filter(a => {
    const s = search.toLowerCase()
    const idStr = String(a.application_id || a.id || '').toLowerCase()
    const statusStr = String(a.status || '').toLowerCase()
    const tStr = String(a.tenant_id || '').toLowerCase()
    const pStr = String(a.property_id || '').toLowerCase()
    const matchSearch = idStr.includes(s) || statusStr.includes(s) || tStr.includes(s) || pStr.includes(s)
    const matchStatus = statusFilter === 'ALL' || String(a.status || '').toUpperCase() === statusFilter.toUpperCase()
    return matchSearch && matchStatus
  })

  const tenantName = (id) => {
    if (!id) return '—'
    const found = tenants.find(t => t.tenant_id === id || String(t.id) === String(id))
    return found ? `${found.name} (${found.tenant_id || found.id})` : String(id)
  }

  const propAddr = (id) => {
    if (!id) return '—'
    const found = properties.find(p => p.property_id === id || String(p.id) === String(id))
    return found ? `${found.address} (${found.property_id || found.id})` : String(id)
  }

  const handleSave = async () => {
    if (!form.tenant_id || !form.property_id) { setError('Tenant and property required'); return }
    setSaving(true)
    try {
      if (editing) {
        await applicationService.update(editing.application_id || editing.id, form)
      } else {
        const payload = {
          ...form,
          application_id: form.application_id || `APP-${Math.floor(1000 + Math.random() * 9000)}`
        }
        await applicationService.create(payload)
      }
      setShowCreate(false); setEditing(null); load()
    } catch (e) { setError(e?.response?.data?.detail || 'Save failed') }
    setSaving(false)
  }

  const AppForm = (
    <div className="space-y-3">
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Tenant</label>
        <select
          value={form.tenant_id}
          onChange={e=>setForm(f=>({...f,tenant_id:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Select tenant…</option>
          {tenants.map(t => (
            <option key={t.tenant_id || t.id} value={t.tenant_id || t.id}>
              {t.name} ({t.tenant_id || `TEN-${t.id}`})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Property</label>
        <select
          value={form.property_id}
          onChange={e=>setForm(f=>({...f,property_id:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Select property…</option>
          {properties.map(p => (
            <option key={p.property_id || p.id} value={p.property_id || p.id}>
              {p.address} ({p.property_id || `PROP-${p.id}`})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Application Date</label>
        <input type="date" value={form.application_date||''} onChange={e=>setForm(f=>({...f,application_date:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
        <select value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          {['Submitted','Under Review','Approved','Rejected','Withdrawn'].map(s=><option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Decision Reason</label>
        <textarea value={form.decision_reason||''} onChange={e=>setForm(f=>({...f,decision_reason:e.target.value}))} rows={3}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"/>
      </div>
    </div>
  )

  const counts = ['SUBMITTED','UNDER_REVIEW','APPROVED','REJECTED','WITHDRAWN'].reduce((acc,s)=>{
    acc[s] = apps.filter(a=>String(a.status || '').toUpperCase().replace(/\s+/g, '_') === s).length; return acc
  },{})

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rental Applications</h1>
          <p className="text-sm text-gray-500 mt-1">Track and manage all rental applications and decisions</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
          <button onClick={()=>{setForm(EMPTY);setError('');setShowCreate(true)}} className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
            <Plus size={16}/> New Application
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {Object.entries(counts).map(([s,c])=>(
          <div key={s} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            {STATUS_ICONS[s] || <Clock size={14} className="text-slate-400" />}
            <div>
              <p className="text-lg font-bold text-gray-900">{c}</p>
              <p className="text-xs text-gray-500">{s.replace('_',' ')}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-100 flex gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search applications..."
              className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"/>
          </div>
          <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="ALL">All Statuses</option>
            {['SUBMITTED','UNDER_REVIEW','APPROVED','REJECTED','WITHDRAWN'].map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          {loading ? <div className="p-12 text-center text-gray-400">Loading applications...</div> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['App ID','Tenant','Property','Date','Status','Decision Reason','Actions'].map(h=>(
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No applications found</td></tr>
                ) : filtered.map(a => (
                  <tr key={a.id || a.application_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-blue-700 font-semibold">{a.application_id || `APP-${a.id}`}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{tenantName(a.tenant_id)}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{propAddr(a.property_id)}</td>
                    <td className="px-4 py-3 text-gray-600">{String(a.application_date || '—').slice(0,10)}</td>
                    <td className="px-4 py-3"><StatusBadge status={a.status}/></td>
                    <td className="px-4 py-3 text-gray-500 text-xs max-w-xs truncate">{a.decision_reason || '—'}</td>
                    <td className="px-4 py-3">
                      <button onClick={()=>{setForm({...a});setError('');setEditing(a)}} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit size={14}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal isOpen={showCreate || !!editing} onClose={()=>{setShowCreate(false);setEditing(null)}}
        title={editing ? 'Update Application' : 'New Rental Application'}
        footer={<div className="flex justify-end gap-3">
          <button onClick={()=>{setShowCreate(false);setEditing(null)}} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60">{saving?'Saving…':'Save'}</button>
        </div>}>
        {AppForm}
      </Modal>
    </div>
  )
}
