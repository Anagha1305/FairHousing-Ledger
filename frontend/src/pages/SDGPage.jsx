import { useState, useEffect } from 'react'
import { sdgService, analyticsService } from '../services/housingServices'
import { RefreshCw, Globe, Target, TrendingUp, Award, Info } from 'lucide-react'

const SDG_GOALS = [
  {
    number: 1,
    title: 'No Poverty',
    color: '#e5243b',
    bg: 'bg-red-50',
    border: 'border-red-200',
    icon: '🏚️',
    description: 'Ensuring affordable housing access prevents housing cost burden that pushes families into poverty.',
    metric_key: 'tenants_registered',
    metric_label: 'Low-income tenants with housing records',
  },
  {
    number: 10,
    title: 'Reduced Inequalities',
    color: '#dd1367',
    bg: 'bg-pink-50',
    border: 'border-pink-200',
    icon: '⚖️',
    description: 'Discrimination detection and transparent decision tracking helps identify and reduce housing inequalities.',
    metric_key: 'complaints_resolved',
    metric_label: 'Discrimination complaints tracked',
  },
  {
    number: 11,
    title: 'Sustainable Cities & Communities',
    color: '#fd9d24',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    icon: '🏙️',
    description: 'Verifiable rental histories enable sustainable housing ecosystems with trust between landlords and tenants.',
    metric_key: 'properties_registered',
    metric_label: 'Properties in verified registry',
  },
  {
    number: 16,
    title: 'Peace, Justice & Strong Institutions',
    color: '#02558b',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    icon: '🏛️',
    description: 'Blockchain-anchored tamper-proof records support accountable housing governance and legal transparency.',
    metric_key: 'blockchain_records',
    metric_label: 'Immutable records on ledger',
  },
  {
    number: 17,
    title: 'Partnerships for the Goals',
    color: '#19486a',
    bg: 'bg-navy-50',
    border: 'border-slate-200',
    icon: '🤝',
    description: 'Open data architecture and API-first design enable integration with government and NGO systems.',
    metric_key: 'compliance_checks',
    metric_label: 'Compliance analyses performed',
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
    const m = metrics
    const map = {
      tenants_registered: m.registeredTenants ?? m.total_tenants,
      complaints_resolved: m.openComplaints ?? m.open_complaints,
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
          <h1 className="text-2xl font-bold text-gray-900">SDG Impact Tracking</h1>
          <p className="text-sm text-gray-500 mt-1">Measuring contribution to United Nations Sustainable Development Goals</p>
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
              FairHousing Ledger contributes to multiple SDGs by creating transparent, verifiable, and equitable housing infrastructure. 
              The following metrics represent system activity as indirect indicators of potential impact.
            </p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold">5</p>
            <p className="text-blue-300 text-sm">SDGs Addressed</p>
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
                <span className="text-xs bg-white border border-gray-200 text-gray-600 px-3 py-1 rounded-full">Active</span>
              </div>
            </div>

            <div className="mt-4 border-t border-white/50 pt-4 grid grid-cols-3 gap-4">
              {goal.number === 1 && [
                ['Transparent Records', 'Rental histories are verifiable and tamper-proof'],
                ['Fair Documentation', 'All tenants get equal opportunity to establish housing history'],
                ['Eviction Protection', 'Illegal eviction attempts are logged and auditable'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
              {goal.number === 10 && [
                ['Discrimination Tracking', 'All discrimination complaints are logged with audit trails'],
                ['Decision Transparency', 'Application decisions include documented reasons'],
                ['AI Bias Detection', 'NLP flags potentially discriminatory language in leases'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
              {goal.number === 11 && [
                ['Property Registry', 'Verified property registry builds trust in housing market'],
                ['Lease Tracking', 'Complete lease lifecycle management for all parties'],
                ['Open Standards', 'API-first architecture enables city-wide integration'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
              {goal.number === 16 && [
                ['Immutable Records', 'Blockchain-anchored records cannot be altered retroactively'],
                ['Full Audit Trail', 'Every action is logged with timestamps and user identity'],
                ['Tamper Detection', 'Merkle tree proofs detect any unauthorized modifications'],
              ].map(([title, desc]) => (
                <div key={title} className="bg-white/60 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-700">{title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
              {goal.number === 17 && [
                ['Open APIs', 'REST APIs allow government and NGO system integration'],
                ['Data Portability', 'Standard data formats enable cross-system sharing'],
                ['Open Source Ready', 'Architecture designed for community contribution'],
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
            ['Properties', (metrics?.totalProperties ?? metrics?.total_properties) ?? '—', 'in verified registry'],
            ['Tenants', (metrics?.registeredTenants ?? metrics?.total_tenants) ?? '—', 'with housing records'],
            ['Blockchain Records', (metrics?.blockchainBlocks ?? metrics?.blockchain_blocks) ?? '—', 'immutable entries'],
            ['Compliance Checks', (metrics?.complianceViolations ?? metrics?.compliance_violations) ?? '—', 'violations flagged'],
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
