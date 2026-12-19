import { useState, useEffect } from 'react'
import { leaseService, tenantService, propertyService, brokerService } from '../services/housingServices'
import StatusBadge from '../components/StatusBadge'
import RecordActions from '../components/RecordActions'
import RecordFilesButton from '../components/RecordFilesButton'
import { Modal, ConfirmDialog } from '../components/Modal'
import { Plus, Search, Edit, XCircle, RefreshCw, GitCommit } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const EMPTY = { tenant_id: '', property_id: '', start_date: '', end_date: '', monthly_rent: '', deposit: '', status: 'Active' }

export default function LeasesPage() {
  const { user } = useAuth()
  const [leases, setLeases] = useState([])
  const [tenants, setTenants] = useState([])
  const [properties, setProperties] = useState([])
  const [brokers, setBrokers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState(null)
  const [terminating, setTerminating] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [blockchainInfo, setBlockchainInfo] = useState(null)
  const [exitRequests, setExitRequests] = useState([])

  const load = async () => {
    setLoading(true)
    try {
      const [lr, tr, pr, br] = await Promise.all([
        leaseService.list().catch(() => ({ data: [] })),
        tenantService.list().catch(() => ({ data: [] })),
        propertyService.list().catch(() => ({ data: [] })),
        brokerService.list().catch(() => ({ data: [] }))
      ])
      setLeases(lr.data || [])
      setTenants(tr.data || [])
      setProperties(pr.data || [])
      setBrokers(br.data || [])
      if (user?.role === 'LANDLORD' || ['ADMIN', 'MANAGER'].includes(user?.role)) {
        const er = await leaseService.listExitRequests().catch(() => ({ data: [] }))
        setExitRequests(er.data || [])
      }
    } catch {
      setLeases([])
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = leases.filter(l => {
    const s = search.toLowerCase()
    const idStr = String(l.lease_id || l.id || '').toLowerCase()
    const statusStr = String(l.status || '').toLowerCase()
    const tStr = String(l.tenant_id || '').toLowerCase()
    const pStr = String(l.property_id || '').toLowerCase()
    return idStr.includes(s) || statusStr.includes(s) || tStr.includes(s) || pStr.includes(s)
  })

  const openCreate = () => { setForm(EMPTY); setError(''); setBlockchainInfo(null); setShowCreate(true) }
  const openEdit = (l) => { setForm({ ...l }); setError(''); setEditing(l) }
  const reviewExit = async (id, status) => { try { await leaseService.reviewExitRequest(id, status); await load() } catch (e) { setError(e?.response?.data?.detail || 'Could not review request') } }

  const handleSave = async () => {
    if (!form.tenant_id || !form.property_id || !form.start_date) {
      setError('Tenant, Property, and Start Date are required')
      return
    }
    setSaving(true)
    try {
      let res
      if (editing) {
        res = await leaseService.update(editing.lease_id || editing.id, form)
      } else {
        // Derive landlord_id from property if available
        const selectedProp = properties.find(p => p.property_id === form.property_id || String(p.id) === String(form.property_id))
        const payload = {
          ...form,
          lease_id: form.lease_id || `LEASE-${Math.floor(1000 + Math.random() * 9000)}`,
          landlord_id: form.landlord_id || selectedProp?.owner_id || 'LAND001',
          monthly_rent: Number(form.monthly_rent) || 1500,
          deposit: Number(form.deposit) || 1500
        }
        res = await leaseService.create(payload)
      }
      if (res?.data?.blockchain_tx) setBlockchainInfo(res.data.blockchain_tx)
      setShowCreate(false)
      setEditing(null)
      load()
    } catch (e) {
      setError(e?.response?.data?.detail || 'Save failed')
    }
    setSaving(false)
  }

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

  const LeaseForm = (
    <div className="space-y-3">
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Tenant</label>
        <select
          value={form.tenant_id}
          onChange={e => setForm(f => ({ ...f, tenant_id: e.target.value }))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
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
          onChange={e => setForm(f => ({ ...f, property_id: e.target.value }))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Select property…</option>
          {properties.map(p => (
            <option key={p.property_id || p.id} value={p.property_id || p.id}>
              {p.address} ({p.property_id || `PROP-${p.id}`})
            </option>
          ))}
        </select>
      </div>
      <div><label className="block text-xs font-medium text-gray-600 mb-1">Broker</label><select value={form.broker_code || ''} onChange={e => setForm(f => ({ ...f, broker_code: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"><option value="">No broker</option>{brokers.map(b => <option key={b.broker_code} value={b.broker_code}>{b.name} ({b.broker_code})</option>)}</select></div>
      <div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium text-gray-600">Deal value (%)<input type="number" min="0" step="0.1" value={form.deal_value ?? ''} onChange={e => setForm(f => ({ ...f, deal_value: e.target.value ? Number(e.target.value) : null }))} className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></label><label className="text-xs font-medium text-gray-600">Deal duration<input value={form.deal_duration || ''} onChange={e => setForm(f => ({ ...f, deal_duration: e.target.value }))} placeholder="e.g. 1 month" className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" /></label></div>
      {[['start_date', 'Start Date', 'date'], ['end_date', 'End Date', 'date'], ['monthly_rent', 'Monthly Rent ($)', 'number'], ['deposit', 'Deposit ($)', 'number']].map(([k, label, type]) => (
        <div key={k}>
          <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
          <input
            type={type}
            value={form[k] || ''}
            onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      ))}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
        <select
          value={form.status || 'Active'}
          onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="Active">Active</option>
          <option value="Renewed">Renewed</option>
          <option value="Terminated">Terminated</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
        </select>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      {exitRequests.some(r => r.status === 'Pending') && <section className="rounded-xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-semibold text-gray-900">Tenant move-out requests</h2><div className="mt-3 space-y-2">{exitRequests.filter(r => r.status === 'Pending').map(r => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white p-4"><div><p className="font-semibold">{tenantName(r.tenant_id)} requests to leave {propAddr(r.property_id)}</p><p className="mt-1 text-xs text-gray-500">Requested date: {r.requested_move_out_date}{r.reason ? ' · ' + r.reason : ''}</p></div><div className="flex gap-2"><button onClick={() => reviewExit(r.id, 'Rejected')} className="rounded-lg border px-3 py-2 text-xs font-semibold text-slate-700">Decline</button><button onClick={() => reviewExit(r.id, 'Approved')} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white">Approve move-out</button></div></div>)}</div></section>}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lease Management</h1>
          <p className="text-sm text-gray-500 mt-1">Create and track lease agreements — each new lease is recorded on the blockchain</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18} /></button>
          {user?.role !== 'TENANT' && <button onClick={openCreate} className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800"><Plus size={16} /> New Lease</button>}
        </div>
      </div>

      {blockchainInfo && (
        <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 flex items-start gap-3">
          <GitCommit size={20} className="text-teal-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-teal-800">Lease committed to blockchain</p>
            <p className="text-xs text-teal-600 font-mono mt-1">TX Hash: {blockchainInfo.tx_hash || 'N/A'}</p>
            <p className="text-xs text-teal-600">
              Block: {blockchainInfo.block_number || 'N/A'} · Record: {String(blockchainInfo.record_hash || '').slice(0, 32)}…
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-100">
          <div className="relative w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search leases..."
              className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-gray-400">Loading leases...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['Lease ID', 'Tenant', 'Property', 'Start', 'End', 'Rent/mo', 'Deposit', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">No leases found</td></tr>
                ) : filtered.map(l => (
                  <tr key={l.id || l.lease_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-blue-700 font-semibold">{l.lease_id || `LEASE-${l.id}`}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{tenantName(l.tenant_id)}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{propAddr(l.property_id)}</td>
                    <td className="px-4 py-3 text-gray-600">{String(l.start_date || '—').slice(0, 10)}</td>
                    <td className="px-4 py-3 text-gray-600">{String(l.end_date || '—').slice(0, 10)}</td>
                    <td className="px-4 py-3 font-medium">{l.monthly_rent ? `$${Number(l.monthly_rent).toLocaleString()}` : '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{l.deposit ? `$${Number(l.deposit).toLocaleString()}` : '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <RecordFilesButton type="leases" recordId={l.lease_id}/>
                        <RecordActions title="Lease record" reference={l.lease_id} fields={[
                          ['Lease ID', l.lease_id], ['Tenant', tenantName(l.tenant_id)],
                          ['Landlord ID', l.landlord_id], ['Property', propAddr(l.property_id)],
                          ['Start date', l.start_date], ['End date', l.end_date],
                          ['Monthly rent', l.monthly_rent], ['Deposit', l.deposit],
                          ['Status', l.status], ['Document hash', l.document_hash],
                        ]}/>
                        {user?.role !== 'TENANT' && <button onClick={() => openEdit(l)} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="Edit"><Edit size={14} /></button>}
                        {user?.role !== 'TENANT' && String(l.status).toUpperCase() === 'ACTIVE' && (
                          <button onClick={() => setTerminating(l)} className="p-1 text-red-500 hover:bg-red-50 rounded" title="Terminate"><XCircle size={14} /></button>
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

      <Modal
        isOpen={showCreate || !!editing}
        onClose={() => { setShowCreate(false); setEditing(null) }}
        title={editing ? 'Edit Lease' : 'Create New Lease'}
        footer={
          <div className="flex justify-end gap-3">
            <button onClick={() => { setShowCreate(false); setEditing(null) }} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60">
              {saving ? 'Saving…' : 'Save & Record'}
            </button>
          </div>
        }
      >
        {LeaseForm}
      </Modal>

      <ConfirmDialog
        isOpen={!!terminating}
        onClose={() => setTerminating(null)}
        onConfirm={() => {
          leaseService.terminate(terminating.lease_id || terminating.id, 'Terminated by administrative request')
            .then(load)
            .catch(() => {
              leaseService.update(terminating.lease_id || terminating.id, { status: 'Terminated' }).then(load)
            })
          setTerminating(null)
        }}
        title="Terminate Lease"
        message={`Are you sure you want to terminate lease ${terminating?.lease_id || terminating?.id}?`}
        confirmText="Terminate"
        danger
      />
    </div>
  )
}
