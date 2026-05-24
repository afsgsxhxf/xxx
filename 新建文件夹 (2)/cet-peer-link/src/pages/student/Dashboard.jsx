import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { BookOpen, Calendar, TrendingUp, GraduationCap, Clock, Search } from 'lucide-react'

export default function StudentDashboard() {
  const { profile, isPendingTutor } = useAuth()
  const [stats, setStats] = useState({ activeSubs: 0, upcomingSessions: 0, totalSessions: 0 })
  const [appStatus, setAppStatus] = useState(null)

  useEffect(() => {
    async function fetchStats() {
      if (!profile?.id) return

      const now = new Date().toISOString()
      const { count: activeSubs } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('student_id', profile.id)
        .eq('status', 'active')

      const { count: upcomingSessions } = await supabase
        .from('sessions')
        .select('*', { count: 'exact', head: true })
        .eq('student_id', profile.id)
        .eq('status', 'scheduled')
        .gte('scheduled_at', now)

      const { count: totalSessions } = await supabase
        .from('sessions')
        .select('*', { count: 'exact', head: true })
        .eq('student_id', profile.id)

      setStats({
        activeSubs: activeSubs || 0,
        upcomingSessions: upcomingSessions || 0,
        totalSessions: totalSessions || 0,
      })
    }

    async function fetchAppStatus() {
      if (!profile?.id) return
      const { data } = await supabase
        .from('tutor_applications')
        .select('status, review_notes')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      setAppStatus(data)
    }

    fetchStats()
    fetchAppStatus()
  }, [profile])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          你好，{profile?.nickname || '同学'}
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">今天也要加油学习哦</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <BookOpen className="w-5 h-5 text-brand-600 mb-2" />
          <p className="text-2xl font-bold text-gray-900">{stats.activeSubs}</p>
          <p className="text-xs text-gray-400">活跃订阅</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <Calendar className="w-5 h-5 text-green-600 mb-2" />
          <p className="text-2xl font-bold text-gray-900">{stats.upcomingSessions}</p>
          <p className="text-xs text-gray-400">待上课</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <TrendingUp className="w-5 h-5 text-orange-600 mb-2" />
          <p className="text-2xl font-bold text-gray-900">{stats.totalSessions}</p>
          <p className="text-xs text-gray-400">总课时</p>
        </div>
      </div>

      {isPendingTutor && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3">
          <Clock className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-amber-800">导师申请审核中</h3>
            <p className="text-xs text-amber-700 mt-1">
              你的持证导师申请正在审核中，预计 1-3 个工作日内完成。审核通过后即可在导师端开启教学。
            </p>
            <Link
              to="/student/apply"
              className="inline-block mt-3 text-xs font-medium text-amber-700 underline"
            >
              查看申请详情
            </Link>
          </div>
        </div>
      )}

      {appStatus && appStatus.status === 'rejected' && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-start gap-3">
          <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center mt-0.5 flex-shrink-0">
            <span className="text-red-500 text-xs font-bold">!</span>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-red-800">导师申请未通过</h3>
            <p className="text-xs text-red-700 mt-1">
              {appStatus.review_notes
                ? `审核意见：${appStatus.review_notes}`
                : '你的导师申请未能通过审核，可以重新提交申请。'}
            </p>
            <Link
              to="/student/apply"
              className="inline-block mt-3 text-xs font-medium text-red-700 underline"
            >
              重新申请
            </Link>
          </div>
        </div>
      )}

      {!isPendingTutor && (!appStatus || appStatus.status === 'rejected') && (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-6 h-6 text-purple-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-gray-900">成为持证导师</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                持有 CET-4/6 成绩单且分数 ≥ 590？申请成为导师开启教学之旅
              </p>
            </div>
            <Link
              to="/student/apply"
              className="px-4 py-2 bg-brand-600 text-white rounded-lg text-xs font-semibold hover:bg-brand-700 transition-colors flex-shrink-0"
            >
              立即申请
            </Link>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">快捷操作</h3>
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/student/explore"
            className="flex items-center gap-3 p-3 rounded-lg bg-brand-50 hover:bg-brand-100 transition-colors"
          >
            <Search className="w-5 h-5 text-brand-600" />
            <div>
              <p className="text-sm font-medium text-gray-900">发现导师</p>
              <p className="text-xs text-gray-400">浏览并订阅高分导师</p>
            </div>
          </Link>
          <Link
            to="/student/subscriptions"
            className="flex items-center gap-3 p-3 rounded-lg bg-green-50 hover:bg-green-100 transition-colors"
          >
            <BookOpen className="w-5 h-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-gray-900">我的订阅</p>
              <p className="text-xs text-gray-400">管理当前辅导计划</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}