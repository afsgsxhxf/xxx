import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { ChevronLeft, ChevronRight, Clock, Loader2, X } from 'lucide-react'

const DAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export default function BookingCalendar({ tutorId, subscriptionId, onClose }) {
  const [availabilities, setAvailabilities] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [booking, setBooking] = useState(false)
  const [notes, setNotes] = useState('')

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const weekStart = useMemo(() => {
    const d = new Date(currentDate)
    d.setDate(d.getDate() - d.getDay())
    return d
  }, [currentDate])

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart)
      d.setDate(d.getDate() + i)
      return d
    })
  }, [weekStart])

  useEffect(() => {
    async function fetch() {
      const { data: av } = await supabase
        .from('availabilities')
        .select('*')
        .eq('tutor_id', tutorId)
        .eq('is_active', true)

      setAvailabilities(av || [])

      const { data: ss } = await supabase
        .from('sessions')
        .select('scheduled_at, availability_id, status')
        .eq('tutor_id', tutorId)
        .neq('status', 'cancelled')

      setSessions(ss || [])
      setLoading(false)
    }
    fetch()
  }, [tutorId])

  function getSlotsForDay(date) {
    const dayOfWeek = date.getDay()
    const dateStr = date.toISOString().split('T')[0]
    const dayAvails = availabilities.filter((a) => a.day_of_week === dayOfWeek)

    return dayAvails.map((av) => {
      const startDateTime = new Date(`${dateStr}T${av.start_time}`)
      const endDateTime = new Date(`${dateStr}T${av.end_time}`)

      const booked = sessions.some((s) => {
        const sDate = new Date(s.scheduled_at)
        return (
          sDate.toISOString().split('T')[0] === dateStr &&
          s.availability_id === av.id
        )
      })

      return { ...av, dateStr, startDateTime, endDateTime, booked }
    })
  }

  function handlePrevWeek() {
    const d = new Date(currentDate)
    d.setDate(d.getDate() - 7)
    setCurrentDate(d)
    setSelectedDate(null)
    setSelectedSlot(null)
  }

  function handleNextWeek() {
    const d = new Date(currentDate)
    d.setDate(d.getDate() + 7)
    setCurrentDate(d)
    setSelectedDate(null)
    setSelectedSlot(null)
  }

  function isPastDate(date) {
    const d = new Date(date)
    d.setHours(23, 59, 59, 999)
    return d < today
  }

  async function handleBook() {
    if (!selectedSlot || !subscriptionId) return
    setBooking(true)

    const { error } = await supabase.from('sessions').insert({
      subscription_id: subscriptionId,
      student_id: (await supabase.auth.getUser()).data.user.id,
      tutor_id: tutorId,
      availability_id: selectedSlot.id,
      scheduled_at: selectedSlot.startDateTime.toISOString(),
      duration_minutes:
        (selectedSlot.endDateTime - selectedSlot.startDateTime) / 60000,
      notes: notes.trim() || null,
    })

    setBooking(false)
    if (error) {
      toast.error('预约失败，请重试')
    } else {
      toast.success('预约成功！')
      setSelectedSlot(null)
      setSelectedDate(null)
      setNotes('')
      if (onClose) onClose()
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-6 h-6 border-2 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    )
  }

  const selectedSlots = selectedDate ? getSlotsForDay(selectedDate) : []

  return (
    <div className="bg-white rounded-2xl border border-gray-100">
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-600" /> 预约课程
        </h3>
        <div className="flex items-center gap-1">
          <button onClick={handlePrevWeek} className="p-1.5 rounded-lg hover:bg-gray-100">
            <ChevronLeft className="w-4 h-4 text-gray-500" />
          </button>
          <span className="text-xs font-medium text-gray-600 min-w-[100px] text-center">
            {weekStart.getMonth() + 1}/{weekStart.getDate()} -{' '}
            {weekDays[6].getMonth() + 1}/{weekDays[6].getDate()}
          </span>
          <button onClick={handleNextWeek} className="p-1.5 rounded-lg hover:bg-gray-100">
            <ChevronRight className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-gray-50">
        {weekDays.map((day, i) => {
          const isPast = isPastDate(day)
          const isSelected =
            selectedDate &&
            day.toISOString().split('T')[0] ===
              selectedDate.toISOString().split('T')[0]
          const hasSlots = getSlotsForDay(day).some((s) => !s.booked)
          const isToday = day.toISOString().split('T')[0] === today.toISOString().split('T')[0]

          return (
            <button
              key={i}
              disabled={isPast || !hasSlots}
              onClick={() => {
                setSelectedDate(day)
                setSelectedSlot(null)
              }}
              className={`py-2.5 flex flex-col items-center text-xs transition-colors ${
                isPast || !hasSlots
                  ? 'text-gray-300 cursor-not-allowed'
                  : isSelected
                  ? 'bg-brand-50 text-brand-700 font-semibold'
                  : 'hover:bg-gray-50 text-gray-600'
              }`}
            >
              <span className="text-[10px]">{DAY_LABELS[i]}</span>
              <span className={`text-sm mt-0.5 ${isToday ? 'text-brand-600 font-bold underline' : ''}`}>
                {day.getDate()}
              </span>
            </button>
          )
        })}
      </div>

      {selectedDate ? (
        <div className="p-4">
          <p className="text-xs text-gray-400 mb-3">
            {selectedDate.getMonth() + 1}月{selectedDate.getDate()}日 可预约时段
          </p>

          {selectedSlots.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">当天无可预约时段</p>
          ) : (
            <div className="space-y-2">
              {selectedSlots.map((slot) => (
                <button
                  key={slot.id}
                  disabled={slot.booked}
                  onClick={() => setSelectedSlot(slot)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm transition-all ${
                    slot.booked
                      ? 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
                      : selectedSlot?.id === slot.id
                      ? 'border-brand-500 bg-brand-50 text-brand-700 font-medium'
                      : 'border-gray-200 text-gray-700 hover:border-brand-300 hover:bg-gray-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                  </span>
                  {slot.booked ? (
                    <span className="text-[10px] text-gray-300">已预约</span>
                  ) : selectedSlot?.id === slot.id ? (
                    <span className="text-[10px] text-brand-600 font-semibold">已选择</span>
                  ) : (
                    <span className="text-[10px] text-gray-400">可预约</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {selectedSlot && (
            <div className="mt-4 space-y-3 pt-4 border-t border-gray-100">
              <div>
                <label className="block text-xs text-gray-500 mb-1">备注（选填）</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="如有特殊需求可在这里说明..."
                  rows={2}
                  maxLength={200}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                />
              </div>
              <button
                onClick={handleBook}
                disabled={booking}
                className="w-full flex items-center justify-center gap-2 bg-brand-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 transition-all"
              >
                {booking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> 预约中...
                  </>
                ) : (
                  <>
                    确认预约 {selectedSlot.start_time.slice(0, 5)}-{selectedSlot.end_time.slice(0, 5)}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="p-8 text-center">
          <Clock className="w-10 h-10 text-gray-200 mx-auto mb-2" />
          <p className="text-sm text-gray-400">请点击上方日期查看可预约时段</p>
        </div>
      )}
    </div>
  )
}