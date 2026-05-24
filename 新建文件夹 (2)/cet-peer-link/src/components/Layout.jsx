import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import {
  Home,
  Search,
  BookOpen,
  Users,
  MessageCircle,
  Settings,
  LogOut,
  DollarSign,
  User,
  Clock,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'

const studentNav = [
  { to: '/student', icon: Home, label: '首页', end: true },
  { to: '/student/explore', icon: Search, label: '发现导师' },
  { to: '/student/subscriptions', icon: BookOpen, label: '我的订阅' },
  { to: '/student/messages', icon: MessageCircle, label: '消息' },
]

const tutorNav = [
  { to: '/tutor', icon: Home, label: '首页', end: true },
  { to: '/tutor/students', icon: Users, label: '我的学生' },
  { to: '/tutor/availability', icon: Clock, label: '时段' },
  { to: '/tutor/earnings', icon: DollarSign, label: '收入' },
  { to: '/tutor/messages', icon: MessageCircle, label: '消息' },
]

export default function Layout() {
  const { profile, isStudent, isPendingTutor, isTutor } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const nav = isTutor ? tutorNav : studentNav
  const settingsPath = isTutor ? '/tutor/settings' : '/student/settings'

  async function handleLogout() {
    await supabase.auth.signOut()
    toast.success('已退出登录')
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {isPendingTutor && (
        <div className="bg-amber-50 border-b border-amber-200">
          <div className="max-w-5xl mx-auto px-4 py-2 flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-amber-700">
              <Clock className="w-4 h-4" />
              <span>导师申请审核中，审核通过后即可进入导师端</span>
            </div>
            <NavLink
              to="/student/apply"
              className="text-amber-600 underline font-medium shrink-0"
            >
              查看进度
            </NavLink>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              className="lg:hidden p-1.5 -ml-1.5"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="font-bold text-lg text-brand-600">CET Peer Link</h1>
            {isPendingTutor && (
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-[10px] font-semibold">
                审核中
              </span>
            )}
          </div>

          <div className="hidden lg:flex items-center gap-6">
            {nav.map(({ to, icon: Icon, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 text-sm font-medium transition-colors ${
                    isActive ? 'text-brand-600' : 'text-gray-500 hover:text-gray-800'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {isTutor && (
              <NavLink
                to="/tutor/profile"
                className={({ isActive }) =>
                  `text-sm ${isActive ? 'text-brand-600' : 'text-gray-500'}`
                }
              >
                <User className="w-4 h-4" />
              </NavLink>
            )}
            <NavLink
              to={settingsPath}
              className={({ isActive }) =>
                `text-sm ${isActive ? 'text-brand-600' : 'text-gray-500'}`
              }
            >
              <Settings className="w-4 h-4" />
            </NavLink>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-red-500 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-gray-100 bg-white">
            {nav.map(({ to, icon: Icon, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 text-sm font-medium ${
                    isActive ? 'text-brand-600 bg-brand-50' : 'text-gray-600'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <Outlet />
      </main>

      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200">
        <div className="flex items-center justify-around h-14">
          {nav.slice(0, 4).map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[11px] ${
                  isActive ? 'text-brand-600' : 'text-gray-400'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}