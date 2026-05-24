import { useState } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { Star, Loader2 } from 'lucide-react'

export default function ReviewForm({ subscription, onSubmitted }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit() {
    if (rating === 0) {
      toast.error('请先评分')
      return
    }

    setSubmitting(true)
    const { error: reviewError } = await supabase.from('reviews').insert({
      subscription_id: subscription.id,
      student_id: subscription.student_id,
      tutor_id: subscription.tutor_id,
      rating,
      comment: comment.trim() || null,
    })

    if (reviewError) {
      setSubmitting(false)
      toast.error('提交失败，请重试')
      return
    }

    const { error: subError } = await supabase
      .from('subscriptions')
      .update({ status: 'completed' })
      .eq('id', subscription.id)

    setSubmitting(false)
    if (subError) {
      toast.success('评价已提交')
    } else {
      toast.success('感谢你的评价！')
    }
    onSubmitted?.()
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-4">
      <h3 className="text-sm font-semibold text-gray-900">评价本次服务</h3>

      <div className="flex flex-col items-center py-2">
        <p className="text-xs text-gray-400 mb-3">
          {rating === 0 ? '点击星星评分' : `你给了 ${rating} 星`}
        </p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="p-0.5 transition-transform hover:scale-110"
            >
              <Star
                className={`w-8 h-8 transition-colors ${
                  star <= (hover || rating)
                    ? 'text-yellow-400 fill-yellow-400'
                    : 'text-gray-200'
                }`}
              />
            </button>
          ))}
        </div>
        <div className="flex gap-4 mt-2 text-[10px] text-gray-300">
          <span>1 = 很差</span>
          <span>3 = 一般</span>
          <span>5 = 非常满意</span>
        </div>
      </div>

      <div>
        <label className="block text-xs text-gray-500 mb-1">评语（选填）</label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="分享你的学习体验..."
          rows={3}
          maxLength={300}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-brand-500 resize-none"
        />
        <p className="text-[10px] text-gray-400 text-right mt-0.5">
          {comment.length}/300
        </p>
      </div>

      <button
        onClick={handleSubmit}
        disabled={submitting || rating === 0}
        className="w-full flex items-center justify-center gap-2 bg-brand-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700 disabled:opacity-40 transition-all"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> 提交中...
          </>
        ) : (
          '提交评价'
        )}
      </button>
    </div>
  )
}