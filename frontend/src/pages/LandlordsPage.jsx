import { useState, useEffect } from 'react'
import { landlordService } from '../services/housingServices'
import StatusBadge from '../components/StatusBadge'
import { Modal, ConfirmDialog } from '../components/Modal'
import { Plus, Search, Edit, UserX, RefreshCw, Star } from 'lucide-react'

const EMPTY = { name: '', contact: '', rating: 5, status: 'Active' }

export default function LandlordsPage() {
  const [landlords, setLandlords] = useState([])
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
      const res = await landlordService.list()
      setLandlords(res.data || [])
    } catch { setLandlords([]) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = landlords.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    (l.contact && String(l.contact).toLowerCase().includes(search.toLowerCase())) ||
    (l.landlord_id && String(l.landlord_id).toLowerCase().includes(search.toLowerCase()))
  )

  const openCreate = () => { setForm(EMPTY); setError(''); setShowCreate(true) }
  const openEdit = (l) => { setForm({ ...l, contact: l.contact || l.contact_email || '' }); setError(''); setEditing(l) }

  const handleSave = async () => {
    if (!form.name) { setError('Name is required'); return }
    setSaving(true)
    try {
      if (editing) { await landlordService.update(editing.id, form) }
      else { await landlordService.create(form) }
      setShowCreate(false); setEditing(null); load()
    } catch (e) { setError(e?.response?.data?.detail || 'Save failed') }
    setSaving(false)
  }

  const LandlordForm = (
    <div className="space-y-3">
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Full Name</label>
        <input type="text" value={form.name||''} onChange={e=>setForm(f=>({...f,name:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Contact (Email or Phone)</label>
        <input type="text" value={form.contact||''} onChange={e=>setForm(f=>({...f,contact:e.target.value}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Rating (1–10)</label>
        <input type="number" min={1} max={10} step={0.1} value={form.rating||5} onChange={e=>setForm(f=>({...f,rating:parseFloat(e.target.value)||5}))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
      </div>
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

  const RatingStars = ({ rating }) => (
    <div className="flex items-center gap-1">
      <Star size={12} className={rating >= 7 ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 fill-gray-300'}/>
      <span className={`text-xs font-medium ${rating >= 7 ? 'text-yellow-700' : rating >= 4 ? 'text-blue-700' : 'text-red-600'}`}>{rating}/10</span>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Landlord Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage registered landlords and their portfolios</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
          <button onClick={openCreate} className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
            <Plus size={16}/> Add Landlord
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-100">
          <div className="relative w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search landlords..."
              className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"/>
          </div>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-gray-400">Loading landlords...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['Landlord ID','Name','Contact','Rating','Properties','Status','Actions'].map(h=>(
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No landlords found</td></tr>
                ) : filtered.map(l => (
                  <tr key={l.id || l.landlord_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-blue-700 font-semibold">{l.landlord_id || `LAND-${l.id}`}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{l.name}</td>
                    <td className="px-4 py-3 text-gray-600">{l.contact || l.contact_email || l.contact_phone || '—'}</td>
                    <td className="px-4 py-3"><RatingStars rating={l.rating || 5}/></td>
                    <td className="px-4 py-3 text-gray-600">{l.total_properties || 0}</td>
                    <td className="px-4 py-3"><StatusBadge status={l.status}/></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={()=>openEdit(l)} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="Edit"><Edit size={14}/></button>
                        {String(l.status).toUpperCase() !== 'INACTIVE' && (
                          <button onClick={()=>setDeactivating(l)} className="p-1 text-red-500 hover:bg-red-50 rounded" title="Deactivate"><UserX size={14}/></button>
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
        title={editing ? 'Edit Landlord' : 'Add New Landlord'}
        footer={<div className="flex justify-end gap-3">
          <button onClick={()=>{setShowCreate(false);setEditing(null)}} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60">{saving?'Saving…':'Save'}</button>
        </div>}>
        {LandlordForm}
      </Modal>

      <ConfirmDialog isOpen={!!deactivating} onClose={()=>setDeactivating(null)} onConfirm={()=>{landlordService.update(deactivating.id,{status:'Inactive'}).then(load);setDeactivating(null)}}
        title="Deactivate Landlord" message={`Deactivate ${deactivating?.name}?`} confirmText="Deactivate" danger/>
    </div>
  )
}
