import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { DollarSign } from 'lucide-react'

export default function TutorEarnings() {
  const { profile } = useAuth()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchPayments() {
      const { data } = await supabase
        .from('payments')
        .select('*, profiles!student_id(nickname)')
        .eq('tutor_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(20)

      setPayments(data || [])
      setLoading(false)
    }
    fetchPayments()
  }, [profile])

  const totalEarnings = payments
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + Number(p.tutor_earning), 0)

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900">我的收入</h2>

      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center">
            <DollarSign className="w-6 h-6 text-orange-600" />
          </div>
          <div>
            <p className="text-xs text-gray-400">累计收入</p>
            <p className="text-2xl font-bold text-gray-900">¥{totalEarnings}</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-gray-700">收入明细</h3>
        {payments.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">暂无收入记录</p>
        ) : (
          payments.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-gray-100 p-3 flex items-center justify-between text-sm">
              <div>
                <p className="text-gray-900 font-medium">{p.profiles?.nickname || '学生'}</p>
                <p className="text-xs text-gray-400">
                  ¥{p.amount} × 90% = ¥{p.tutor_earning}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                  p.status === 'completed'
                    ? 'bg-green-50 text-green-600'
                    : p.status === 'pending'
                    ? 'bg-yellow-50 text-yellow-600'
                    : 'bg-gray-100 text-gray-400'
                }`}
              >
                {p.status === 'completed' ? '已到账' : p.status === 'pending' ? '待结算' : p.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}