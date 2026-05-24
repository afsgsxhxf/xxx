import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { MessageCircle, Calendar, CheckCircle2, Clock, Star } from 'lucide-react'

const STATUS_BADGE = {
  pending_payment: { label: '待支付', color: 'bg-yellow-50 text-yellow-600' },
  active: { label: '在读', color: 'bg-green-50 text-green-600' },
  pending_review: { label: '待评价', color: 'bg-purple-50 text-purple-600' },
  completed: { label: '已完成', color: 'bg-gray-50 text-gray-400' },
  cancelled: { label: '已取消', color: 'bg-red-50 text-red-400' },
}

export default function MyStudents() {
  const { profile } = useAuth()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchStudents() {
      const { data } = await supabase
        .from('subscriptions')
        .select('*, profiles!student_id(nickname, avatar_url, university)')
        .eq('tutor_id', profile.id)
        .order('created_at', { ascending: false })

      setStudents(data || [])
      setLoading(false)
    }
    fetchStudents()
  }, [profile])

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900">我的学生</h2>

      {students.length === 0 ? (
        <div className="text-center py-16 text-sm text-gray-400">暂无学生订阅</div>
      ) : (
        <div className="space-y-3">
          {students.map((sub) => (
            <div key={sub.id} className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold text-base">
                  {sub.profiles?.nickname?.[0] || '?'}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 text-sm">
                    {sub.profiles?.nickname}
                  </p>
                  <p className="text-xs text-gray-400">
                    ¥{sub.monthly_fee}/月 · {sub.started_at} ~ {sub.expires_at}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    (STATUS_BADGE[sub.status] || STATUS_BADGE.cancelled).color
                  }`}
                >
                  {(STATUS_BADGE[sub.status] || STATUS_BADGE.cancelled).label}
                </span>
              </div>

              {sub.status === 'active' && (
                <div className="mt-3 flex gap-2">
                  <Link
                    to="/tutor/messages"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-brand-50 text-brand-600 rounded-lg text-xs font-medium hover:bg-brand-100 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> 发消息
                  </Link>
                </div>
              )}

              {sub.status === 'pending_review' && (
                <div className="mt-3 text-center text-xs text-purple-500 py-1">
                  等待学生评价
                </div>
              )}

              {sub.status === 'pending_payment' && (
                <div className="mt-3 text-center text-xs text-yellow-500 py-1">
                  等待学生支付
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}