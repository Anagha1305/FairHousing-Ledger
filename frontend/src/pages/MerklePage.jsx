import { useState, useEffect } from 'react'
import { merkleService } from '../services/housingServices'
import { RefreshCw, GitBranch, CheckCircle, XCircle, Lock, Search } from 'lucide-react'

export default function MerklePage() {
  const [root, setRoot] = useState(null)
  const [proofHash, setProofHash] = useState('')
  const [proofIndex, setProofIndex] = useState('')
  const [proofResult, setProofResult] = useState(null)
  const [proving, setProving] = useState(false)
  const [treeInfo, setTreeInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tamperResult, setTamperResult] = useState(null)
  const [tampering, setTampering] = useState(false)
  const [tamperData, setTamperData] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await merkleService.getRoot()
      setRoot(res.data?.root || res.data?.merkle_root)
      setTreeInfo(res.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const getProof = async () => {
    if (!proofHash.trim()) return
    setProving(true); setProofResult(null)
    try {
      const res = await merkleService.getProof(proofHash.trim())
      setProofResult(res.data)
    } catch { setProofResult({ verified: false, message: 'Hash not found in tree' }) }
    setProving(false)
  }

  const simulateTamper = async () => {
    if (!tamperData.trim()) return
    setTampering(true); setTamperResult(null)
    try {
      const res = await merkleService.verifyTamper(tamperData.trim())
      setTamperResult(res.data)
    } catch { setTamperResult({ tampered: true, message: 'Verification failed — possible tampering' }) }
    setTampering(false)
  }

  const truncHash = (h) => h ? `${String(h).slice(0,16)}…${String(h).slice(-8)}` : '—'

  const TreeNode = ({ level, index, hash, isLeaf }) => (
    <div className={`flex flex-col items-center ${isLeaf ? 'mt-2' : ''}`}>
      <div className={`px-3 py-1.5 rounded-lg border text-xs font-mono text-center max-w-xs ${
        isLeaf ? 'bg-blue-50 border-blue-200 text-blue-700' : 
        level === 0 ? 'bg-teal-50 border-teal-300 text-teal-800 font-bold' : 
        'bg-gray-50 border-gray-200 text-gray-600'
      }`}>
        <div className="text-xs text-gray-400 mb-0.5">{level === 0 ? 'ROOT' : isLeaf ? `Leaf ${index}` : `Node L${level}`}</div>
        {truncHash(hash)}
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Merkle Tree Explorer</h1>
          <p className="text-sm text-gray-500 mt-1">Visualize and verify cryptographic record integrity using Merkle proofs</p>
        </div>
        <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><Lock size={14}/> Merkle Root</h2>
          {loading ? <p className="text-gray-400 text-sm">Loading tree...</p> : (
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-stretch">
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-4">
                <p className="text-xs text-teal-600 mb-1">Current Merkle Root Hash</p>
                <p className="font-mono text-sm text-teal-800 break-all">{root || 'No records yet'}</p>
              </div>
              {treeInfo && (
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xl font-bold text-gray-800">{treeInfo.leaf_count || treeInfo.total_leaves || '—'}</p>
                    <p className="text-xs text-gray-500">Leaves</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xl font-bold text-gray-800">{treeInfo.tree_depth || treeInfo.depth || '—'}</p>
                    <p className="text-xs text-gray-500">Tree Depth</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div></div>

      {treeInfo?.leaves && treeInfo.leaves.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Tree Structure (Leaf Nodes)</h2>
          <div className="flex flex-wrap gap-2">
            {treeInfo.leaves.slice(0, 20).map((leaf, i) => (
              <div key={i} className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-center min-w-24">
                <p className="text-xs text-blue-400 mb-0.5">Leaf {i}</p>
                <p className="text-xs font-mono text-blue-700">{(leaf || '').slice(0,10)}…</p>
              </div>
            ))}
            {treeInfo.leaves.length > 20 && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 flex items-center">
                <p className="text-xs text-gray-400">+{treeInfo.leaves.length - 20} more</p>
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-col items-center gap-2">
            <div className="text-xs text-gray-400">↑ hashed pairwise ↑</div>
            <div className="bg-teal-50 border-2 border-teal-300 rounded-lg px-4 py-2">
              <p className="text-xs text-teal-500 text-center mb-0.5">ROOT</p>
              <p className="text-xs font-mono text-teal-800">{truncHash(root)}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2"><Search size={14}/> Get Merkle Proof</h2>
          <p className="text-xs text-gray-500 mb-3">Enter a record hash to generate a cryptographic proof of inclusion</p>
          <div className="space-y-3">
            <input value={proofHash} onChange={e=>setProofHash(e.target.value)} placeholder="Record hash (SHA-256)…"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            <button onClick={getProof} disabled={proving || !proofHash.trim()}
              className="w-full bg-blue-700 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-800 disabled:opacity-60">
              {proving ? 'Generating…' : 'Generate Proof'}
            </button>
          </div>
          {proofResult && (
            <div className="mt-4 space-y-2">
              <div className={`flex items-center gap-2 p-3 rounded-lg ${proofResult.verified !== false ? 'bg-green-50' : 'bg-red-50'}`}>
                {proofResult.verified !== false ? <CheckCircle size={14} className="text-green-500"/> : <XCircle size={14} className="text-red-500"/>}
                <span className={`text-sm font-medium ${proofResult.verified !== false ? 'text-green-700' : 'text-red-700'}`}>
                  {proofResult.verified !== false ? 'Proof valid — record included in tree' : proofResult.message || 'Not found'}
                </span>
              </div>
              {proofResult.proof && proofResult.proof.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Proof path ({proofResult.proof.length} nodes):</p>
                  {proofResult.proof.map((node, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs font-mono text-gray-600 py-0.5">
                      <span className="text-gray-400">{i+1}.</span>
                      <span className="text-gray-400">{node.direction || 'L'}</span>
                      <span>{String(node.hash || node || '').slice(0,24)}…</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2"><XCircle size={14} className="text-red-500"/> Tamper Detection Demo</h2>
          <p className="text-xs text-gray-500 mb-3">Simulate modifying a record to demonstrate how the Merkle tree detects tampering</p>
          <div className="space-y-3">
            <textarea value={tamperData} onChange={e=>setTamperData(e.target.value)} rows={3} placeholder="Enter modified/tampered data to verify against the tree…"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"/>
            <button onClick={simulateTamper} disabled={tampering || !tamperData.trim()}
              className="w-full bg-red-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-60">
              {tampering ? 'Checking…' : 'Check for Tampering'}
            </button>
          </div>
          {tamperResult && (
            <div className={`mt-4 p-3 rounded-lg border ${tamperResult.tampered ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
              {tamperResult.tampered ? (
                <div className="flex items-start gap-2">
                  <XCircle size={14} className="text-red-500 mt-0.5"/>
                  <div>
                    <p className="text-sm font-medium text-red-700">Tampering Detected!</p>
                    <p className="text-xs text-red-600 mt-1">{tamperResult.message || 'Data does not match any verified record in the Merkle tree.'}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <CheckCircle size={14} className="text-green-500"/>
                  <p className="text-sm font-medium text-green-700">Data integrity confirmed</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
