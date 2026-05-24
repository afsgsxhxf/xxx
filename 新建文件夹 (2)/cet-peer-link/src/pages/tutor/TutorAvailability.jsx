import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import { Clock, Plus, X, Save, Trash2, Calendar as CalendarIcon } from 'lucide-react'

const DAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

const TIME_SLOTS = []
for (let h = 7; h <= 22; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, '0')}:00`)
  TIME_SLOTS.push(`${String(h).padStart(2, '0')}:30`)
}

function currentTimeFormat() {
  const now = new Date()
  const h = String(now.getHours()).padStart(2, '0')
  const m = String(now.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
}

export default function TutorAvailability() {
  const { profile } = useAuth()
  const [availabilities, setAvailabilities] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [formDay, setFormDay] = useState(1)
  const [formStart, setFormStart] = useState('19:00')
  const [formEnd, setFormEnd] = useState('21:00')
  const [formError, setFormError] = useState('')

  const now = currentTimeFormat()

  useEffect(() => {
    async function fetch() {
      const { data } = await supabase
        .from('availabilities')
        .select('*')
        .eq('tutor_id', profile.id)
        .eq('is_active', true)
        .order('day_of_week')
        .order('start_time')

      setAvailabilities(data || [])
      setLoading(false)
    }
    fetch()
  }, [profile])

  function validateSlot(day, start, end) {
    if (!start || !end) return '请选择时间'
    if (start >= end) return '结束时间必须晚于开始时间'

    const [sh, sm] = start.split(':').map(Number)
    const [eh, em] = end.split(':').map(Number)
    const dur = (eh - sh) * 60 + (em - sm)
    if (dur < 30) return '单次时段至少 30 分钟'
    if (dur > 180) return '单次时段最长 3 小时'

    const dup = availabilities.some(
      (a) =>
        a.day_of_week === day &&
        a.start_time === start &&
        a.end_time === end
    )
    if (dup) return '该时段已存在'

    const overlap = availabilities.some(
      (a) => a.day_of_week === day && start < a.end_time && end > a.start_time
    )
    if (overlap) return '与已有时间段重叠'

    return ''
  }

  function handleAdd() {
    const err = validateSlot(formDay, formStart, formEnd)
    if (err) {
      setFormError(err)
      return
    }
    const newSlot = {
      day_of_week: formDay,
      start_time: formStart,
      end_time: formEnd,
      is_active: true,
    }
    setAvailabilities((prev) =>
      [...prev, newSlot].sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time))
    )
    setFormError('')
    setFormStart('19:00')
    setFormEnd('21:00')
  }

  function handleRemove(index) {
    setAvailabilities((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSave() {
    setSaving(true)

    const { error: delError } = await supabase
      .from('availabilities')
      .delete()
      .eq('tutor_id', profile.id)

    if (delError) {
      setSaving(false)
      toast.error('清理旧时段失败')
      return
    }

    if (availabilities.length > 0) {
      const payload = availabilities.map((a) => ({
        tutor_id: profile.id,
        day_of_week: a.day_of_week,
        start_time: a.start_time,
        end_time: a.end_time,
        is_active: true,
      }))

      const { error } = await supabase.from('availabilities').insert(payload)
      if (error) {
        setSaving(false)
        toast.error('保存失败，请重试')
        return
      }
    }

    setSaving(false)
    toast.success(`已保存 ${availabilities.length} 个可用时段`)
  }

  const grouped = availabilities.reduce((acc, a) => {
    const d = a.day_of_week
    if (!acc[d]) acc[d] = []
    acc[d].push(a)
    return acc
  }, {})

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto space-y-5 pb-10">
      <div>
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-brand-600" />
          可预约时段
        </h2>
        <p className="text-sm text-gray-500 mt-0.5">
          设置你每周可以上课的时间段，学生将在你的详情页看到可预约时间
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
        <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-2">
          <Clock className="w-4 h-4" />
          添加新时段
        </div>

        <div className="flex items-end gap-2 flex-wrap">
          <div className="flex-1 min-w-[80px]">
            <label className="block text-[10px] text-gray-400 mb-1">星期</label>
            <select
              value={formDay}
              onChange={(e) => { setFormDay(Number(e.target.value)); setFormError('') }}
              className="w-full px-2 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500 bg-white"
            >
              {DAY_LABELS.map((label, i) => (
                <option key={i} value={i}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-gray-400 mb-1">开始</label>
            <select
              value={formStart}
              onChange={(e) => { setFormStart(e.target.value); setFormError('') }}
              className="w-[86px] px-2 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500 bg-white"
            >
              {TIME_SLOTS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <span className="text-gray-300 text-sm pb-2">至</span>

          <div>
            <label className="block text-[10px] text-gray-400 mb-1">结束</label>
            <select
              value={formEnd}
              onChange={(e) => { setFormEnd(e.target.value); setFormError('') }}
              className="w-[86px] px-2 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500 bg-white"
            >
              {TIME_SLOTS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleAdd}
            className="flex items-center gap-1 px-4 py-2 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700 transition-colors flex-shrink-0"
          >
            <Plus className="w-4 h-4" /> 添加
          </button>
        </div>

        {formError && (
          <p className="text-xs text-red-500 flex items-center gap-1">
            <X className="w-3 h-3" /> {formError}
          </p>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">
          当前可用时段（{availabilities.length} 个）
        </h3>

        {availabilities.length === 0 ? (
          <div className="text-center py-10">
            <Clock className="w-10 h-10 text-gray-200 mx-auto mb-2" />
            <p className="text-sm text-gray-400">还未设置可用时段</p>
            <p className="text-xs text-gray-300 mt-1">添加时段后学生即可预约</p>
          </div>
        ) : (
          <div className="space-y-3">
            {[0, 1, 2, 3, 4, 5, 6].map((day) => {
              const slots = grouped[day]
              if (!slots || slots.length === 0) return null
              return (
                <div key={day}>
                  <p className="text-xs font-semibold text-gray-500 mb-1.5">
                    {DAY_LABELS[day]}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {slots.map((slot, idx) => (
                      <div
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 rounded-lg text-sm text-brand-700 group"
                      >
                        <Clock className="w-3.5 h-3.5 text-brand-400" />
                        <span className="font-mono text-xs">
                          {slot.start_time?.slice(0, 5)} - {slot.end_time?.slice(0, 5)}
                        </span>
                        <button
                          onClick={() => {
                            const index = availabilities.findIndex(
                              (a) => a.day_of_week === day && a.start_time === slot.start_time
                            )
                            handleRemove(index)
                          }}
                          className="ml-1 text-brand-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {availabilities.length > 0 && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 w-full mt-5 bg-brand-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 transition-all"
          >
            <Save className="w-4 h-4" />
            {saving ? '保存中...' : '保存时段设置'}
          </button>
        )}
      </div>
    </div>
  )
}