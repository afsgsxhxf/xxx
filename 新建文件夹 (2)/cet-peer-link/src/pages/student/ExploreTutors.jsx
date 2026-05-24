import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import {
  Search,
  Star,
  MapPin,
  Award,
  BookOpen,
  ArrowUpDown,
  Filter,
  MessageCircle,
  Loader2,
  X,
  GraduationCap,
} from 'lucide-react'

const CET_FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'CET-4', label: '四级导师' },
  { key: 'CET-6', label: '六级导师' },
]

const SORT_OPTIONS = [
  { key: 'default', label: '默认排序' },
  { key: 'price_asc', label: '价格从低到高' },
  { key: 'price_desc', label: '价格从高到低' },
  { key: 'score_desc', label: '分数从高到低' },
]

export default function ExploreTutors() {
  const navigate = useNavigate()
  const { profile } = useAuth()

  const [tutors, setTutors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [cetFilter, setCetFilter] = useState('all')
  const [sortBy, setSortBy] = useState('default')
  const [activeSubs, setActiveSubs] = useState(new Set())
  const [subscribing, setSubscribing] = useState(null)

  useEffect(() => {
    async function fetchTutors() {
      const { data } = await supabase
        .from('tutor_profiles')
        .select('*, profiles!inner(nickname, university, avatar_url)')
        .eq('is_available', true)

      setTutors(data || [])
      setLoading(false)
    }
    fetchTutors()
  }, [])

  useEffect(() => {
    if (!profile?.id) return
    async function fetchActiveSubs() {
      const { data } = await supabase
        .from('subscriptions')
        .select('tutor_id')
        .eq('student_id', profile.id)
        .eq('status', 'active')

      setActiveSubs(new Set((data || []).map((s) => s.tutor_id)))
    }
    fetchActiveSubs()
  }, [profile])

  const processedTutors = useMemo(() => {
    let result = [...tutors]

    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (t) =>
          t.profiles?.nickname?.toLowerCase().includes(q) ||
          t.profiles?.university?.toLowerCase().includes(q) ||
          t.specialties?.some((s) => s.toLowerCase().includes(q)) ||
          t.bio?.toLowerCase().includes(q)
      )
    }

    if (cetFilter !== 'all') {
      result = result.filter((t) => t.cet_type === cetFilter)
    }

    switch (sortBy) {
      case 'price_asc':
        result.sort((a, b) => Number(a.monthly_fee) - Number(b.monthly_fee))
        break
      case 'price_desc':
        result.sort((a, b) => Number(b.monthly_fee) - Number(a.monthly_fee))
        break
      case 'score_desc':
        result.sort((a, b) => b.cet_score - a.cet_score)
        break
    }

    return result
  }, [tutors, search, cetFilter, sortBy])

  async function handleSubscribe(tutorId, fee, e) {
    e.preventDefault()
    e.stopPropagation()
    setSubscribing(tutorId)

    const expires = new Date()
    expires.setMonth(expires.getMonth() + 1)

    const { error } = await supabase.from('subscriptions').insert({
      student_id: profile.id,
      tutor_id: tutorId,
      monthly_fee: fee,
      platform_fee: Math.round(fee * 0.1 * 100) / 100,
      tutor_earning: Math.round(fee * 0.9 * 100) / 100,
      started_at: new Date().toISOString().split('T')[0],
      expires_at: expires.toISOString().split('T')[0],
      status: 'pending_payment',
    })

    setSubscribing(null)
    if (error) {
      toast.error('订阅失败，请重试')
    } else {
      toast.success('订单已生成，请在「我的订单」中完成支付')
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
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-brand-600" />
            导师大厅
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            共 {tutors.length} 位持证导师等你订阅
          </p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索昵称、学校、擅长领域..."
          className="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none bg-white"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-0.5">
          {CET_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setCetFilter(f.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                cetFilter === f.key
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-0.5">
          <Filter className="w-3 h-3 text-gray-400 ml-2" />
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setSortBy(opt.key)}
              className={`px-3 py-1.5 rounded-md text-xs whitespace-nowrap transition-all ${
                sortBy === opt.key
                  ? 'bg-gray-100 text-gray-800 font-medium'
                  : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {processedTutors.length === 0 ? (
        <div className="text-center py-20">
          <Search className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-sm text-gray-400">
            {tutors.length === 0 ? '暂无可用导师' : '没有匹配的导师'}
          </p>
          {tutors.length > 0 && (
            <button
              onClick={() => { setSearch(''); setCetFilter('all'); setSortBy('default') }}
              className="mt-3 text-xs text-brand-600 hover:underline"
            >
              清除筛选条件
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {processedTutors.map((tutor) => {
            const isSubscribed = activeSubs.has(tutor.user_id)
            return (
              <Link
                key={tutor.id}
                to={`/student/tutor/${tutor.user_id}`}
                className="block bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-100 to-brand-200 flex items-center justify-center text-brand-700 font-bold text-lg flex-shrink-0 shadow-sm">
                      {tutor.profiles?.nickname?.[0] || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900 text-sm truncate">
                          {tutor.profiles?.nickname}
                        </h3>
                        <span className="flex items-center gap-0.5 text-xs text-yellow-500 flex-shrink-0">
                          <Star className="w-3 h-3 fill-current" />
                          {tutor.rating}
                        </span>
                      </div>

                      {tutor.profiles?.university && (
                        <p className="flex items-center gap-1 text-xs text-gray-400 mt-0.5 truncate">
                          <MapPin className="w-3 h-3 flex-shrink-0" />
                          {tutor.profiles.university}
                        </p>
                      )}

                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-600 rounded-md text-[10px] font-semibold">
                          <Award className="w-3 h-3" />
                          {tutor.cet_type} {tutor.cet_score}分
                        </span>
                        <span className="text-[10px] text-gray-300 flex items-center gap-0.5">
                          <BookOpen className="w-3 h-3" />
                          {tutor.total_students} 学生
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 mt-2.5 line-clamp-2 leading-relaxed">
                    {tutor.bio || '这位导师暂未填写个人介绍'}
                  </p>

                  {tutor.specialties?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {tutor.specialties.slice(0, 4).map((s, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-brand-50 text-brand-600 rounded-md text-[10px] font-medium"
                        >
                          {s}
                        </span>
                      ))}
                      {tutor.specialties.length > 4 && (
                        <span className="px-2 py-0.5 bg-gray-50 text-gray-400 rounded-md text-[10px]">
                          +{tutor.specialties.length - 4}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center border-t border-gray-50">
                  <div className="flex-1 px-4 py-3">
                    <p className="text-lg font-bold text-brand-600">
                      ¥{tutor.monthly_fee}
                      <span className="text-xs text-gray-400 font-normal">/月</span>
                    </p>
                  </div>

                  {isSubscribed ? (
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        navigate('/student/messages')
                      }}
                      className="flex items-center gap-1.5 px-5 py-3 bg-green-50 text-green-700 text-xs font-semibold hover:bg-green-100 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      已订阅
                    </button>
                  ) : (
                    <button
                      onClick={(e) => handleSubscribe(tutor.user_id, tutor.monthly_fee, e)}
                      disabled={subscribing === tutor.user_id}
                      className="flex items-center gap-1.5 px-5 py-3 bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 transition-colors"
                    >
                      {subscribing === tutor.user_id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          订阅中
                        </>
                      ) : (
                        '立即订阅'
                      )}
                    </button>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}