import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { Users, BookOpen, DollarSign, AlertCircle, User, Calendar, Clock } from 'lucide-react'

export default function TutorDashboard() {
  const { profile } = useAuth()
  const [tutorProfile, setTutorProfile] = useState(null)
  const [stats, setStats] = useState({ activeStudents: 0, totalSessions: 0, monthlyIncome: 0 })

  useEffect(() => {
    async function fetchData() {
      const { data: tp } = await supabase
        .from('tutor_profiles')
        .select('*')
        .eq('user_id', profile.id)
        .maybeSingle()
      setTutorProfile(tp)

      if (tp) {
        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

        const { count: activeStudents } = await supabase
          .from('subscriptions')
          .select('*', { count: 'exact', head: true })
          .eq('tutor_id', profile.id)
          .eq('status', 'active')

        const { data: monthPayments } = await supabase
          .from('payments')
          .select('tutor_earning')
          .eq('tutor_id', profile.id)
          .eq('status', 'completed')
          .gte('created_at', startOfMonth)

        const monthlyIncome = (monthPayments || []).reduce((sum, p) => sum + Number(p.tutor_earning), 0)

        setStats({
          activeStudents: activeStudents || 0,
          totalSessions: tp.total_sessions || 0,
          monthlyIncome,
        })
      }
    }
    fetchData()
  }, [profile])

  if (!tutorProfile) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-12 h-12 text-orange-300 mx-auto mb-3" />
        <p className="text-sm text-gray-500 mb-4">你还未成为认证导师</p>
        <Link
          to="/tutor/apply"
          className="inline-block px-6 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-700 transition-colors"
        >
          申请成为导师
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          你好，{profile?.nickname || '导师'}
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">欢迎回来</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <Users className="w-5 h-5 text-brand-600 mb-2" />
          <p className="text-2xl font-bold text-gray-900">{stats.activeStudents}</p>
          <p className="text-xs text-gray-400">在读学生</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <BookOpen className="w-5 h-5 text-green-600 mb-2" />
          <p className="text-2xl font-bold text-gray-900">{stats.totalSessions}</p>
          <p className="text-xs text-gray-400">总课时</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <DollarSign className="w-5 h-5 text-orange-600 mb-2" />
          <p className="text-2xl font-bold text-gray-900">¥{stats.monthlyIncome}</p>
          <p className="text-xs text-gray-400">本月收入</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">快捷操作</h3>
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/tutor/profile"
            className="flex items-center gap-3 p-3 rounded-lg bg-brand-50 hover:bg-brand-100 transition-colors"
          >
            <User className="w-5 h-5 text-brand-600" />
            <div>
              <p className="text-sm font-medium text-gray-900">编辑资料</p>
              <p className="text-xs text-gray-400">定价 & 擅长领域</p>
            </div>
          </Link>
          <Link
            to="/tutor/availability"
            className="flex items-center gap-3 p-3 rounded-lg bg-purple-50 hover:bg-purple-100 transition-colors"
          >
            <Clock className="w-5 h-5 text-purple-600" />
            <div>
              <p className="text-sm font-medium text-gray-900">设置时段</p>
              <p className="text-xs text-gray-400">可预约时间管理</p>
            </div>
          </Link>
          <Link
            to="/tutor/students"
            className="flex items-center gap-3 p-3 rounded-lg bg-green-50 hover:bg-green-100 transition-colors"
          >
            <Users className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-gray-900">我的学生</p>
              <p className="text-xs text-gray-400">管理学生与课程</p>
            </div>
          </Link>
          <Link
            to="/tutor/earnings"
            className="flex items-center gap-3 p-3 rounded-lg bg-orange-50 hover:bg-orange-100 transition-colors"
          >
            <DollarSign className="w-5 h-5 text-orange-600" />
            <div>
              <p className="text-sm font-medium text-gray-900">收入明细</p>
              <p className="text-xs text-gray-400">查看收益记录</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}