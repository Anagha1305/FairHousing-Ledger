import { useState, useEffect } from 'react'
import { auditService } from '../services/housingServices'
import { RefreshCw, Activity, Clock, User } from 'lucide-react'

const ACTION_COLORS = {
  CREATE: 'bg-green-100 text-green-700',
  UPDATE: 'bg-blue-100 text-blue-700',
  DELETE: 'bg-red-100 text-red-700',
  LOGIN: 'bg-purple-100 text-purple-700',
  BLOCKCHAIN_COMMIT: 'bg-teal-100 text-teal-700',
  COMPLIANCE_CHECK: 'bg-yellow-100 text-yellow-700',
  DOCUMENT_UPLOAD: 'bg-orange-100 text-orange-700',
  VIEW: 'bg-gray-100 text-gray-600',
}

export default function AuditPage() {
  const [today] = useState(() => new Date().toDateString())
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await auditService.list()
      setLogs(res.data || [])
    } catch { setLogs([]) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const actions = ['ALL', ...new Set(logs.map(l => l.action).filter(Boolean))]
  const filtered = logs.filter(l => {
    const matchFilter = filter === 'ALL' || l.action === filter
    const s = search.toLowerCase()
    const matchSearch = !search || 
      String(l.entity_type || '').toLowerCase().includes(s) ||
      String(l.entity_id || '').toLowerCase().includes(s) ||
      String(l.user_id || '').toLowerCase().includes(s) ||
      String(l.action || '').toLowerCase().includes(s)
    return matchFilter && matchSearch
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Trail</h1>
          <p className="text-sm text-gray-500 mt-1">Recent application audit events (up to 500 records)</p>
        </div>
        <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          ['Total Events', logs.length, 'text-blue-700'],
          ['Today', logs.filter(l=>l.timestamp && new Date(l.timestamp).toDateString()===today).length, 'text-green-700'],
          ['Blockchain Commits', logs.filter(l=>l.action==='BLOCKCHAIN_COMMIT').length, 'text-teal-700'],
          ['Compliance Checks', logs.filter(l=>l.action==='COMPLIANCE_CHECK').length, 'text-yellow-700'],
        ].map(([label,val,cls])=>(
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className={`text-2xl font-bold ${cls}`}>{val}</p>
            <p className="text-xs text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-100 flex gap-3">
          <div className="relative flex-1 max-w-sm">
            <Activity size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search audit logs…"
              className="pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"/>
          </div>
          <select value={filter} onChange={e=>setFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none">
            {actions.map(a=><option key={a}>{a}</option>)}
          </select>
          <span className="self-center text-xs text-gray-400">{filtered.length} events</span>
        </div>

        <div className="overflow-x-auto">
          {loading ? <div className="p-12 text-center text-gray-400">Loading audit trail…</div> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['Timestamp','Action','Entity Type','Entity ID','User','IP Address','Details'].map(h=>(
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No audit events found</td></tr>
                ) : filtered.map((l, i) => (
                  <tr key={l.id || i} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Clock size={12} className="text-gray-400"/>
                        <span className="text-xs text-gray-600">{l.timestamp ? new Date(l.timestamp).toLocaleString() : '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ACTION_COLORS[l.action] || 'bg-gray-100 text-gray-600'}`}>
                        {l.action || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{l.entity_type || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{String(l.entity_id || '—').slice(0,16)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <User size={12} className="text-gray-400"/>
                        <span className="text-xs text-gray-600">{String(l.user_id || 'system').slice(0,12)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 font-mono">{l.ip_address || '127.0.0.1'}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">{l.details || l.description || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
