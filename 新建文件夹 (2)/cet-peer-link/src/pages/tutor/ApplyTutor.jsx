import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import TranscriptUploader from '../../components/TranscriptUploader'
import { GraduationCap, ShieldAlert, Loader2, CheckCircle2, AlertCircle, ArrowLeft, ChevronDown } from 'lucide-react'

const CET_OPTIONS = [
  { value: 'CET-4', label: 'CET-4（大学英语四级）' },
  { value: 'CET-6', label: 'CET-6（大学英语六级）' },
]

export default function ApplyTutor() {
  const navigate = useNavigate()
  const { profile, refreshProfile } = useAuth()

  const [existingApp, setExistingApp] = useState(null)
  const [appLoading, setAppLoading] = useState(true)

  const [realName, setRealName] = useState(profile?.real_name || '')
  const [university, setUniversity] = useState(profile?.university || '')
  const [cetType, setCetType] = useState('CET-6')
  const [cetScore, setCetScore] = useState('')
  const [transcriptFile, setTranscriptFile] = useState(null)

  const [scoreTouched, setScoreTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [uploadingPreview, setUploadingPreview] = useState(false)

  useEffect(() => {
    async function checkExisting() {
      const { data } = await supabase
        .from('tutor_applications')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      setExistingApp(data)
      setAppLoading(false)
    }
    if (profile?.id) checkExisting()
  }, [profile])

  const scoreNum = parseInt(cetScore) || 0
  const scoreValid = scoreNum >= 590
  const scoreError = scoreTouched && cetScore && !scoreValid
  const formValid =
    realName.trim() && university.trim() && cetScore && scoreValid && transcriptFile

  async function handleSubmit(e) {
    e.preventDefault()
    setScoreTouched(true)

    if (!realName.trim()) {
      toast.error('请输入真实姓名')
      return
    }
    if (!university.trim()) {
      toast.error('请输入就读高校')
      return
    }
    if (!cetScore || scoreNum < 590) {
      toast.error('分数未达到590分准入门槛')
      return
    }
    if (!transcriptFile) {
      toast.error('请上传成绩单证明')
      return
    }

    setSubmitting(true)
    setUploadingPreview(true)

    const fileExt = transcriptFile.name.split('.').pop()
    const filePath = `transcripts/${profile.id}/${Date.now()}.${fileExt}`
    const { error: uploadError } = await supabase.storage
      .from('cet-transcripts')
      .upload(filePath, transcriptFile)

    if (uploadError) {
      setSubmitting(false)
      setUploadingPreview(false)
      toast.error('成绩单上传失败，请重试')
      return
    }

    const { data: urlData } = supabase.storage
      .from('cet-transcripts')
      .getPublicUrl(filePath)

    setUploadingPreview(false)

    const { error: insertError } = await supabase.from('tutor_applications').insert({
      user_id: profile.id,
      real_name: realName.trim(),
      university: university.trim(),
      cet_type: cetType,
      cet_score: scoreNum,
      cet_transcript_url: urlData.publicUrl,
    })

    if (insertError) {
      setSubmitting(false)
      toast.error('提交失败，请重试')
      return
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({ role: 'pending_tutor', real_name: realName.trim(), university: university.trim() })
      .eq('id', profile.id)

    setSubmitting(false)

    if (profileError) {
      toast.error('状态更新失败')
    } else {
      toast.success('申请已提交，请等待审核')
      await refreshProfile()
      navigate('/student', { replace: true })
    }
  }

  if (appLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    )
  }

  if (existingApp && existingApp.status === 'pending') {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-yellow-50 flex items-center justify-center mx-auto mb-4">
            <Loader2 className="w-8 h-8 text-yellow-500 animate-spin" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">审核进行中</h2>
          <p className="text-sm text-gray-500 mb-4">
            你的导师申请正在审核中，预计 1-3 个工作日内完成。
          </p>
          <div className="bg-gray-50 rounded-xl p-4 text-left space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">考试类型</span>
              <span className="text-gray-700 font-medium">{existingApp.cet_type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">考试分数</span>
              <span className="text-gray-700 font-medium">{existingApp.cet_score} 分</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">提交时间</span>
              <span className="text-gray-700 font-medium">
                {new Date(existingApp.created_at).toLocaleDateString('zh-CN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">审核状态</span>
              <span className="text-yellow-600 font-medium">等待审核</span>
            </div>
          </div>
          <button
            onClick={() => navigate('/student')}
            className="mt-6 px-6 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            返回首页
          </button>
        </div>
      </div>
    )
  }

  if (existingApp && existingApp.status === 'approved') {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">审核已通过</h2>
          <p className="text-sm text-gray-500 mb-4">
            你已成为认证导师，可以在导师端管理学生和发布教学信息。
          </p>
          <button
            onClick={() => navigate('/tutor')}
            className="px-6 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-700 transition-colors"
          >
            进入导师端
          </button>
        </div>
      </div>
    )
  }

  if (existingApp && existingApp.status === 'rejected' && profile?.role !== 'pending_tutor') {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">申请未通过</h2>
          <p className="text-sm text-gray-500 mb-2">你上次的导师申请未通过审核。</p>
          {existingApp.review_notes && (
            <p className="text-xs text-gray-400 bg-gray-50 rounded-lg p-3 mb-4">
              审核意见：{existingApp.review_notes}
            </p>
          )}
          <button
            onClick={() => setExistingApp(null)}
            className="px-6 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-700 transition-colors"
          >
            重新申请
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto space-y-6 pb-10">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> 返回
      </button>

      <div>
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-brand-600" />
          申请成为持证导师
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          填写以下信息并上传成绩证明，通过审核后即可开启教学。
        </p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <p className="font-semibold">导师准入门槛</p>
          <p className="text-amber-700 mt-0.5">
            申请者需提供 CET-4 或 CET-6 成绩单，且考试分数需 ≥ 590 分。
            审核通过后，你将成为持证导师，可自主定价（¥50 - ¥100/月）开展 1 对 1 教学。
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5 shadow-sm">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            真实姓名 <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={realName}
            onChange={(e) => setRealName(e.target.value)}
            placeholder="请输入身份证上的真实姓名"
            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            就读高校 <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={university}
            onChange={(e) => setUniversity(e.target.value)}
            placeholder="请输入学校全称"
            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-shadow"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            CET 考试类型 <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <select
              value={cetType}
              onChange={(e) => setCetType(e.target.value)}
              className="w-full appearance-none px-3 py-2.5 pr-10 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent bg-white cursor-pointer"
            >
              {CET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            考试分数 <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <input
              type="number"
              value={cetScore}
              onChange={(e) => { setCetScore(e.target.value); setScoreTouched(true) }}
              onBlur={() => setScoreTouched(true)}
              placeholder="例：620"
              min={0}
              max={710}
              className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none transition-all pr-14 ${
                scoreError
                  ? 'border-red-300 focus:ring-2 focus:ring-red-400'
                  : cetScore && scoreValid
                  ? 'border-green-300 focus:ring-2 focus:ring-green-400'
                  : 'border-gray-200 focus:ring-2 focus:ring-brand-500'
              }`}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
              / 710
            </span>
          </div>
          {scoreError && (
            <p className="flex items-center gap-1 mt-1.5 text-xs text-red-500 font-medium">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              分数未达到590分准入门槛
            </p>
          )}
          {cetScore && scoreValid && (
            <p className="flex items-center gap-1 mt-1.5 text-xs text-green-600 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
              分数达标，符合申请条件
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            成绩单证明 <span className="text-red-400">*</span>
          </label>
          <TranscriptUploader file={transcriptFile} onFileChange={setTranscriptFile} />
        </div>

        <button
          type="submit"
          disabled={submitting || !formValid}
          className="w-full flex items-center justify-center gap-2 bg-brand-600 text-white py-3 rounded-xl text-sm font-semibold hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          {uploadingPreview ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              正在上传成绩单...
            </>
          ) : submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              提交中...
            </>
          ) : (
            '提交申请'
          )}
        </button>

        <p className="text-center text-xs text-gray-400">
          提交后将在 1-3 个工作日内完成审核，请耐心等待
        </p>
      </form>
    </div>
  )
}