import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { ArrowLeft, Calendar, Clock, Video } from 'lucide-react'

export default function SessionDetail() {
  const { sessionId } = useParams()
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSession() {
      const { data } = await supabase
        .from('sessions')
        .select('*, profiles!tutor_id(nickname, avatar_url)')
        .eq('id', sessionId)
        .single()
      setSession(data)
      setLoading(false)
    }
    fetchSession()
  }, [sessionId])

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    )
  }

  if (!session) {
    return <div className="text-center py-16 text-gray-400">会话不存在</div>
  }

  return (
    <div className="space-y-4">
      <Link to="/student/subscriptions" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft className="w-4 h-4" /> 返回
      </Link>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-bold">
            {session.profiles?.nickname?.[0]}
          </div>
          <div>
            <p className="font-semibold text-gray-900">{session.profiles?.nickname}</p>
            <p className="text-xs text-gray-400">导师</p>
          </div>
        </div>

        <div className="space-y-2 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            {new Date(session.scheduled_at).toLocaleString('zh-CN')}
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" />
            {session.duration_minutes} 分钟
          </div>
        </div>

        {session.status === 'scheduled' && session.meeting_link && (
          <a
            href={session.meeting_link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors"
          >
            <Video className="w-4 h-4" /> 加入会议
          </a>
        )}
      </div>
    </div>
  )
}