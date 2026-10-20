import { useState, useEffect } from 'react'
import { documentService } from '../services/housingServices'
import StatusBadge from '../components/StatusBadge'
import { RefreshCw, Upload, FileText, CheckCircle, Hash, ExternalLink } from 'lucide-react'

export default function DocumentsPage() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState(null)
  const [docType, setDocType] = useState('LEASE')
  const [entityId, setEntityId] = useState('')
  const [uploadResult, setUploadResult] = useState(null)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await documentService.list()
      setDocs(res.data || [])
    } catch { setDocs([]) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) { setError('Please select a file'); return }
    setUploading(true); setError(''); setUploadResult(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('document_type', docType)
      if (entityId) formData.append('entity_id', entityId)
      const res = await documentService.upload(formData)
      setUploadResult(res.data)
      setFile(null); setEntityId('')
      load()
    } catch (e) {
      setError(e?.response?.data?.detail || 'Upload failed')
    }
    setUploading(false)
  }

  const truncHash = (h) => h ? `${h.slice(0,20)}…${h.slice(-8)}` : '—'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Document Management</h1>
          <p className="text-sm text-gray-500 mt-1">Upload and verify housing documents with cryptographic hash anchoring</p>
        </div>
        <button onClick={load} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><Upload size={14}/> Upload Document</h2>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Document Type</label>
                <select value={docType} onChange={e=>setDocType(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {['LEASE','APPLICATION','COMPLAINT','INSPECTION','OTHER'].map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Entity ID (optional)</label>
                <input value={entityId} onChange={e=>setEntityId(e.target.value)} placeholder="Lease/Tenant ID…"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-2">File</label>
                <div className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${file ? 'border-blue-300 bg-blue-50' : 'border-gray-300 hover:border-blue-300 hover:bg-gray-50'}`}
                  onClick={()=>document.getElementById('doc-upload').click()}>
                  <input id="doc-upload" type="file" className="hidden" onChange={e=>setFile(e.target.files[0])}
                    accept=".pdf,.doc,.docx,.txt,.png,.jpg"/>
                  {file ? (
                    <div>
                      <FileText size={24} className="text-blue-500 mx-auto mb-1"/>
                      <p className="text-sm text-blue-700 font-medium">{file.name}</p>
                      <p className="text-xs text-blue-500">{(file.size/1024).toFixed(1)} KB</p>
                    </div>
                  ) : (
                    <div>
                      <Upload size={24} className="text-gray-400 mx-auto mb-1"/>
                      <p className="text-sm text-gray-500">Click to select file</p>
                      <p className="text-xs text-gray-400">PDF, DOC, TXT, PNG, JPG</p>
                    </div>
                  )}
                </div>
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button type="submit" disabled={uploading || !file}
                className="w-full bg-blue-700 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-800 disabled:opacity-60">
                {uploading ? 'Uploading & Hashing…' : 'Upload & Anchor to Ledger'}
              </button>
            </form>

            {uploadResult && (
              <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-500"/>
                  <p className="text-sm font-semibold text-green-700">Document uploaded successfully</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">SHA-256 Hash</p>
                  <p className="text-xs font-mono text-green-700 break-all bg-green-100 p-2 rounded">{uploadResult.file_hash || uploadResult.document_hash || '—'}</p>
                </div>
                {uploadResult.ipfs_hash && (
                  <div>
                    <p className="text-xs text-gray-500">IPFS CID</p>
                    <p className="text-xs font-mono text-blue-700">{uploadResult.ipfs_hash}</p>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        <div className="col-span-2 bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">Uploaded Documents ({docs.length})</h2>
          </div>
          <div className="overflow-x-auto">
            {loading ? <div className="p-12 text-center text-gray-400">Loading documents...</div> : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    {['ID','Filename','Type','Hash','IPFS','Status','Uploaded'].map(h=>(
                      <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {docs.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No documents uploaded yet</td></tr>
                  ) : docs.map(d => (
                    <tr key={d.id || d.document_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-blue-700 font-semibold">{d.document_id || `DOC-${d.id}`}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileText size={14} className="text-gray-400"/>
                          <span className="text-gray-800 text-xs max-w-32 truncate">{d.filename || d.original_filename || 'document'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">{d.document_type || d.type}</span></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Hash size={12} className="text-gray-400"/>
                          <span className="font-mono text-xs text-gray-600">{truncHash(d.file_hash || d.document_hash)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{d.ipfs_hash ? <span className="text-blue-600">{String(d.ipfs_hash).slice(0,12)}…</span> : <span className="text-gray-400">Local</span>}</td>
                      <td className="px-4 py-3"><StatusBadge status={d.status || 'UPLOADED'}/></td>
                      <td className="px-4 py-3 text-xs text-gray-500">{d.created_at ? new Date(d.created_at).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
