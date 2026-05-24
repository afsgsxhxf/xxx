import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import {
  Save,
  DollarSign,
  Tag,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Plus,
  X,
} from 'lucide-react'

const PRESET_TAGS = [
  '听力突破',
  '作文批改',
  '阅读理解',
  '翻译技巧',
  '词汇速记',
  '语法精讲',
  '口语陪练',
  '真题解析',
  '考前冲刺',
  '长难句分析',
]

export default function TutorProfile() {
  const { profile } = useAuth()

  const [bio, setBio] = useState('')
  const [monthlyFee, setMonthlyFee] = useState(50)
  const [specialties, setSpecialties] = useState([])
  const [customTag, setCustomTag] = useState('')
  const [saving, setSaving] = useState(false)
  const [feeError, setFeeError] = useState('')
  const [feeTouched, setFeeTouched] = useState(false)

  const tutorEarning = Math.round(monthlyFee * 0.9 * 100) / 100
  const platformFee = Math.round(monthlyFee * 0.1 * 100) / 100
  const isValidFee = monthlyFee >= 50 && monthlyFee <= 100

  useEffect(() => {
    async function fetchProfile() {
      const { data } = await supabase
        .from('tutor_profiles')
        .select('*')
        .eq('user_id', profile.id)
        .single()
      if (data) {
        setBio(data.bio || '')
        setMonthlyFee(Number(data.monthly_fee))
        setSpecialties(data.specialties || [])
      }
    }
    fetchProfile()
  }, [profile])

  function handleFeeChange(value) {
    const num = Number(value)
    if (isNaN(num)) {
      setMonthlyFee('')
      return
    }
    setMonthlyFee(num)
    setFeeTouched(true)
    if (num < 50 || num > 100) {
      setFeeError('月费必须在 ¥50 - ¥100 之间')
    } else {
      setFeeError('')
    }
  }

  function toggleSpecialty(tag) {
    setSpecialties((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  function addCustomTag() {
    const trimmed = customTag.trim()
    if (trimmed && !specialties.includes(trimmed) && specialties.length < 8) {
      setSpecialties((prev) => [...prev, trimmed])
      setCustomTag('')
    }
  }

  function removeSpecialty(tag) {
    setSpecialties((prev) => prev.filter((t) => t !== tag))
  }

  async function handleSave() {
    if (!isValidFee) {
      setFeeTouched(true)
      setFeeError('月费必须在 ¥50 - ¥100 之间')
      toast.error('月费超出允许范围')
      return
    }

    setSaving(true)
    const { error } = await supabase
      .from('tutor_profiles')
      .update({ bio, monthly_fee: monthlyFee, specialties })
      .eq('user_id', profile.id)

    setSaving(false)
    if (error) {
      toast.error('保存失败，请重试')
    } else {
      toast.success('保存成功')
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-5 pb-10">
      <div>
        <h2 className="text-xl font-bold text-gray-900">导师资料设置</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          完善个人资料，吸引更多学生订阅
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
        <section>
          <div className="flex items-center gap-2 mb-3">
            <DollarSign className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-semibold text-gray-900">月费定价</h3>
          </div>

          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-baseline gap-1 mb-3">
              <span className="text-sm text-gray-400">¥</span>
              <input
                type="number"
                value={monthlyFee}
                onChange={(e) => handleFeeChange(e.target.value)}
                onBlur={() => setFeeTouched(true)}
                min={50}
                max={100}
                step={1}
                placeholder="50"
                className={`w-24 px-3 py-2 text-2xl font-bold rounded-lg border outline-none transition-all ${
                  feeTouched && feeError
                    ? 'border-red-300 bg-red-50 text-red-600'
                    : feeTouched && isValidFee
                    ? 'border-green-300 bg-green-50 text-green-600'
                    : 'border-gray-200 bg-white text-gray-900'
                }`}
              />
              <span className="text-sm text-gray-400 ml-1">/ 月</span>
            </div>

            {feeTouched && feeError && (
              <div className="flex items-center gap-1.5 text-xs text-red-600 font-medium mb-2">
                <AlertCircle className="w-3.5 h-3.5" />
                {feeError}
              </div>
            )}

            <div className="flex items-center gap-1.5 mb-2">
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-500 rounded-full transition-all"
                  style={{ width: `${((monthlyFee - 50) / 50) * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-gray-300 font-mono">50-100</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="bg-green-50 rounded-xl p-4 border border-green-100">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-[11px] font-medium text-green-600">您将获得 (90%)</span>
              </div>
              <p className="text-xl font-bold text-green-700">
                ¥{tutorEarning.toFixed(2)}
              </p>
              <p className="text-[10px] text-green-500 mt-0.5">
                {monthlyFee} × 90%
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
              <div className="flex items-center gap-1.5 mb-1">
                <Tag className="w-4 h-4 text-gray-400" />
                <span className="text-[11px] font-medium text-gray-500">平台服务费 (10%)</span>
              </div>
              <p className="text-xl font-bold text-gray-500">
                ¥{platformFee.toFixed(2)}
              </p>
              <p className="text-[10px] text-gray-400 mt-0.5">
                {monthlyFee} × 10%
              </p>
            </div>
          </div>
        </section>

        <div className="border-t border-gray-100" />

        <section>
          <div className="flex items-center gap-2 mb-3">
            <Tag className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-semibold text-gray-900">擅长领域</h3>
            <span className="text-[10px] text-gray-400 ml-auto">
              {specialties.length}/8
            </span>
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            {PRESET_TAGS.map((tag) => {
              const active = specialties.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleSpecialty(tag)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    active
                      ? 'bg-brand-50 border-brand-300 text-brand-700'
                      : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-700'
                  }`}
                >
                  {tag}
                </button>
              )
            })}
          </div>

          {specialties.filter((s) => !PRESET_TAGS.includes(s)).length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {specialties
                .filter((s) => !PRESET_TAGS.includes(s))
                .map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-50 text-purple-600 rounded-lg text-xs font-medium"
                  >
                    {s}
                    <button
                      onClick={() => removeSpecialty(s)}
                      className="hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomTag())}
              placeholder="自定义标签..."
              maxLength={8}
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="button"
              onClick={addCustomTag}
              disabled={!customTag.trim() || specialties.length >= 8}
              className="flex items-center gap-1 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm hover:bg-gray-200 disabled:opacity-40 transition-colors"
            >
              <Plus className="w-4 h-4" /> 添加
            </button>
          </div>
        </section>

        <div className="border-t border-gray-100" />

        <section>
          <div className="flex items-center gap-2 mb-3">
            <HelpCircle className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-semibold text-gray-900">个人介绍</h3>
          </div>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            placeholder="介绍你的教学风格、经验、擅长的 CET 备考策略..."
            maxLength={500}
            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500 resize-none"
          />
          <p className="text-[10px] text-gray-400 mt-1 text-right">{bio.length}/500</p>
        </section>

        <button
          onClick={handleSave}
          disabled={saving || (feeTouched && !isValidFee)}
          className="flex items-center justify-center gap-2 w-full bg-brand-600 text-white py-3 rounded-xl text-sm font-semibold hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <Save className="w-4 h-4" />
          {saving ? '保存中...' : '保存设置'}
        </button>

        {feeTouched && !isValidFee && (
          <p className="text-center text-xs text-red-500 flex items-center justify-center gap-1">
            <AlertCircle className="w-3 h-3" />
            请将月费设置在 ¥50 - ¥100 之间后提交
          </p>
        )}
      </div>
    </div>
  )
}