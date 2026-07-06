import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { RequireAuth, RequireRole } from './components/layout/ProtectedRoute'
import Layout from './components/layout/Layout'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import PendingApproval from './pages/auth/PendingApproval'
import Dashboard from './pages/Dashboard'
import DiscipleList from './pages/disciples/DiscipleList'
import DiscipleForm from './pages/disciples/DiscipleForm'
import DiscipleProfile from './pages/disciples/DiscipleProfile'
import EvangelismLog from './pages/evangelism/EvangelismLog'
import FollowUpTracker from './pages/followup/FollowUpTracker'
import AttendanceSheet from './pages/attendance/AttendanceSheet'
import AdminPanel from './pages/admin/AdminPanel'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/pending-approval" element={<PendingApproval />} />

            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/disciples" element={<DiscipleList />} />
                <Route path="/disciples/new" element={<DiscipleForm />} />
                <Route path="/disciples/:id" element={<DiscipleProfile />} />
                <Route path="/disciples/:id/edit" element={<DiscipleForm />} />
                <Route path="/evangelism" element={<EvangelismLog />} />
                <Route path="/follow-ups" element={<FollowUpTracker />} />
                <Route path="/attendance" element={<AttendanceSheet />} />
                <Route path="/settings" element={<Settings />} />

                <Route element={<RequireRole roles={['administrator']} />}>
                  <Route path="/admin" element={<AdminPanel />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
