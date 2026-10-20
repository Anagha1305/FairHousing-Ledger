import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import DashboardLayout from './layouts/DashboardLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import PropertiesPage from './pages/PropertiesPage.jsx'
import TenantsPage from './pages/TenantsPage.jsx'
import LandlordsPage from './pages/LandlordsPage.jsx'
import LeasesPage from './pages/LeasesPage.jsx'
import ApplicationsPage from './pages/ApplicationsPage.jsx'
import ComplaintsPage from './pages/ComplaintsPage.jsx'
import ComplianceAIPage from './pages/ComplianceAIPage.jsx'
import BlockchainPage from './pages/BlockchainPage.jsx'
import MerklePage from './pages/MerklePage.jsx'
import DocumentsPage from './pages/DocumentsPage.jsx'
import AuditPage from './pages/AuditPage.jsx'
import AnalyticsPage from './pages/AnalyticsPage.jsx'
import SDGPage from './pages/SDGPage.jsx'
import PaymentsPage from './pages/PaymentsPage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import TenantHomePage from './pages/TenantHomePage.jsx'
import LandlordHomePage from './pages/LandlordHomePage.jsx'
import { useAuth as getAuth } from './context/AuthContext.jsx'

const staff = ['ADMIN', 'MANAGER', 'AUDITOR']
const landlordTools = ['ADMIN', 'MANAGER', 'AUDITOR', 'LANDLORD']
function RequireAuth({ children, roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="min-h-screen grid place-items-center text-slate-500">Loading your workspace…</div>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

function RoleHomePage() {
  const { user } = getAuth()
  if (user?.role === 'TENANT') return <TenantHomePage />
  if (user?.role === 'LANDLORD') return <LandlordHomePage />
  return <DashboardPage />
}

export default function App() {
  return <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage register />} />
    <Route element={<RequireAuth><DashboardLayout /></RequireAuth>}>
      <Route path="/dashboard" element={<RoleHomePage />} />
      <Route path="/properties" element={<RequireAuth roles={staff}><PropertiesPage /></RequireAuth>} />
      <Route path="/tenants" element={<RequireAuth roles={staff}><TenantsPage /></RequireAuth>} />
      <Route path="/landlords" element={<RequireAuth roles={staff}><LandlordsPage /></RequireAuth>} />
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
  </Routes>
}
