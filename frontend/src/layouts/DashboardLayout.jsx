import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const DashboardLayout = () => {
  const { user } = useAuth();
  const staff = ['ADMIN', 'MANAGER', 'AUDITOR'].includes(user?.role);
  const mobileLinks = [ ['/dashboard', 'Overview'], ['/applications', 'Applications'], ['/leases', 'Leases'], ['/payments', 'Payments'], ['/complaints', 'Complaints'], ...(user?.role === 'LANDLORD' || staff ? [['/compliance-ai', 'Compliance'], ['/merkle', 'Merkle proofs']] : []), ...(staff ? [['/blockchain', 'Blockchain']] : []) ];
  return (
    <div className="flex h-dvh overflow-hidden bg-[#f7f8f5] font-sans">
      <div className="hidden md:flex"><Sidebar /></div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar />
        <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden">
          {mobileLinks.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => `shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${isActive ? 'bg-emerald-50 text-emerald-900' : 'text-slate-500'}`}>{label}</NavLink>)}
        </nav>
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
