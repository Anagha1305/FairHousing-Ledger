import { NavLink } from 'react-router-dom'
import { Activity, AlertOctagon, BarChart3, Building2, Cpu, FileCheck, FileText, FolderOpen, GitBranch, Globe2, History, Layers, LayoutDashboard, CreditCard, ShieldAlert, Users, Briefcase, Store } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const staff = ['ADMIN', 'MANAGER', 'AUDITOR']
const sections = [
  { label: 'HOME', links: [{ to: '/dashboard', label: 'Overview', icon: LayoutDashboard }] },
  { label: 'HOUSING', links: [{ to: '/marketplace', label: 'Find a home', icon: Store, tenantOnly: true }, { to: '/applications', label: 'Applications', icon: FileCheck }, { to: '/leases', label: 'Leases', icon: FileText }, { to: '/payments', label: 'Payments', icon: CreditCard }, { to: '/complaints', label: 'Complaints', icon: AlertOctagon }, { to: '/documents', label: 'Documents', icon: FolderOpen }] },
  { label: 'LANDLORD TOOLS', landlordOrStaff: true, links: [{ to: '/compliance-ai', label: 'NLP compliance check', icon: Cpu }, { to: '/merkle', label: 'Merkle proof explorer', icon: GitBranch }] },
  { label: 'VERIFICATION', staffOnly: true, links: [{ to: '/blockchain', label: 'Blockchain records', icon: Layers }] },
  { label: 'ORGANIZATION', landlordOrStaff: true, links: [{ to: '/properties', label: 'Properties', icon: Building2 }, { to: '/brokers', label: 'Brokers', icon: Briefcase }] },
  { label: 'PEOPLE', staffOnly: true, links: [{ to: '/tenants', label: 'Tenants', icon: Users }, { to: '/landlords', label: 'Landlords', icon: Briefcase }] },
  { label: 'OVERSIGHT', staffOnly: true, links: [{ to: '/analytics', label: 'Analytics', icon: BarChart3 }, { to: '/tamper-demo', label: 'Integrity check', icon: ShieldAlert }, { to: '/audit', label: 'Audit trail', icon: History }, { to: '/sdg', label: 'Impact', icon: Globe2 }] },
]

export default function Sidebar() {
  const { user } = useAuth()
  const visibleSections = sections.filter((section) => {
    if (section.staffOnly) return staff.includes(user?.role)
    if (section.landlordOrStaff) return user?.role === 'LANDLORD' || staff.includes(user?.role)
    return true
  })
  return <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
    <div className="flex h-[72px] items-center gap-3 border-b border-slate-100 px-5"><img src="/fairhousing-ledger-mark.png" alt="" className="h-9 w-9 rounded-xl object-cover"/><div><p className="text-sm font-semibold tracking-tight text-slate-900">FairHousing</p><p className="text-[10px] font-medium uppercase tracking-[.14em] text-slate-400">Ledger platform</p></div></div>
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">{visibleSections.map((section) => <div key={section.label}><p className="mb-2 px-3 text-[10px] font-semibold tracking-[.16em] text-slate-400">{section.label}</p><div className="space-y-1">{section.links.filter(link => !link.tenantOnly || user?.role === 'TENANT').map(({ to, label, icon: Icon }) => <NavLink end key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${isActive ? 'bg-emerald-50 text-emerald-900' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}><Icon size={17}/>{label}</NavLink>)}</div></div>)}</nav>
    <div className="border-t border-slate-100 px-5 py-4"><div className="flex items-center gap-2 text-xs text-slate-500"><Activity size={14} className="text-emerald-700"/> Secure workspace</div></div>
  </aside>
}
