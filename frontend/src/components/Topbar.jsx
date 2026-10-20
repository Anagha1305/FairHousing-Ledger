import { LogOut } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'

const titles = { dashboard: 'Overview', properties: 'Properties', tenants: 'Tenants', landlords: 'Landlords', leases: 'Leases', applications: 'Applications', complaints: 'Complaints', payments: 'Payments', 'compliance-ai': 'Compliance review', blockchain: 'Ledger records', merkle: 'Merkle explorer', 'tamper-demo': 'Integrity check', documents: 'Documents', audit: 'Audit trail', analytics: 'Analytics', sdg: 'Impact' }
export default function Topbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const page = location.pathname.split('/').filter(Boolean).at(-1) || 'dashboard'
  return <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8"><div><h1 className="text-base font-semibold text-slate-900">{titles[page] || 'Workspace'}</h1><p className="mt-0.5 text-xs text-slate-500">Your housing operations, in one place</p></div><div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-xs font-semibold text-slate-800">{user?.full_name || user?.username}</p><p className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-500">{user?.role?.toLowerCase()}</p></div><div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-900">{(user?.full_name || user?.username || 'U').slice(0, 1).toUpperCase()}</div><ThemeToggle /><button onClick={() => { logout(); navigate('/login', { replace: true }) }} title="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"><LogOut size={17}/></button></div></header>
}
