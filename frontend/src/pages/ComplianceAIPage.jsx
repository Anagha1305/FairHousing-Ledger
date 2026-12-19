import { useEffect, useMemo, useState } from 'react'
import { complianceService } from '../services/housingServices'
import { Brain, AlertCircle, CheckCircle, Loader, Upload, FileText, X, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const SAMPLE_CLAUSES = [
  'The tenant agrees to vacate the premises immediately upon 24-hour notice without any legal proceeding.',
  'Landlord reserves the right to enter the property at any time without prior notice.',
  'Rent will increase by 15% every 6 months at landlord’s sole discretion.',
  'No guests of any nationality or religion are permitted to stay overnight.',
  'The tenant waives all rights to security deposit refund regardless of property condition.',
]
const riskStyle = { HIGH: 'bg-red-100 text-red-700', CRITICAL: 'bg-red-100 text-red-700', MEDIUM: 'bg-amber-100 text-amber-800', LOW: 'bg-emerald-100 text-emerald-800', UNKNOWN: 'bg-slate-100 text-slate-700' }
const DISCLAIMER = 'AI-generated analysis is for preliminary screening and educational purposes. It is not a final legal determination. Consult a qualified legal professional.'

export default function ComplianceAIPage() {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])
  const [file, setFile] = useState(null)
  const [filter, setFilter] = useState('All clauses')
  const [allowExternal, setAllowExternal] = useState(false)
  const [reviewNote, setReviewNote] = useState('')
  const [reviewSaving, setReviewSaving] = useState(false)

  useEffect(() => {
    complianceService.getReports().then(({ data }) => {
      setHistory(data.map(report => ({ id: report.report_id, name: report.document_id || 'Text analysis', risk: report.risk_level || 'UNKNOWN', time: report.created_at ? new Date(report.created_at).toLocaleString() : '' })))
    }).catch(() => {})
  }, [])

  const saveResult = (data, name = '') => {
    const normalized = { ...data, clauses: data.clauses || data.violations || [], document_name: data.document_name || name }
    setResult(normalized)
    setHistory(h => [{ name: normalized.document_name || 'Text analysis', risk: normalized.risk_level || 'UNKNOWN', time: new Date().toLocaleTimeString(), id: normalized.report_id || Date.now() }, ...h].slice(0, 10))
  }
  const analyze = async () => {
    if (!text.trim()) { setError('Please enter text to analyze'); return }
    setError(''); setLoading(true)
    try { const { data } = await complianceService.analyze({ text, allow_external_llm: allowExternal }); saveResult(data) }
    catch (e) { setError(e?.response?.data?.detail || 'Analysis failed. Please try again.') }
    finally { setLoading(false) }
  }
  const analyzeFile = async () => {
    if (!file) { setError('Choose a file to analyze'); return }
    setError(''); setLoading(true); setUploadProgress('Uploading agreement…')
    try {
      const body = new FormData(); body.append('file', file); body.append('file_type', 'Compliance Check'); body.append('allow_external_llm', String(allowExternal))
      const { data } = await complianceService.uploadDocument(body)
      setUploadProgress('Agreement received. Starting analysis…')
      let completed = false
      for (let attempt = 0; attempt < 240; attempt += 1) {
        const { data: job } = await complianceService.getJob(data.job_id)
        if (job.status === 'completed' && job.result) {
          saveResult(job.result, file.name)
          completed = true
          break
        }
        if (job.status === 'failed') throw new Error(job.error || 'Agreement analysis failed.')
        setUploadProgress(job.status === 'processing' ? 'Analyzing clauses… this may take a little while.' : 'Waiting for analysis to start…')
        await new Promise(resolve => window.setTimeout(resolve, 1500))
      }
      if (!completed) throw new Error('Analysis is taking longer than expected. Your job may still be running; refresh the reports list shortly.')
    } catch (e) { setError(e?.response?.data?.detail || e?.message || (e?.code === 'ECONNABORTED' ? 'The file check took too long. Please try again.' : 'File analysis failed. Please try again.')) }
    finally { setLoading(false); setUploadProgress('') }
  }
  const updateReview = async (status) => {
    if (!result?.report_id) return
    setReviewSaving(true)
    try {
      const { data } = await complianceService.reviewReport(result.report_id, status, reviewNote)
      setResult(current => ({ ...current, ...data, review_status: data.review_status, review_note: reviewNote }))
      setHistory(rows => rows.map(row => row.id === result.report_id ? { ...row, review: status } : row))
      setError('')
    } catch (e) { setError(e?.response?.data?.detail || 'Could not save the review decision.') }
    finally { setReviewSaving(false) }
  }
  const clauses = useMemo(() => result?.clauses || [], [result])
  const visibleClauses = useMemo(() => clauses.filter(c => filter === 'All clauses' || (filter === 'Needs review' ? c.requires_human_review : c.risk_level === filter.toUpperCase())), [clauses, filter])
  const clearFile = () => { setFile(null); const input = document.getElementById('compliance-file'); if (input) input.value = '' }

  return <div className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-gray-900">Rental Agreement Analyzer</h1><p className="mt-1 text-sm text-gray-500">Explainable, clause-level preliminary screening with human review.</p></div>
      <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"><Brain size={15}/>{result?.provider || 'Gemini + RAG when configured'}</div>
    </header>

    <div className="grid gap-5 lg:grid-cols-3">
      <section className="space-y-4 lg:col-span-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-gray-800">Analyze text</h2>
          <textarea value={text} onChange={e => { setText(e.target.value); setResult(null) }} rows={5} placeholder="Paste a lease clause or agreement…" className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"/>
          <div className="mt-3 flex items-center justify-between"><span className="text-xs text-gray-400">{text.length} characters</span><div className="flex gap-3"><button onClick={() => { setText(''); setResult(null); setError('') }} className="text-sm text-gray-500">Clear</button><button onClick={analyze} disabled={loading || !text.trim()} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50">{loading ? <Loader size={15} className="animate-spin"/> : <Brain size={15}/>}Analyze text</button></div></div>
          <label className="mt-3 flex items-start gap-2 text-xs leading-5 text-gray-600"><input type="checkbox" checked={allowExternal} onChange={e => setAllowExternal(e.target.checked)} className="mt-1 accent-emerald-700"/>I authorize sending the clause text to Google Gemini for analysis and embeddings. If unchecked, the app uses local rules and keyword retrieval.</label>
          <div className="mt-5 border-t border-gray-100 pt-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-800">Upload an agreement</h2><p className="mb-3 text-xs text-gray-500">PDF, DOCX or TXT · maximum 10 MB</p>
            <input id="compliance-file" type="file" accept=".pdf,.docx,.txt" onChange={e => { const next = e.target.files?.[0]; if (next && next.size > 10 * 1024 * 1024) { setFile(null); setError('Choose a file smaller than 10 MB.'); e.target.value = ''; return } setFile(next || null); setError('') }} className="sr-only"/>
            <label htmlFor="compliance-file" className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-4 text-center hover:border-emerald-400">{file ? <><FileText size={20} className="mb-1 text-emerald-700"/><span className="max-w-full truncate text-sm font-semibold">{file.name}</span><span className="text-xs text-gray-500">{(file.size / 1024).toFixed(0)} KB</span></> : <><Upload size={19} className="mb-1 text-gray-400"/><span className="text-sm font-medium">Choose a file or browse</span></>}</label>
            {file && <div className="mt-2 flex items-center justify-between rounded-lg border px-3 py-2"><span className="truncate text-xs">{file.name}</span><button onClick={clearFile} aria-label="Remove selected file"><X size={15}/></button></div>}
            <div className="mt-3 flex items-center justify-between gap-3"><p role="status" aria-live="polite" className="text-xs text-gray-500">{uploadProgress}</p><button onClick={analyzeFile} disabled={loading || !file} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50">{loading ? <Loader size={14} className="animate-spin"/> : <Upload size={14}/>}Check agreement</button></div>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        </div>

        {result && <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-gray-900">Analysis overview</h2><p className="mt-1 text-sm text-gray-600">{result.document_name || 'Pasted text'}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${riskStyle[result.risk_level] || riskStyle.UNKNOWN}`}>{result.risk_level || 'UNKNOWN'} overall</span></div>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div><span className="text-gray-500">SHA-256</span><p className="break-all font-mono text-xs">{result.document_hash || 'Text analysis (no document hash)'}</p></div><div><span className="text-gray-500">Provider</span><p className="font-medium">{result.provider || result.model_used || 'Rule-based fallback'}</p></div><div><span className="text-gray-500">Jurisdiction</span><p className="font-medium">{result.jurisdiction || 'Not specified'}</p></div><div><span className="text-gray-500">Clauses analyzed</span><p className="font-medium">{result.total_clauses ?? clauses.length}</p></div><div><span className="text-gray-500">Require human review</span><p className="font-medium">{result.clauses_requiring_review ?? clauses.filter(c => c.requires_human_review).length}</p></div></div>
            <p className="mt-4 border-t border-emerald-200 pt-3 text-xs text-emerald-950">{result.disclaimer || DISCLAIMER}</p>
            {result.report_id && <div className="mt-4 border-t border-emerald-200 pt-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-gray-700">Review status: <strong>{result.review_status || 'Needs Review'}</strong>{result.reviewed_by && <span className="ml-2 text-xs text-gray-500">by {result.reviewed_by}</span>}</p><span className="font-mono text-xs text-gray-500">{result.report_id}</span></div>
              {['ADMIN', 'MANAGER', 'AUDITOR', 'LANDLORD'].includes(user?.role) && <><textarea value={reviewNote} onChange={e => setReviewNote(e.target.value)} maxLength={2000} rows={2} placeholder="Optional reviewer note" className="mt-3 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"/><div className="mt-2 flex flex-wrap gap-2"><button disabled={reviewSaving} onClick={() => updateReview('Confirmed')} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">Confirm finding</button><button disabled={reviewSaving} onClick={() => updateReview('Dismissed')} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 disabled:opacity-50">Dismiss finding</button><button disabled={reviewSaving} onClick={() => updateReview('Needs Review')} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 disabled:opacity-50">Needs more review</button></div></>}
            </div>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-gray-900">Clause findings ({clauses.length})</h2><select aria-label="Filter clauses" value={filter} onChange={e => setFilter(e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"><option>All clauses</option><option>High</option><option>Medium</option><option>Low</option><option>Needs review</option></select></div>
          {visibleClauses.length === 0 ? <p className="rounded-xl border bg-white p-5 text-sm text-gray-500">No clauses match this filter.</p> : visibleClauses.map((c, i) => <article key={`${c.clause_number}-${i}`} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-gray-900">Clause {c.clause_number} · {c.category}</h3><div className="flex gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${riskStyle[c.risk_level] || riskStyle.UNKNOWN}`}>{c.risk_level}</span><span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700">{String(c.status || '').replaceAll('_', ' ')}</span></div></div>
            <blockquote className="mt-3 border-l-2 border-emerald-300 pl-3 text-sm text-gray-700">{c.original_text}</blockquote><div className="mt-4 space-y-3 text-sm"><div><p className="font-medium text-gray-800">Identified issue</p><p className="text-gray-600">{c.identified_issue || 'No issue identified'}</p></div><div><p className="font-medium text-gray-800">Explanation</p><p className="text-gray-600">{c.explanation}</p></div>
              {c.supporting_sources?.length > 0 && <div><p className="mb-1 font-medium text-gray-800">Relevant legal provisions</p><ul className="space-y-1">{c.supporting_sources.map((s, j) => <li key={j} className="text-gray-600"><a className="text-emerald-700 underline" href={s.source_url || s.url} target="_blank" rel="noreferrer">{s.source_name} · {s.section}</a>{s.relevance && ` — ${s.relevance}`}</li>)}</ul></div>}
              <div><p className="font-medium text-gray-800">Suggested action</p><p className="text-gray-600">{c.recommendation}</p></div><div className="flex flex-wrap gap-x-5 text-xs text-gray-500"><span>Evidence sufficiency: {Math.round((c.confidence || 0) * 100)}%</span><span className="inline-flex items-center gap-1"><ShieldCheck size={13}/>{c.requires_human_review ? 'Human review required' : 'Human review not flagged'}</span></div></div></article>)}
          {clauses.length === 0 && <p className="rounded-xl border bg-white p-5 text-sm text-gray-600"><CheckCircle className="mr-2 inline text-emerald-600" size={16}/>No clause-level findings were returned.</p>}
        </div>}
      </section>
      <aside className="space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"><h3 className="mb-3 text-sm font-semibold text-gray-800">Example clauses</h3><div className="space-y-2">{SAMPLE_CLAUSES.map((c, i) => <button key={i} onClick={() => { setText(c); setResult(null); setError('') }} className="w-full rounded-lg border border-gray-200 bg-gray-50 p-2 text-left text-xs text-gray-600 hover:border-emerald-200 hover:bg-emerald-50">{c}</button>)}</div></div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"><h3 className="mb-3 text-sm font-semibold text-gray-800">Recent analyses</h3>{history.length ? <div className="space-y-3">{history.map(h => <div key={h.id} className="flex items-center justify-between gap-2 border-b border-gray-100 pb-2 text-xs last:border-0"><span className="truncate text-gray-700">{h.name}</span><span className={`shrink-0 rounded-full px-2 py-1 ${riskStyle[h.risk] || riskStyle.UNKNOWN}`}>{h.risk}</span></div>)}</div> : <p className="py-3 text-center text-xs text-gray-400">No analyses yet</p>}</div>
        <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900"><AlertCircle size={16} className="mt-0.5 shrink-0"/>{DISCLAIMER}</div>
      </aside>
    </div>
  </div>
}
