import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import DashboardLayout from './layouts/DashboardLayout.jsx'

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const PropertiesPage = lazy(() => import('./pages/PropertiesPage.jsx'))
const TenantsPage = lazy(() => import('./pages/TenantsPage.jsx'))
const LandlordsPage = lazy(() => import('./pages/LandlordsPage.jsx'))
const LeasesPage = lazy(() => import('./pages/LeasesPage.jsx'))
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage.jsx'))
const ComplaintsPage = lazy(() => import('./pages/ComplaintsPage.jsx'))
const ComplianceAIPage = lazy(() => import('./pages/ComplianceAIPage.jsx'))
const BlockchainPage = lazy(() => import('./pages/BlockchainPage.jsx'))
const MerklePage = lazy(() => import('./pages/MerklePage.jsx'))
const DocumentsPage = lazy(() => import('./pages/DocumentsPage.jsx'))
const AuditPage = lazy(() => import('./pages/AuditPage.jsx'))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.jsx'))
const SDGPage = lazy(() => import('./pages/SDGPage.jsx'))
const PaymentsPage = lazy(() => import('./pages/PaymentsPage.jsx'))
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'))
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'))
const TenantHomePage = lazy(() => import('./pages/TenantHomePage.jsx'))
const LandlordHomePage = lazy(() => import('./pages/LandlordHomePage.jsx'))
const BrokersPage = lazy(() => import('./pages/BrokersPage.jsx'))
const MarketplacePage = lazy(() => import('./pages/MarketplacePage.jsx'))

const staff = ['ADMIN', 'MANAGER', 'AUDITOR']
const landlordTools = ['ADMIN', 'MANAGER', 'AUDITOR', 'LANDLORD']
const propertyManagers = [...staff, 'LANDLORD']
function RequireAuth({ children, roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="min-h-screen grid place-items-center text-slate-500">Loading your workspace…</div>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

function RoleHomePage() {
  const { user } = useAuth()
  if (user?.role === 'TENANT') return <TenantHomePage />
  if (user?.role === 'LANDLORD') return <LandlordHomePage />
  return <DashboardPage />
}

export default function App() {
  return <Suspense fallback={<div className="grid min-h-screen place-items-center text-slate-500">Loading page…</div>}><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage register />} />
    <Route element={<RequireAuth><DashboardLayout /></RequireAuth>}>
      <Route path="/dashboard" element={<RoleHomePage />} />
      <Route path="/marketplace" element={<RequireAuth roles={['TENANT']}><MarketplacePage /></RequireAuth>} />
      <Route path="/properties" element={<RequireAuth roles={propertyManagers}><PropertiesPage /></RequireAuth>} />
      <Route path="/tenants" element={<RequireAuth roles={staff}><TenantsPage /></RequireAuth>} />
      <Route path="/landlords" element={<RequireAuth roles={staff}><LandlordsPage /></RequireAuth>} />
      <Route path="/brokers" element={<RequireAuth roles={propertyManagers}><BrokersPage /></RequireAuth>} />
      <Route path="/leases" element={<LeasesPage />} />
      <Route path="/applications" element={<ApplicationsPage />} />
      <Route path="/complaints" element={<ComplaintsPage />} />
      <Route path="/payments" element={<PaymentsPage />} />
      <Route path="/compliance-ai" element={<RequireAuth roles={landlordTools}><ComplianceAIPage /></RequireAuth>} />
      <Route path="/blockchain" element={<RequireAuth roles={staff}><BlockchainPage /></RequireAuth>} />
      <Route path="/merkle" element={<RequireAuth roles={landlordTools}><MerklePage /></RequireAuth>} />
      <Route path="/tamper-demo" element={<RequireAuth roles={staff}><MerklePage /></RequireAuth>} />
      <Route path="/documents" element={<DocumentsPage />} />
      <Route path="/audit" element={<RequireAuth roles={staff}><AuditPage /></RequireAuth>} />
      <Route path="/analytics" element={<RequireAuth roles={staff}><AnalyticsPage /></RequireAuth>} />
      <Route path="/sdg" element={<RequireAuth roles={staff}><SDGPage /></RequireAuth>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense>
}
