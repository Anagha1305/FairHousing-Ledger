import { useState } from 'react'
import { complianceService } from '../services/housingServices'
import { Brain, AlertCircle, CheckCircle, Loader } from 'lucide-react'

const SAMPLE_CLAUSES = [
  "The tenant agrees to vacate the premises immediately upon 24-hour notice without any legal proceeding.",
  "Landlord reserves the right to enter the property at any time without prior notice.",
  "Rent will increase by 15% every 6 months at landlord's sole discretion.",
  "No guests of any nationality or religion are permitted to stay overnight.",
  "The tenant waives all rights to security deposit refund regardless of property condition.",
]

const RISK_CONFIG = {
  HIGH: { bg: 'bg-red-50', border: 'border-red-200', icon: <AlertCircle size={18} className="text-red-500 flex-shrink-0"/>, badge: 'bg-red-100 text-red-700' },
  MEDIUM: { bg: 'bg-yellow-50', border: 'border-yellow-200', icon: <AlertCircle size={18} className="text-yellow-500 flex-shrink-0"/>, badge: 'bg-yellow-100 text-yellow-700' },
  LOW: { bg: 'bg-green-50', border: 'border-green-200', icon: <CheckCircle size={18} className="text-green-500 flex-shrink-0"/>, badge: 'bg-green-100 text-green-700' },
}

export default function ComplianceAIPage() {
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])

  const analyze = async () => {
    if (!text.trim()) { setError('Please enter text to analyze'); return }
    setError(''); setLoading(true)
    try {
      const res = await complianceService.analyze({ text })
      const data = res.data
      setResult(data)
      setHistory(h => [{ text: text.slice(0,80) + (text.length > 80 ? '…' : ''), risk: data.risk_level, violations: data.violations?.length || 0, time: new Date().toLocaleTimeString() }, ...h.slice(0,9)])
    } catch (e) {
      setError(e?.response?.data?.detail || 'Analysis failed. Please try again.')
    }
    setLoading(false)
  }

  const useExample = (clause) => { setText(clause); setResult(null); setError('') }

  const cfg = result ? (RISK_CONFIG[result.risk_level] || RISK_CONFIG.MEDIUM) : null

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">NLP Legal Compliance Analyzer</h1>
          <p className="text-sm text-gray-500 mt-1">AI-assisted analysis of lease clauses for legal compliance and discriminatory language</p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-700 px-3 py-2 rounded-lg text-xs">
          <Brain size={14}/>
          <span>Rule-Based NLP Engine</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Lease Text / Clause to Analyze</h2>
            <textarea value={text} onChange={e=>{setText(e.target.value);setResult(null)}} rows={8}
              placeholder="Paste a lease clause, rental agreement section, or any housing-related text here for compliance analysis…"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-mono"/>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-gray-400">{text.length} characters</span>
              <div className="flex gap-3">
                <button onClick={()=>{setText('');setResult(null);setError('')}} className="text-sm text-gray-500 hover:text-gray-700">Clear</button>
                <button onClick={analyze} disabled={loading || !text.trim()}
                  className="flex items-center gap-2 bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 disabled:opacity-60">
                  {loading ? <><Loader size={14} className="animate-spin"/> Analyzing…</> : <><Brain size={14}/> Analyze</>}
                </button>
              </div>
            </div>
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          </div>

          {result && cfg && (
            <div className={`${cfg.bg} ${cfg.border} border rounded-xl p-5 space-y-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {cfg.icon}
                  <h3 className="font-semibold text-gray-800">Analysis Result</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-3 py-1 rounded-full font-semibold ${cfg.badge}`}>{result.risk_level} RISK</span>
                  <span className="text-xs text-gray-500">Score: {result.risk_score ?? '—'}/100</span>
                </div>
              </div>

              {result.violations && result.violations.length > 0 ? (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">⚠ Violations Detected ({result.violations.length})</h4>
                  <div className="space-y-2">
                    {result.violations.map((v, i) => (
                      <div key={i} className="bg-white rounded-lg p-3 border border-red-100">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-red-700">{v.rule || v.category || 'Violation'}</span>
                          <span className="text-xs text-gray-400">Confidence: {v.confidence ? `${Math.round(v.confidence*100)}%` : 'High'}</span>
                        </div>
                        <p className="text-xs text-gray-700">{v.description || v.message || v.text}</p>
                        {v.matched_pattern && <p className="text-xs text-red-500 font-mono mt-1">Pattern: "{v.matched_pattern}"</p>}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-white rounded-lg p-3">
                  <CheckCircle size={16} className="text-green-500"/>
                  <p className="text-sm text-green-700">No major violations detected. Clause appears compliant.</p>
                </div>
              )}

              {result.recommendations && result.recommendations.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">💡 Recommendations</h4>
                  <ul className="space-y-1">
                    {result.recommendations.map((r, i) => (
                      <li key={i} className="text-xs text-gray-700 flex items-start gap-2"><span className="text-blue-500 mt-0.5">•</span><span>{r}</span></li>
                    ))}
                  </ul>
                </div>
              )}

              {result.summary && <p className="text-xs text-gray-600 border-t pt-3">{result.summary}</p>}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">📋 Example Clauses</h3>
            <div className="space-y-2">
              {SAMPLE_CLAUSES.map((c, i) => (
                <button key={i} onClick={()=>useExample(c)}
                  className="w-full text-left text-xs text-gray-600 bg-gray-50 hover:bg-blue-50 hover:text-blue-700 border border-gray-200 hover:border-blue-200 rounded-lg p-2 transition-colors line-clamp-2">
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">🕒 Recent Analyses</h3>
            {history.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-4">No analyses yet</p>
            ) : (
              <div className="space-y-2">
                {history.map((h, i) => (
                  <div key={i} className="text-xs border-b border-gray-100 pb-2 last:border-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${RISK_CONFIG[h.risk]?.badge || 'bg-gray-100 text-gray-600'}`}>{h.risk}</span>
                      <span className="text-gray-400">{h.time}</span>
                    </div>
                    <p className="text-gray-600 truncate">{h.text}</p>
                    <p className="text-gray-400">{h.violations} violation{h.violations !== 1 ? 's' : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
