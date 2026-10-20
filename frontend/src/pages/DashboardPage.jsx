import React, { useState, useEffect } from 'react';
import {
  Building2, Users, Briefcase, FileText, AlertOctagon,
  ShieldCheck, Layers, FileCheck2, Info, ArrowUpRight, Cpu, GitBranch
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import { analyticsService } from '../services/housingServices';
import { MetricCard, AIReviewDisclaimer } from '../components/MetricCard';
import { StatusBadge } from '../components/StatusBadge';
import { Link } from 'react-router-dom';

export const DashboardPage = () => {
  const [metrics, setMetrics] = useState(null);
  const [complaintData, setComplaintData] = useState([]);
  const [appData, setAppData] = useState(null);
  const [riskData, setRiskData] = useState([]);
  const [fairnessData, setFairnessData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [m, c, a, r, f] = await Promise.all([
          analyticsService.getDashboardMetrics(),
          analyticsService.getComplaints(),
          analyticsService.getApplications(),
          analyticsService.getRiskDistribution(),
          analyticsService.getLandlordFairness(),
        ]);
        setMetrics(m.data || m);
        setComplaintData((c.data || c)?.trends || []);
        setAppData(a.data || a);
        setRiskData(r.data || r || []);
        setFairnessData(f.data || f || []);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Title & Subtitle */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Governance & Ledger Overview</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time decentralized ledger synchronization, legal compliance screening, and fair housing indicators.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/tamper-demo"
            className="inline-flex items-center space-x-2 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs transition-colors"
          >
            <span>Simulate Tampering</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/compliance-ai"
            className="inline-flex items-center space-x-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
          >
            <span>AI Compliance Screening</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <AIReviewDisclaimer />

      <section className="rounded-2xl border border-emerald-900/10 bg-white p-5">
        <div className="mb-4"><p className="text-[10px] font-semibold uppercase tracking-[.15em] text-emerald-800">Fairness & trust</p><h2 className="mt-1 text-base font-semibold text-slate-900">The tools behind transparent housing records</h2><p className="mt-1 text-xs text-slate-500">Review language for discrimination risks, then verify that housing records remain intact.</p></div>
        <div className="grid gap-3 md:grid-cols-3">
          {[[ '/compliance-ai', Cpu, 'NLP compliance check', 'Screen lease language for potential legal and discrimination concerns.' ], [ '/blockchain', Layers, 'Blockchain ledger', 'Trace housing events and verify their recorded hashes.' ], [ '/merkle', GitBranch, 'Merkle proof explorer', 'Check record inclusion against the current cryptographic root.' ]].map(([to, Icon, title, description]) => <Link key={to} to={to} className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/40"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-900"><Icon size={17}/></span><span><span className="block text-sm font-semibold text-slate-800">{title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span></span></Link>)}
        </div>
      </section>

      {/* 8 Live Metric Cards from Database */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          title="Total Properties"
          value={metrics?.totalProperties}
          icon={Building2}
          color="blue"
          subtitle="Municipal registered units"
        />
        <MetricCard
          title="Active Leases"
          value={metrics?.activeLeases}
          icon={FileText}
          color="emerald"
          subtitle="Protected with on-chain hash"
        />
        <MetricCard
          title="Registered Tenants"
          value={metrics?.registeredTenants}
          icon={Users}
          color="teal"
          subtitle="Verified rental profiles"
        />
        <MetricCard
          title="Registered Landlords"
          value={metrics?.registeredLandlords}
          icon={Briefcase}
          color="purple"
          subtitle="Audited management entities"
        />
        <MetricCard
          title="Open Inquiries"
          value={metrics?.openComplaints}
          icon={AlertOctagon}
          color="rose"
          subtitle="Fair housing allegations"
        />
        <MetricCard
          title="Compliance Flags"
          value={metrics?.complianceViolations}
          icon={ShieldCheck}
          color="amber"
          subtitle="Clauses requiring legal review"
        />
        <MetricCard
          title="Blockchain Height"
          value={`#${metrics?.blockchainBlocks || 1540}`}
          icon={Layers}
          color="blue"
          subtitle="Tamper-proof ledger blocks"
        />
        <MetricCard
          title="Verified Documents"
          value={metrics?.verifiedDocuments}
          icon={FileCheck2}
          color="emerald"
          subtitle="SHA-256 + IPFS indexed"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Complaint Trends */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Fair Housing Inquiry Trends</h3>
              <p className="text-[11px] text-slate-500">Allegations filed across recent reporting periods</p>
            </div>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-1 rounded font-medium">Monthly</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={complaintData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Bar dataKey="complaints" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Regional Application Rates */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Application Approval Rates by Region</h3>
              <p className="text-[11px] text-slate-500">Regional consistency in housing access</p>
            </div>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-1 rounded font-medium border border-emerald-100">
              Avg: {appData?.approvalRate || 85}%
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appData?.regionalRates || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="region" tick={{ fontSize: 11 }} />
                <YAxis unit="%" tick={{ fontSize: 11 }} domain={[60, 100]} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Bar dataKey="rate" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Compliance Risk Distribution */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">NLP Legal Compliance Risk Distribution</h3>
              <p className="text-[11px] text-slate-500">Classification of screened lease agreement clauses</p>
            </div>
          </div>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="count"
                  nameKey="risk"
                >
                  {riskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Landlord Fairness Indicator (Experimental) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-1.5">
                <h3 className="text-sm font-semibold text-slate-900">Landlord Fairness Analytical Indicator</h3>
                <div className="group relative cursor-pointer">
                  <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-64 p-2 bg-slate-900 text-white text-[10px] rounded-lg shadow-lg z-50 leading-relaxed">
                    This indicator is an experimental analytical measure derived from available application and complaint data. It is not a legal determination and may be affected by incomplete or biased data.
                  </div>
                </div>
              </div>
              <span className="text-[9px] uppercase tracking-wider font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Experimental
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-4">
              Transparent multi-factor weighting: approval variance, inquiry rate, sample volume.
            </p>
          </div>

          <div className="space-y-3">
            {fairnessData.slice(0, 3).map((item) => (
              <div key={item.landlordId} className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-slate-800">{item.name}</h4>
                  <p className="text-[10px] text-slate-500">
                    Apps: {item.totalApplications} | Inquiries: {item.complaintsCount} | Consistency: {item.decisionConsistency}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`text-base font-bold ${item.experimentalScore >= 80 ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {item.experimentalScore}%
                  </span>
                  <p className="text-[9px] text-slate-400">Index Score</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-right">
            <Link to="/landlords" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center space-x-1">
              <span>View detailed breakdown</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
