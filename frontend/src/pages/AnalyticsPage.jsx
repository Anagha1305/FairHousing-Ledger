import { useState, useEffect } from 'react'
import { analyticsService } from '../services/housingServices'
import { RefreshCw, Info } from 'lucide-react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'

const disclaimer = (
  <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
    <Info size={14} className="flex-shrink-0 mt-0.5"/>
    <span>These charts show recorded system activity. They are not validated legal or real-world impact measurements. No composite fairness score is calculated.</span>
  </div>
)

export default function AnalyticsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await analyticsService.getDashboard()
      setData(res.data)
    } catch { setData(null) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Loading analytics…</div>

  const complaintTrends = data?.complaint_trends || []
  const riskDist = data?.risk_distribution || []
  const riskColors = ['#059669','#d97706','#dc2626','#7f1d1d']
  const approvalRates = data?.application_rates || []
  const blockchainActivity = data?.blockchain_activity || []
  const leaseActivity = data?.lease_activity || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Data-driven insights into housing patterns and compliance</p>
        </div>
        <button onClick={load} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><RefreshCw size={18}/></button>
      </div>

      {disclaimer}

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Complaint Trends</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={complaintTrends}>
              <defs>
                <linearGradient id="cGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1e40af" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#1e40af" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="month" tick={{fontSize:12}}/>
              <YAxis tick={{fontSize:12}}/>
              <Tooltip/>
              <Area type="monotone" dataKey="count" stroke="#1e40af" fill="url(#cGrad)" strokeWidth={2}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Application Outcomes</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={approvalRates}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="status" tick={{fontSize:12}}/>
              <YAxis tick={{fontSize:12}}/>
              <Tooltip/>
              <Bar dataKey="count" fill="#0891b2" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Compliance Risk Distribution</h2>
          <div className="flex items-center justify-center gap-6">
            <ResponsiveContainer width="60%" height={200}>
              <PieChart>
                <Pie data={riskDist} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" paddingAngle={3}>
                  {riskDist.map((_,i)=><Cell key={i} fill={riskColors[i]}/>)}
                </Pie>
                <Tooltip/>
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {riskDist.map((d,i)=>(
                <div key={d.name} className="flex items-center gap-2 text-sm">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor:riskColors[i]}}/>
                  <span className="text-gray-600">{d.name}</span>
                  <span className="font-semibold text-gray-800">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Fairness Indicators</h2>
          <p className="text-xs text-gray-500 mb-4">{data?.fairness_note || 'A score needs representative samples and a validated comparison method.'}</p>
          <div className="grid h-[200px] place-items-center rounded-lg bg-gray-50 px-5 text-center text-sm text-gray-500">No composite fairness score is shown. Review application decisions with context and qualified oversight.</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Blockchain Transaction Activity</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={blockchainActivity}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="month" tick={{fontSize:12}}/>
              <YAxis tick={{fontSize:12}}/>
              <Tooltip/>
              <Line type="monotone" dataKey="tx" stroke="#0891b2" strokeWidth={2} dot={{r:4}}/>
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Lease Activity</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={leaseActivity}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="month" tick={{fontSize:12}}/>
              <YAxis tick={{fontSize:12}}/>
              <Tooltip/>
              <Legend/>
              <Bar dataKey="created" fill="#059669" radius={[4,4,0,0]} name="Created"/>
              <Bar dataKey="terminated" fill="#dc2626" radius={[4,4,0,0]} name="Terminated"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
