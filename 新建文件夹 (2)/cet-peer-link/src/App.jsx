import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { Toaster } from 'react-hot-toast'
import Layout from './components/Layout'
import LoadingScreen from './components/LoadingScreen'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import StudentDashboard from './pages/student/Dashboard'
import ExploreTutors from './pages/student/ExploreTutors'
import TutorDetail from './pages/student/TutorDetail'
import MySubscriptions from './pages/student/MySubscriptions'
import SessionDetail from './pages/student/SessionDetail'
import TutorDashboard from './pages/tutor/Dashboard'
import ApplyTutor from './pages/tutor/ApplyTutor'
import TutorProfile from './pages/tutor/TutorProfile'
import TutorAvailability from './pages/tutor/TutorAvailability'
import MyStudents from './pages/tutor/MyStudents'
import TutorEarnings from './pages/tutor/Earnings'
import Messages from './pages/Messages'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

function ProtectedRoute({ children, allowedRoles }) {
  const { user, profile, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />

  const role = profile?.role
  if (allowedRoles && !allowedRoles.includes(role)) {
    if (role === 'tutor') return <Navigate to="/tutor" replace />
    if (role === 'pending_tutor') return <Navigate to="/student" replace />
    return <Navigate to="/student" replace />
  }

  return children
}

function GuestRoute({ children }) {
  const { user, profile, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (user) {
    const role = profile?.role
    if (role === 'tutor') return <Navigate to="/tutor" replace />
    return <Navigate to="/student" replace />
  }

  return children
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-center" />
      <Routes>
        <Route path="/" element={<GuestRoute><Landing /></GuestRoute>} />
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['student', 'pending_tutor']}>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="explore" element={<ExploreTutors />} />
          <Route path="tutor/:tutorId" element={<TutorDetail />} />
          <Route path="subscriptions" element={<MySubscriptions />} />
          <Route path="session/:sessionId" element={<SessionDetail />} />
          <Route path="apply" element={<ApplyTutor />} />
          <Route path="messages" element={<Messages />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route
          path="/tutor"
          element={
            <ProtectedRoute allowedRoles={['tutor']}>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<TutorDashboard />} />
          <Route path="profile" element={<TutorProfile />} />
            <Route path="availability" element={<TutorAvailability />} />
            <Route path="students" element={<MyStudents />} />
          <Route path="earnings" element={<TutorEarnings />} />
          <Route path="messages" element={<Messages />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  )
}