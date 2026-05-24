import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import { Star, MapPin, BookOpen, Calendar, ArrowLeft, Award, CreditCard, Clock } from 'lucide-react'
import BookingCalendar from '../../components/BookingCalendar'

export default function TutorDetail() {
  const { tutorId } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [tutor, setTutor] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [subscribing, setSubscribing] = useState(false)
  const [activeSub, setActiveSub] = useState(null)
  const [showCalendar, setShowCalendar] = useState(false)

  useEffect(() => {
    async function fetchData() {
      const { data: t } = await supabase
        .from('tutor_profiles')
        .select('*, profiles!inner(nickname, university, avatar_url)')
        .eq('user_id', tutorId)
        .single()
      setTutor(t)

      const { data: r } = await supabase
        .from('reviews')
        .select('*, profiles!student_id(nickname)')
        .eq('tutor_id', tutorId)
        .order('created_at', { ascending: false })
        .limit(10)
      setReviews(r || [])

      if (profile) {
        const { data: sub } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('student_id', profile.id)
          .eq('tutor_id', tutorId)
          .eq('status', 'active')
          .maybeSingle()
        setActiveSub(sub)
      }

      setLoading(false)
    }
    fetchData()
  }, [tutorId, profile])

  async function handleSubscribe() {
    setSubscribing(true)

    const today = new Date()
    const expires = new Date(today)
    expires.setMonth(expires.getMonth() + 1)

    const platformFee = Math.round(tutor.monthly_fee * 0.1 * 100) / 100
    const tutorEarning = Math.round(tutor.monthly_fee * 0.9 * 100) / 100

    const { data, error } = await supabase
      .from('subscriptions')
      .insert({
        student_id: profile.id,
        tutor_id: tutorId,
        monthly_fee: tutor.monthly_fee,
        platform_fee: platformFee,
        tutor_earning: tutorEarning,
        started_at: today.toISOString().split('T')[0],
        expires_at: expires.toISOString().split('T')[0],
        status: 'pending_payment',
      })
      .select()
      .single()

    if (error) {
      toast.error('订阅失败，请重试')
    } else {
      toast.success('订单已生成，请完成支付')
      setTimeout(async () => {
        const { error: payError } = await supabase
          .from('subscriptions')
          .update({ status: 'active', paid_at: new Date().toISOString() })
          .eq('id', data.id)
        if (!payError) {
          toast.success('支付成功！服务已开通')
          setActiveSub(data)
        }
      }, 1200)
    }
    setSubscribing(false)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    )
  }

  if (!tutor) {
    return <div className="text-center py-16 text-gray-400">导师不存在</div>
  }

  const isOwnTutor = profile?.id === tutorId

  return (
    <div className="space-y-5 pb-10">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800"
      >
        <ArrowLeft className="w-4 h-4" /> 返回
      </button>

      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-bold text-2xl flex-shrink-0">
            {tutor.profiles?.nickname?.[0] || '?'}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-900">{tutor.profiles?.nickname}</h2>
            <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4 text-yellow-500 fill-current" />
                {tutor.rating}
              </span>
              {tutor.profiles?.university && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {tutor.profiles.university}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-600 rounded-md text-xs font-semibold">
                <Award className="w-3.5 h-3.5" />
                {tutor.cet_type} {tutor.cet_score}分
              </span>
            </div>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-400">
              <span className="flex items-center gap-1">
                <BookOpen className="w-4 h-4" />
                {tutor.total_students} 位学生
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {tutor.total_sessions} 次教学
              </span>
            </div>
          </div>
        </div>

        {tutor.bio && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <h4 className="text-sm font-semibold text-gray-700 mb-1">个人介绍</h4>
            <p className="text-sm text-gray-500">{tutor.bio}</p>
          </div>
        )}

        {tutor.specialties?.length > 0 && (
          <div className="mt-3">
            <h4 className="text-sm font-semibold text-gray-700 mb-1">擅长领域</h4>
            <div className="flex flex-wrap gap-1.5">
              {tutor.specialties.map((s, i) => (
                <span key={i} className="px-2.5 py-1 bg-brand-50 text-brand-600 rounded-lg text-xs font-medium">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {!isOwnTutor && (
          <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-brand-600">¥{tutor.monthly_fee}</p>
              <p className="text-xs text-gray-400">每月</p>
            </div>
            {activeSub ? (
              <button
                onClick={() => setShowCalendar(!showCalendar)}
                className="px-6 py-2.5 flex items-center gap-1.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors"
              >
                <Clock className="w-4 h-4" />
                {showCalendar ? '收起日历' : '预约课程'}
              </button>
            ) : (
              <button
                onClick={handleSubscribe}
                disabled={subscribing}
                className="flex items-center gap-1.5 px-6 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 transition-colors"
              >
                <CreditCard className="w-4 h-4" />
                {subscribing ? '处理中...' : '立即订阅'}
              </button>
            )}
          </div>
        )}

        {activeSub && showCalendar && (
          <div className="mt-5 pt-4 border-t border-gray-100">
            <BookingCalendar
              tutorId={tutorId}
              subscriptionId={activeSub.id}
              onClose={() => setShowCalendar(false)}
            />
          </div>
        )}
      </div>

      {activeSub && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center flex-shrink-0">
            <Calendar className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 text-sm">
            <p className="font-semibold text-green-800">服务进行中</p>
            <p className="text-green-700 text-xs">
              有效期至 {activeSub.expires_at}，到期后可续费并对导师进行评价
            </p>
          </div>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">学生评价</h3>
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="flex gap-2 text-sm">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-xs">
                  {r.profiles?.nickname?.[0]}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-700">{r.profiles?.nickname}</span>
                    <span className="flex items-center text-yellow-500">
                      <Star className="w-3 h-3 fill-current" />
                      <span className="text-xs ml-0.5">{r.rating}</span>
                    </span>
                  </div>
                  {r.comment && <p className="text-gray-500 mt-0.5">{r.comment}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}