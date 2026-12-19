import { useState, useEffect } from 'react'
import { documentService, propertyService, brokerService } from '../services/housingServices'
import StatusBadge from '../components/StatusBadge'
import RecordActions from '../components/RecordActions'
import { RefreshCw, Upload, Download, FileText, CheckCircle, Hash } from 'lucide-react'

export default function DocumentsPage() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState(null)
  const [docType, setDocType] = useState('LEASE')
  const [entityId, setEntityId] = useState('')
  const [uploadResult, setUploadResult] = useState(null)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [downloadError, setDownloadError] = useState('')
  const [properties, setProperties] = useState([])
  const [brokers, setBrokers] = useState([])

  const load = async () => {
    setLoading(true); setLoadError('')
    try {
      const res = await documentService.list()
      setDocs(res.data || [])
    } catch (e) { setDocs([]); setLoadError(e?.response?.data?.detail || 'Could not load documents. Refresh to try again.') }
    setLoading(false)
  }

  useEffect(() => { load(); propertyService.list().then(r => setProperties(r.data || [])).catch(() => {}); brokerService.list().then(r => setBrokers(r.data || [])).catch(() => {}) }, [])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) { setError('Please select a file'); return }
    setUploading(true); setError(''); setUploadResult(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('document_type', docType)
      if (entityId) formData.append('entity_id', entityId)
      if (entityId) formData.append('property_id', entityId)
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

  const downloadOriginal = async (doc) => {
    setDownloadError('')
    try {
      const { data } = await documentService.download(doc.document_id)
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url; link.download = doc.filename || 'document'
      document.body.appendChild(link); link.click(); link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setDownloadError('The original file could not be downloaded. It may no longer be available in storage.')
    }
  }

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
                  <input id="doc-upload" type="file" className="hidden" onChange={e=>{const next=e.target.files?.[0]; if(next && next.size > 10 * 1024 * 1024){setError('Choose a file smaller than 10 MB.'); setFile(null); e.target.value=''; return} setError(''); setFile(next || null)}}
                    accept=".pdf,.docx,.txt"/>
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
                      <p className="text-xs text-gray-400">PDF, DOCX or TXT · maximum 10 MB</p>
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
            {downloadError && <p role="alert" className="mt-2 text-sm text-red-700">{downloadError}</p>}
          </div>
          <div className="overflow-x-auto">
            {loading ? <div className="p-12 text-center text-gray-400">Loading documents...</div> : loadError ? <div role="alert" className="p-8 text-center text-sm text-red-700">{loadError}</div> : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    {['ID','Filename','Property','Broker Name','Property Type','Type','Hash','IPFS','Status','Uploaded'].map(h=>(
                      <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {docs.length === 0 ? (
                    <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">No documents uploaded yet</td></tr>
                  ) : docs.map(d => (
                    (() => { const property = properties.find(p => p.property_id === (d.property_id || d.entity_id)); return <tr key={d.id || d.document_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-blue-700 font-semibold">{d.document_id || `DOC-${d.id}`}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileText size={14} className="text-gray-400"/>
                          <span className="text-gray-800 text-xs max-w-32 truncate">{d.filename || d.original_filename || 'document'}</span>
                          <RecordActions title="Document record" reference={d.document_id} fields={[
                            ['Document ID', d.document_id], ['Filename', d.filename], ['Type', d.file_type],
                            ['Uploaded by', d.uploaded_by], ['Property', property?.address || d.property_id],
                            ['Uploaded at', d.uploaded_at], ['Review status', d.compliance_status],
                            ['SHA-256', d.record_hash], ['Storage', d.storage_type],
                          ]}/>
                          {d.storage_type === 'Local development storage' && <button type="button" onClick={() => downloadOriginal(d)} title="Download original file" aria-label={`Download original ${d.filename}`} className="rounded p-1.5 text-emerald-800 hover:bg-emerald-50"><Download size={15}/></button>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{property?.address || d.property_id || '—'}</td>
                      <td className="px-4 py-3 text-xs">{brokers.find(b => b.broker_code === property?.broker_code)?.name || property?.broker_code || '—'}</td>
                      <td className="px-4 py-3 text-xs">{property?.property_type || '—'}</td>
                      <td className="px-4 py-3"><span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">{d.file_type}</span></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Hash size={12} className="text-gray-400"/>
                          <span className="font-mono text-xs text-gray-600">{truncHash(d.record_hash)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{d.ipfs_hash ? <span className="text-blue-600">{String(d.ipfs_hash).slice(0,12)}…</span> : <span className="text-gray-400">Local</span>}</td>
                      <td className="px-4 py-3"><StatusBadge status={d.compliance_status || 'UPLOADED'}/></td>
                      <td className="px-4 py-3 text-xs text-gray-500">{d.uploaded_at ? new Date(d.uploaded_at).toLocaleDateString() : '—'}</td>
                    </tr> })()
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
