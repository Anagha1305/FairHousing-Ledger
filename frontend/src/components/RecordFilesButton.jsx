import { useRef, useState } from 'react'
import { Download, Paperclip, Upload } from 'lucide-react'
import { Modal } from './Modal'
import { recordFileService } from '../services/housingServices'

export default function RecordFilesButton({ type, recordId }) {
  const [open, setOpen] = useState(false)
  const [files, setFiles] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const input = useRef(null)

  const load = async () => {
    setLoading(true); setError('')
    try { const { data } = await recordFileService.list(type, recordId); setFiles(data) }
    catch (e) { setError(e.response?.data?.detail || 'Could not load shared files.') }
    finally { setLoading(false) }
  }
  const show = () => { setSelected(null); setOpen(true); load() }
  const upload = async () => {
    if (!selected) return
    setLoading(true); setError('')
    try {
      await recordFileService.upload(type, recordId, selected)
      setSelected(null)
      if (input.current) input.current.value = ''
      await load()
    } catch (e) { setError(e.response?.data?.detail || 'Could not upload the file.') }
    finally { setLoading(false) }
  }
  const download = async (file) => {
    setError('')
    try {
      const { data } = await recordFileService.download(type, recordId, file.file_id)
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url; link.download = file.filename
      document.body.appendChild(link); link.click(); link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch { setError('Could not download the file. Please try again.') }
  }
  return <>
    <button type="button" onClick={show} title="Shared files" aria-label={`Shared files for ${recordId}`} className="inline-flex items-center gap-1 rounded px-2 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50"><Paperclip size={15}/> Files</button>
    <Modal isOpen={open} onClose={() => setOpen(false)} title={`Shared files · ${recordId}`}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">Files added here are available to both parties for this record.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {loading ? <p className="text-sm text-slate-500">Loading files…</p> : files.length ? <ul className="divide-y divide-slate-100">{files.map(file => <li key={file.file_id} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0"><p className="break-words text-sm font-medium text-slate-900">{file.filename}</p><p className="text-xs text-slate-500">{file.uploaded_by} · {new Date(file.created_at).toLocaleDateString()}</p></div>
          <button type="button" onClick={() => download(file)} aria-label={`Download ${file.filename}`} className="rounded p-2 text-emerald-800 hover:bg-emerald-50"><Download size={16}/></button>
        </li>)}</ul> : <p className="text-sm text-slate-500">No files shared yet.</p>}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <label className="block text-sm font-medium text-slate-700">Add a paper</label>
          <input ref={input} type="file" accept=".pdf,.docx,.txt" onChange={e => setSelected(e.target.files?.[0] || null)} className="block w-full text-sm"/>
          <button type="button" disabled={!selected || loading} onClick={upload} className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"><Upload size={15}/> Share file</button>
        </div>
      </div>
    </Modal>
  </>
}
