import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { Send } from 'lucide-react'

export default function Messages() {
  const { profile, isStudent } = useAuth()
  const [contacts, setContacts] = useState([])
  const [selectedContact, setSelectedContact] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loadingContacts, setLoadingContacts] = useState(true)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    async function fetchContacts() {
      const { data } = isStudent
        ? await supabase
            .from('subscriptions')
            .select('tutor_id, profiles!tutor_id(nickname)')
            .eq('student_id', profile.id)
            .eq('status', 'active')
        : await supabase
            .from('subscriptions')
            .select('student_id, profiles!student_id(nickname)')
            .eq('tutor_id', profile.id)
            .eq('status', 'active')

      const uniqueContacts = []
      const seen = new Set()
      for (const item of data || []) {
        const contactId = isStudent ? item.tutor_id : item.student_id
        if (!seen.has(contactId)) {
          seen.add(contactId)
          uniqueContacts.push({
            id: contactId,
            nickname: item.profiles?.nickname || '用户',
          })
        }
      }
      setContacts(uniqueContacts)
      setLoadingContacts(false)
    }
    fetchContacts()
  }, [profile, isStudent])

  useEffect(() => {
    if (!selectedContact) return

    async function fetchMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${profile.id},receiver_id.eq.${profile.id}`)
        .order('created_at', { ascending: true })

      const relevant = (data || []).filter(
        (m) =>
          (m.sender_id === profile.id && m.receiver_id === selectedContact.id) ||
          (m.sender_id === selectedContact.id && m.receiver_id === profile.id)
      )
      setMessages(relevant)
    }

    fetchMessages()

    const channel = supabase
      .channel('messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new
          if (
            (msg.sender_id === profile.id && msg.receiver_id === selectedContact.id) ||
            (msg.sender_id === selectedContact.id && msg.receiver_id === profile.id)
          ) {
            setMessages((prev) => [...prev, msg])
          }
        }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [selectedContact, profile])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend(e) {
    e.preventDefault()
    if (!newMessage.trim() || !selectedContact) return

    const { error } = await supabase.from('messages').insert({
      sender_id: profile.id,
      receiver_id: selectedContact.id,
      content: newMessage.trim(),
    })

    if (error) {
      toast.error('发送失败')
    } else {
      setNewMessage('')
    }
  }

  return (
    <div className="flex gap-4 h-[calc(100vh-8rem)]">
      <div className="w-32 lg:w-48 flex-shrink-0 bg-white rounded-xl border border-gray-100 overflow-y-auto">
        <div className="p-3 border-b border-gray-50">
          <h3 className="text-xs font-semibold text-gray-500">联系人</h3>
        </div>
        {loadingContacts ? (
          <div className="flex justify-center py-8">
            <div className="w-5 h-5 border-2 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
          </div>
        ) : contacts.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-8 px-2">暂无联系人</p>
        ) : (
          contacts.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedContact(c)}
              className={`w-full text-left px-3 py-2.5 text-sm transition-colors ${
                selectedContact?.id === c.id
                  ? 'bg-brand-50 text-brand-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {c.nickname}
            </button>
          ))
        )}
      </div>

      <div className="flex-1 bg-white rounded-xl border border-gray-100 flex flex-col">
        {!selectedContact ? (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
            选择一个联系人开始对话
          </div>
        ) : (
          <>
            <div className="p-3 border-b border-gray-100">
              <p className="text-sm font-semibold text-gray-900">{selectedContact.nickname}</p>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender_id === profile.id ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                      msg.sender_id === profile.id
                        ? 'bg-brand-600 text-white rounded-br-md'
                        : 'bg-gray-100 text-gray-800 rounded-bl-md'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-gray-100 flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="输入消息..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                className="px-3 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}