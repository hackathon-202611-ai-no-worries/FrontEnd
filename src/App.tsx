import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { useStudentStore } from '@/stores/studentStore'
import { lazy, Suspense } from 'react'

const LoginPage = lazy(() => import('@/pages/professor/LoginPage'))
const ProfessorLayout = lazy(() => import('@/pages/professor/ProfessorLayout'))
const DashboardPage = lazy(() => import('@/pages/professor/DashboardPage'))
const UnitsPage = lazy(() => import('@/pages/professor/UnitsPage'))
const AnalyticsDashboardPage = lazy(() => import('@/pages/professor/AnalyticsDashboardPage'))
const LiveSessionPage = lazy(() => import('@/pages/professor/LiveSessionPage'))
const ClusterDetailPage = lazy(() => import('@/pages/professor/ClusterDetailPage'))
const SessionReportPage = lazy(() => import('@/pages/professor/SessionReportPage'))

const JoinPage = lazy(() => import('@/pages/student/JoinPage'))
const StudentLayout = lazy(() => import('@/pages/student/StudentLayout'))
const StudentSessionPage = lazy(() => import('@/pages/student/StudentSessionPage'))
const SessionEndedPage = lazy(() => import('@/pages/student/SessionEndedPage'))

const HomePage = lazy(() => import('@/pages/HomePage'))

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function StudentRoute({ children }: { children: React.ReactNode }) {
  const isJoined = useStudentStore((s) => s.isJoined)
  if (!isJoined) return <Navigate to="/join" replace />
  return <>{children}</>
}

function LoadingFallback() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh' }}>
      <div style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
        <div style={{
          width: 32, height: 32, border: '3px solid var(--color-border)',
          borderTopColor: 'var(--color-primary)', borderRadius: '50%',
          animation: 'spin 0.6s linear infinite', margin: '0 auto 12px',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/j/:joinCode" element={<JoinPage />} />
          <Route path="/join" element={<JoinPage />} />

          <Route path="/professor" element={
            <ProtectedRoute><ProfessorLayout /></ProtectedRoute>
          }>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="units" element={<UnitsPage />} />
            <Route path="analytics" element={<AnalyticsDashboardPage />} />
            <Route path="session/:sessionId" element={<LiveSessionPage />} />
            <Route path="session/:sessionId/cluster/:clusterId" element={<ClusterDetailPage />} />
            <Route path="session/:sessionId/report" element={<SessionReportPage />} />
            <Route index element={<Navigate to="dashboard" replace />} />
          </Route>

          <Route path="/student" element={
            <StudentRoute><StudentLayout /></StudentRoute>
          }>
            <Route path="session/:sessionId" element={<StudentSessionPage />} />
            <Route path="session/:sessionId/ended" element={<SessionEndedPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
