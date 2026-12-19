import { useState, useEffect } from 'react'
import { sdgService, analyticsService } from '../services/housingServices'
import { RefreshCw, Globe, Award, Info } from 'lucide-react'

const SDG_GOALS = [
  {
    number: 1,
    title: 'No Poverty',
    color: '#e5243b',
    bg: 'bg-red-50',
    border: 'border-red-200',
    icon: '🏚️',
    description: 'Lease and payment records can help people organize housing information; this prototype does not measure affordability outcomes.',
    metric_key: 'tenants_registered',
    metric_label: 'Tenant records',
  },
  {
    number: 10,
    title: 'Reduced Inequalities',
    color: '#dd1367',
    bg: 'bg-pink-50',
    border: 'border-pink-200',
    icon: '⚖️',
    description: 'Complaint and application records support review; this prototype does not measure changes in discrimination.',
    metric_key: 'complaints_open',
    metric_label: 'Open complaint records',
  },
  {
    number: 11,
    title: 'Sustainable Cities & Communities',
    color: '#fd9d24',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    icon: '🏙️',
    description: 'The app organizes property records; it does not assess city-wide housing access or sustainability.',
    metric_key: 'properties_registered',
    metric_label: 'Active property records',
  },
  {
    number: 16,
    title: 'Peace, Justice & Strong Institutions',
    color: '#02558b',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    icon: '🏛️',
    description: 'Hash and ledger tools support integrity checks; no record system can establish the truth of its source data by itself.',
    metric_key: 'blockchain_records',
    metric_label: 'Ledger records',
  },
  {
    number: 17,
    title: 'Partnerships for the Goals',
    color: '#19486a',
    bg: 'bg-navy-50',
    border: 'border-slate-200',
    icon: '🤝',
    description: 'The API provides integration points; no government or NGO integrations are configured in this prototype.',
    metric_key: 'compliance_checks',
    metric_label: 'High-risk screening reports',
  },
]

export default function SDGPage() {
  const [sdgData, setSdgData] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const [sr, mr] = await Promise.all([
        sdgService.getImpact().catch(()=>({data:null})),
        analyticsService.getDashboard().catch(()=>({data:null}))
      ])
      setSdgData(sr.data)
      setMetrics(mr.data || {})
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const getMetricValue = (key) => {
    if (!metrics) return '—'
    const m = metrics.metrics || metrics
    const map = {
      tenants_registered: m.registeredTenants ?? m.total_tenants,
      complaints_open: m.openComplaints ?? m.open_complaints,
      properties_registered: m.totalProperties ?? m.total_properties,
      blockchain_records: m.blockchainBlocks ?? m.blockchain_blocks,
      compliance_checks: m.complianceViolations ?? m.compliance_violations,
    }
    return map[key] ?? '—'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">SDG Activity Context</h1>
            <p className="text-sm text-gray-500 mt-1">{sdgData?.summary || 'Prototype capabilities and system counts related to selected goals'}</p>
        </div>
        <button onClick={load} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
      </div>

      <div className="bg-gradient-to-r from-blue-900 to-teal-800 rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Globe size={24}/>
              <span className="text-lg font-bold">UN Sustainable Development Goals</span>
            </div>
            <p className="text-blue-200 text-sm max-w-xl">
              The project has features related to several SDGs. The counts below describe app activity and do not show social outcomes.
            </p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold">5</p>
            <p className="text-blue-300 text-sm">Goals referenced</p>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 bg-white/10 rounded-lg p-3">
          <Info size={14} className="flex-shrink-0 mt-0.5"/>
          <p className="text-xs text-blue-200">
            <strong>Disclaimer:</strong> This is an academic prototype. Metrics shown are system activity indicators, 
            not certified SDG progress measurements. Real-world SDG impact requires rigorous evaluation by qualified organizations.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {SDG_GOALS.map(goal => (
          <div key={goal.number} className={`${goal.bg} ${goal.border} border rounded-2xl p-6`}>
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center justify-center w-16 h-16 rounded-xl text-white font-bold text-sm flex-shrink-0"
                  style={{backgroundColor: goal.color}}>
                  <span className="text-lg">{goal.icon}</span>
                  <span className="text-xs">SDG {goal.number}</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-gray-900">Goal {goal.number}: {goal.title}</h3>
                  <p className="text-sm text-gray-600 mt-1">{goal.description}</p>
                  <div className="mt-3 flex items-center gap-4">
                    <div className="bg-white rounded-lg px-4 py-2 border border-gray-200">
                      <p className="text-xs text-gray-500">{goal.metric_label}</p>
                      <p className="text-xl font-bold text-gray-800">{loading ? '…' : getMetricValue(goal.metric_key)}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
            <span className="text-xs bg-white border border-gray-200 text-gray-600 px-3 py-1 rounded-full">Prototype module</span>
              </div>
            </div>

            <div className="mt-4 border-t border-white/50 pt-4 grid grid-cols-3 gap-4">
              {goal.number === 1 && [
                ['Document integrity', 'File hashes can be compared to check whether a document changed'],
                ['Housing records', 'Tenant and lease information can be organized in one workspace'],
                ['Lease events', 'Move-out and termination requests can be recorded'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
              {goal.number === 10 && [
                ['Complaint records', 'Housing concerns can be recorded for follow-up'],
                ['Decision notes', 'Application records can include a review reason'],
                ['Language screening', 'Rules and optional AI can flag lease wording for human review'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
              {goal.number === 11 && [
                ['Property records', 'Listings and property details can be maintained in the app'],
                ['Lease tracking', 'Lease dates and status can be recorded'],
                ['API', 'The backend provides endpoints for future integrations'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
              {goal.number === 16 && [
                ['Hash ledger', 'Recorded hashes support integrity comparisons'],
                ['Audit events', 'Selected app actions are logged with timestamps and user identity'],
                ['Merkle proofs', 'Proofs can be checked against the root produced by the current records'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
              {goal.number === 17 && [
                ['REST API', 'JSON endpoints are available for future connected services'],
                ['Structured data', 'Records use common JSON and SQL data structures'],
                ['Integration work', 'External agency connections still need to be built and assessed'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Award size={16} className="text-yellow-500"/>
          System Impact Summary
        </h2>
        <div className="grid grid-cols-4 gap-4">
          {[
            ['Properties', (metrics?.metrics?.totalProperties ?? metrics?.totalProperties ?? metrics?.total_properties) ?? '—', 'registered records'],
            ['Tenants', (metrics?.metrics?.registeredTenants ?? metrics?.registeredTenants ?? metrics?.total_tenants) ?? '—', 'registered records'],
            ['Ledger Records', (metrics?.metrics?.blockchainBlocks ?? metrics?.blockchainBlocks ?? metrics?.blockchain_blocks) ?? '—', 'record count'],
            ['High Risk Reports', (metrics?.metrics?.complianceViolations ?? metrics?.complianceViolations ?? metrics?.compliance_violations) ?? '—', 'screening reports flagged'],
          ].map(([label, val, sub]) => (
            <div key={label} className="text-center p-4 bg-gray-50 rounded-xl">
              <p className="text-3xl font-bold text-blue-800">{loading ? '…' : val}</p>
              <p className="text-sm font-medium text-gray-700 mt-1">{label}</p>
              <p className="text-xs text-gray-400">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
