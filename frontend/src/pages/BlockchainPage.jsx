import { useState, useEffect } from 'react'
import { blockchainService } from '../services/housingServices'
import { RefreshCw, Link, Shield, CheckCircle, XCircle, Clock, Hash } from 'lucide-react'

export default function BlockchainPage() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [verifyHash, setVerifyHash] = useState('')
  const [verifyResult, setVerifyResult] = useState(null)
  const [verifying, setVerifying] = useState(false)
  const [stats, setStats] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [rr, sr] = await Promise.all([
        blockchainService.getRecords(),
        blockchainService.getStats().catch(() => ({ data: null }))
      ])
      setRecords(rr.data?.records || rr.data || [])
      setStats(sr.data)
    } catch { setRecords([]) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleVerify = async () => {
    if (!verifyHash.trim()) return
    setVerifying(true); setVerifyResult(null)
    try {
      const res = await blockchainService.verify(verifyHash.trim())
      setVerifyResult(res.data)
    } catch { setVerifyResult({ verified: false, message: 'Hash not found in ledger' }) }
    setVerifying(false)
  }

  const truncHash = (h) => h ? `${h.slice(0,12)}…${h.slice(-8)}` : '—'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Blockchain Ledger Explorer</h1>
          <p className="text-sm text-gray-500 mt-1">View and verify immutable housing records on the distributed ledger</p>
        </div>
        <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
      </div>

      {stats && (
        <div className="grid grid-cols-4 gap-4">
          {[
            ['Total Blocks', stats.total_records || records.length, 'bg-blue-50 border-blue-200 text-blue-700'],
            ['Verified Records', stats.verified_count || records.length, 'bg-green-50 border-green-200 text-green-700'],
            ['Chain Integrity', stats.chain_valid !== false ? '✓ Valid' : '✗ Broken', stats.chain_valid !== false ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'],
            ['Contract Address', '0x5FbDB…0aa3', 'bg-purple-50 border-purple-200 text-purple-700'],
          ].map(([label, val, cls]) => (
            <div key={label} className={`${cls} border rounded-xl p-4`}>
              <p className="text-lg font-bold font-mono">{val}</p>
              <p className="text-xs mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">🔍 Verify Record Hash</h2>
        <div className="flex gap-3">
          <input value={verifyHash} onChange={e=>setVerifyHash(e.target.value)} placeholder="Enter record hash to verify…"
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"/>
          <button onClick={handleVerify} disabled={verifying || !verifyHash.trim()}
            className="flex items-center gap-2 bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 disabled:opacity-60">
            {verifying ? <><RefreshCw size={14} className="animate-spin"/> Verifying…</> : <><Shield size={14}/> Verify</>}
          </button>
        </div>
        {verifyResult && (
          <div className={`mt-3 p-3 rounded-lg border flex items-center gap-2 ${verifyResult.verified ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            {verifyResult.verified ? <CheckCircle size={16} className="text-green-500"/> : <XCircle size={16} className="text-red-500"/>}
            <span className={`text-sm font-medium ${verifyResult.verified ? 'text-green-700' : 'text-red-700'}`}>
              {verifyResult.verified ? '✓ Record verified on chain' : '✗ Record not found or tampered'}
            </span>
            {verifyResult.message && <span className="text-xs text-gray-500">— {verifyResult.message}</span>}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">Ledger Records ({records.length})</h2>
          </div>
          <div className="overflow-x-auto">
            {loading ? <div className="p-12 text-center text-gray-400">Loading ledger...</div> : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    {['Block','Record Hash','Previous Hash','Entity Type','Timestamp','Status'].map(h=>(
                      <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {records.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No blockchain records</td></tr>
                  ) : records.map((r, i) => (
                    <tr key={r.id || i} className={`hover:bg-gray-50 cursor-pointer ${selectedRecord?.id === r.id ? 'bg-blue-50' : ''}`}
                      onClick={()=>setSelectedRecord(selectedRecord?.id === r.id ? null : r)}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <div className="w-6 h-6 bg-blue-100 text-blue-700 rounded text-xs font-bold flex items-center justify-center">{r.block_number || i+1}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-blue-700">{truncHash(r.record_hash)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-400">{truncHash(r.previous_hash)}</td>
                      <td className="px-4 py-3"><span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">{r.entity_type || 'RECORD'}</span></td>
                      <td className="px-4 py-3 text-xs text-gray-500">{r.created_at ? new Date(r.created_at).toLocaleString() : '—'}</td>
                      <td className="px-4 py-3">
                        {r.is_tampered ? (
                          <span className="flex items-center gap-1 text-xs text-red-600"><XCircle size={12}/> Tampered</span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-green-600"><CheckCircle size={12}/> Verified</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          {selectedRecord ? (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2"><Link size={14}/> Block Details</h3>
              {[
                ['Block Number', selectedRecord.block_number || '—'],
                ['Entity Type', selectedRecord.entity_type || '—'],
                ['Entity ID', String(selectedRecord.entity_id || '—').slice(0,16)],
                ['Tx Hash', String(selectedRecord.tx_hash || selectedRecord.record_hash || '—').slice(0,24) + '…'],
                ['Created', selectedRecord.created_at ? new Date(selectedRecord.created_at).toLocaleString() : '—'],
              ].map(([label, val]) => (
                <div key={label}>
                  <p className="text-xs text-gray-400">{label}</p>
                  <p className="text-xs font-mono text-gray-800 break-all mt-0.5">{val}</p>
                </div>
              ))}
              <div>
                <p className="text-xs text-gray-400 mb-1">Record Hash</p>
                <p className="text-xs font-mono text-blue-700 break-all bg-blue-50 p-2 rounded">{selectedRecord.record_hash || '—'}</p>
                <button onClick={()=>setVerifyHash(selectedRecord.record_hash || '')}
                  className="mt-2 text-xs text-blue-600 hover:underline">Copy to verifier ↑</button>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Previous Hash</p>
                <p className="text-xs font-mono text-gray-500 break-all bg-gray-50 p-2 rounded">{selectedRecord.previous_hash || '—'}</p>
              </div>
              <div className={`flex items-center gap-2 p-2 rounded-lg ${selectedRecord.is_tampered ? 'bg-red-50' : 'bg-green-50'}`}>
                {selectedRecord.is_tampered ? <XCircle size={14} className="text-red-500"/> : <CheckCircle size={14} className="text-green-500"/>}
                <span className={`text-xs font-medium ${selectedRecord.is_tampered ? 'text-red-700' : 'text-green-700'}`}>
                  {selectedRecord.is_tampered ? 'Record Tampered' : 'Chain Integrity: Valid'}
                </span>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-8">
              <Hash size={32} className="text-gray-300 mb-3"/>
              <p className="text-sm text-gray-400">Select a block to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
