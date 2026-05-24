import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import {
  Calendar,
  MessageCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Book,
  Star,
  CreditCard,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import ReviewForm from '../../components/ReviewForm'

const STATUS_MAP = {
  pending_payment: { label: '待支付', color: 'bg-yellow-50 text-yellow-600 border-yellow-200', icon: Clock },
  active: { label: '进行中', color: 'bg-green-50 text-green-600 border-green-200', icon: CheckCircle2 },
  pending_review: { label: '待评价', color: 'bg-purple-50 text-purple-600 border-purple-200', icon: Star },
  completed: { label: '已完成', color: 'bg-gray-50 text-gray-400 border-gray-200', icon: CheckCircle2 },
  cancelled: { label: '已取消', color: 'bg-red-50 text-red-400 border-red-200', icon: AlertCircle },
}

export default function MySubscriptions() {
  const { profile } = useAuth()
  const [subscriptions, setSubscriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [simulatingId, setSimulatingId] = useState(null)
  const [reviewingSub, setReviewingSub] = useState(null)

  const fetchSubs = useCallback(async () => {
    const { data } = await supabase
      .from('subscriptions')
      .select('*, profiles!tutor_id(nickname, avatar_url, university), tutor_profiles!tutor_id(monthly_fee, rating, cet_type, cet_score)')
      .eq('student_id', profile.id)
      .order('created_at', { ascending: false })
    setSubscriptions(data || [])
  }, [profile])

  useEffect(() => { fetchSubs().then(() => setLoading(false)) }, [fetchSubs])

  const refreshSubs = async () => {
    await fetchSubs()
  }

  async function handlePay(subId) {
    setSimulatingId(subId)
    await new Promise((r) => setTimeout(r, 800))

    const { error } = await supabase
      .from('subscriptions')
      .update({ status: 'active', paid_at: new Date().toISOString() })
      .eq('id', subId)

    setSimulatingId(null)
    if (error) {
      toast.error('支付失败')
    } else {
      toast.success('支付成功！服务已开通')
      await refreshSubs()
    }
  }

  async function handleCancel(subId) {
    const { error } = await supabase
      .from('subscriptions')
      .update({ status: 'cancelled' })
      .eq('id', subId)

    if (error) {
      toast.error('取消失败')
    } else {
      toast.success('订单已取消')
      await refreshSubs()
    }
  }

  async function handleExpire(subId) {
    const { error } = await supabase
      .from('subscriptions')
      .update({ status: 'pending_review' })
      .eq('id', subId)

    if (error) {
      toast.error('操作失败')
    } else {
      toast.success('服务已到期，请评价')
      await refreshSubs()
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">我的订单</h2>
        <button
          onClick={refreshSubs}
          className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {subscriptions.length === 0 ? (
        <div className="text-center py-16">
          <Book className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-sm text-gray-400">暂无订单</p>
          <Link to="/student/explore" className="inline-block mt-3 text-sm text-brand-600 hover:underline">
            去发现导师
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {subscriptions.map((sub) => {
            const meta = STATUS_MAP[sub.status] || STATUS_MAP.cancelled
            const StatusIcon = meta.icon

            return (
              <div key={sub.id} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-bold text-base flex-shrink-0">
                      {sub.profiles?.nickname?.[0] || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-gray-900 text-sm truncate">
                          {sub.profiles?.nickname}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium flex-shrink-0 ${meta.color}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        ¥{sub.monthly_fee}/月 · {sub.started_at} ~ {sub.expires_at}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-400">
                        <span>平台费 ¥{sub.platform_fee}</span>
                        <span>导师得 ¥{sub.tutor_earning}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-3 pt-3 border-t border-gray-50">
                    {sub.status === 'pending_payment' && (
                      <>
                        <button
                          onClick={() => handlePay(sub.id)}
                          disabled={simulatingId === sub.id}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-brand-600 text-white rounded-lg text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 transition-colors"
                        >
                          {simulatingId === sub.id ? (
                            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> 支付中</>
                          ) : (
                            <><CreditCard className="w-3.5 h-3.5" /> 立即支付</>
                          )}
                        </button>
                        <button
                          onClick={() => handleCancel(sub.id)}
                          className="px-4 py-2 bg-gray-100 text-gray-500 rounded-lg text-xs hover:bg-gray-200 transition-colors"
                        >
                          取消
                        </button>
                      </>
                    )}

                    {sub.status === 'active' && (
                      <>
                        <Link
                          to={`/student/tutor/${sub.tutor_id}`}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 transition-colors"
                        >
                          <Calendar className="w-3.5 h-3.5" /> 预约课程
                        </Link>
                        <Link
                          to="/student/messages"
                          className="flex items-center justify-center gap-1.5 py-2 px-4 bg-brand-50 text-brand-600 rounded-lg text-xs font-medium hover:bg-brand-100 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => handleExpire(sub.id)}
                          className="px-3 py-2 bg-yellow-50 text-yellow-600 rounded-lg text-xs hover:bg-yellow-100 transition-colors"
                          title="模拟到期"
                        >
                          到期
                        </button>
                      </>
                    )}

                    {sub.status === 'pending_review' && (
                      <>
                        <button
                          onClick={() => setReviewingSub(sub.id === reviewingSub?.id ? null : sub)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-purple-600 text-white rounded-lg text-xs font-semibold hover:bg-purple-700 transition-colors"
                        >
                          <Star className="w-3.5 h-3.5" />
                          {reviewingSub?.id === sub.id ? '收起评价' : '立即评价'}
                        </button>
                        <Link
                          to={`/student/tutor/${sub.tutor_id}`}
                          className="flex items-center justify-center gap-1.5 py-2 px-4 bg-gray-100 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-200 transition-colors"
                        >
                          再次订阅
                        </Link>
                      </>
                    )}

                    {sub.status === 'completed' && (
                      <div className="flex-1 text-center text-xs text-gray-400 py-2">
                        已评价 · 感谢你的反馈
                      </div>
                    )}

                    {sub.status === 'cancelled' && (
                      <div className="flex-1 text-center text-xs text-gray-300 py-2">
                        订单已取消
                      </div>
                    )}
                  </div>
                </div>

                {reviewingSub?.id === sub.id && (
                  <div className="border-t border-gray-100 px-4 pb-4 pt-4">
                    <ReviewForm
                      subscription={sub}
                      onSubmitted={() => {
                        setReviewingSub(null)
                        refreshSubs()
                      }}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}