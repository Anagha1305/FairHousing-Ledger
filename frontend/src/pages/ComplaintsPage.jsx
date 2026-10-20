import { useState, useEffect } from 'react'
import { complaintService, tenantService, propertyService } from '../services/housingServices'
import StatusBadge from '../components/StatusBadge'
import { Modal } from '../components/Modal'
import { Plus, Search, Edit, RefreshCw, AlertTriangle, Shield } from 'lucide-react'

const EMPTY = { complainant_id: '', respondent_type: 'LANDLORD', property_id: '', description: '', category: 'DISCRIMINATION', status: 'OPEN', risk_level: 'MEDIUM' }

const CATEGORIES = ['DISCRIMINATION','MAINTENANCE','HARASSMENT','ILLEGAL_EVICTION','LEASE_VIOLATION','PRIVACY','OTHER']
const RISK_COLORS = { HIGH: 'bg-red-100 text-red-700', MEDIUM: 'bg-yellow-100 text-yellow-700', LOW: 'bg-green-100 text-green-700' }

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState([])
  const [tenants, setTenants] = useState([])
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('ALL')
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const [cr, tr, pr] = await Promise.all([
        complaintService.list().catch(() => ({ data: [] })),
        tenantService.list().catch(() => ({ data: [] })),
        propertyService.list().catch(() => ({ data: [] }))
      ])
      setComplaints(cr.data || [])
      setTenants(tr.data || [])
      setProperties(pr.data || [])
    } catch {
      setComplaints([])
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = complaints.filter(c => {
    const s = search.toLowerCase()
    const desc = String(c.description || '').toLowerCase()
    const cat = String(c.category || '').toLowerCase()
    const idStr = String(c.complaint_id || c.id || '').toLowerCase()
    const matchSearch = desc.includes(s) || cat.includes(s) || idStr.includes(s)
    const matchCat = catFilter === 'ALL' || String(c.category || '').toUpperCase() === catFilter.toUpperCase()
    return matchSearch && matchCat
  })

  const tenantName = (id) => {
    if (!id) return 'Unknown'
    const found = tenants.find(t => t.tenant_id === id || String(t.id) === String(id))
    return found ? `${found.name} (${found.tenant_id || found.id})` : String(id)
  }

  const propAddr = (id) => {
    if (!id) return '—'
    const found = properties.find(p => p.property_id === id || String(p.id) === String(id))
    return found ? `${found.address} (${found.property_id || found.id})` : String(id)
  }

  const handleSave = async () => {
    if (!form.complainant_id || !form.description) { setError('Complainant and description required'); return }
    setSaving(true)
    try {
      if (editing) {
        await complaintService.update(editing.complaint_id || editing.id, form)
      } else {
        const payload = {
          ...form,
          complaint_id: form.complaint_id || `COMP-${Math.floor(1000 + Math.random() * 9000)}`
        }
        await complaintService.create(payload)
      }
      setShowCreate(false); setEditing(null); load()
    } catch (e) { setError(e?.response?.data?.detail || 'Save failed') }
    setSaving(false)
  }

  const ComplaintForm = (
    <div className="space-y-3">
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Complainant (Tenant)</label>
        <select value={form.complainant_id} onChange={e=>setForm(f=>({...f,complainant_id:e.target.value}))}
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
        <select value={form.property_id} onChange={e=>setForm(f=>({...f,property_id:e.target.value}))}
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
        <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
        <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Risk Level</label>
        <select value={form.risk_level} onChange={e=>setForm(f=>({...f,risk_level:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
        <select value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="OPEN">OPEN</option>
          <option value="UNDER_INVESTIGATION">UNDER_INVESTIGATION</option>
          <option value="RESOLVED">RESOLVED</option>
          <option value="DISMISSED">DISMISSED</option>
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
        <textarea value={form.description||''} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={4}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" placeholder="Describe the complaint in detail…"/>
      </div>
    </div>
  )

  const byRisk = (lvl) => complaints.filter(c => String(c.risk_level || '').toUpperCase() === lvl).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Housing Discrimination Tracker</h1>
          <p className="text-sm text-gray-500 mt-1">Log and track housing complaints and discrimination allegations</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
          <button onClick={()=>{setForm(EMPTY);setError('');setShowCreate(true)}} className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
            <Plus size={16}/> File Complaint
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-100 flex gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search complaints..."
              className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"/>
          </div>
          <select value={catFilter} onChange={e=>setCatFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none">
            <option value="ALL">All Categories</option>
            {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          {loading ? <div className="p-12 text-center text-gray-400">Loading complaints...</div> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['Complaint ID','Complainant','Property','Category','Risk','Status','Description','Actions'].map(h=>(
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No complaints found</td></tr>
                ) : filtered.map(c => (
                  <tr key={c.id || c.complaint_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-blue-700 font-semibold">{c.complaint_id || `COMP-${c.id}`}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{tenantName(c.complainant_id)}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs max-w-xs truncate">{propAddr(c.property_id)}</td>
                    <td className="px-4 py-3"><span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">{c.category}</span></td>
                    <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${RISK_COLORS[c.risk_level]||'bg-gray-100 text-gray-600'}`}>{c.risk_level}</span></td>
                    <td className="px-4 py-3"><StatusBadge status={c.status}/></td>
                    <td className="px-4 py-3 text-gray-500 text-xs max-w-xs truncate">{c.description}</td>
                    <td className="px-4 py-3">
                      <button onClick={()=>{setForm({...c});setError('');setEditing(c)}} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit size={14}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal isOpen={showCreate || !!editing} onClose={()=>{setShowCreate(false);setEditing(null)}}
        title={editing ? 'Update Complaint' : 'File New Complaint'}
        footer={<div className="flex justify-end gap-3">
          <button onClick={()=>{setShowCreate(false);setEditing(null)}} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60">{saving?'Saving…':'Submit'}</button>
        </div>}>
        {ComplaintForm}
      </Modal>
    </div>
  )
}
