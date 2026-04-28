import {
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import SidebarNav from './components/SidebarNav'
import RequireAuth from './components/RequireAuth'
import AuditPage from './pages/AuditPage'
import DashboardPage from './pages/DashboardPage'
import HeatmapPage from './pages/HeatmapPage'
import LoginPage from './pages/LoginPage'
import ReportsPage from './pages/ReportsPage'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/*"
        element={
          <RequireAuth>
            <div className="min-h-screen bg-gray-50 text-gray-900">
              <header className="h-14 bg-[#0B1F3B] text-white border-b border-[#0A1930]">
                <div className="h-full px-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-[220px]">
                    <div className="h-9 w-9 rounded-sm bg-white/10 border border-white/20 flex items-center justify-center">
                      <span className="text-[10px] leading-tight text-center font-semibold">
                        Emblem
                      </span>
                    </div>
                    <div className="text-sm font-semibold tracking-wide">
                      Satyameva Jayate
                    </div>
                  </div>

                  <div className="text-base font-semibold tracking-wide text-center">
                    FairPolicing AI Portal
                  </div>

                  <div className="text-sm min-w-[220px] text-right">
                    Logged in as:{' '}
                    <span className="font-semibold">Commissioner</span>
                  </div>
                </div>
              </header>

              <div className="flex min-h-[calc(100vh-3.5rem)]">
                <div className="p-3 md:p-0">
                  <SidebarNav />
                </div>

                <main className="flex-1 p-6">
                  <Routes>
                    <Route
                      path="/"
                      element={<Navigate to="/dashboard" replace />}
                    />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/audit" element={<AuditPage />} />
                    <Route path="/heatmap" element={<HeatmapPage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                    <Route
                      path="*"
                      element={<Navigate to="/dashboard" replace />}
                    />
                  </Routes>
                </main>
              </div>
            </div>
          </RequireAuth>
        }
      />
    </Routes>
  )
}

export default App
