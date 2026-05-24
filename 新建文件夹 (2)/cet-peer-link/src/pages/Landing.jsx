import { Link } from 'react-router-dom'
import { GraduationCap, Users, Shield, ArrowRight } from 'lucide-react'

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold text-brand-600">CET Peer Link</h1>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-gray-600 hover:text-brand-600">
              登录
            </Link>
            <Link
              to="/register"
              className="text-sm bg-brand-600 text-white px-4 py-2 rounded-lg hover:bg-brand-700 transition-colors"
            >
              注册
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-4 pt-20 pb-16 text-center">
        <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">
          找到最适合你的
          <span className="text-brand-600"> CET 导师</span>
        </h2>
        <p className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto">
          全国高校学霸 1 对 1 辅导，帮助你在四六级考试中取得理想成绩
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/register"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-brand-600 text-white px-8 py-3 rounded-xl text-base font-semibold hover:bg-brand-700 transition-colors"
          >
            立即注册 <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-gray-200 text-gray-700 px-8 py-3 rounded-xl text-base font-semibold hover:bg-gray-50 transition-colors"
          >
            已有账号？登录
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 pb-24">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="text-center p-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 text-brand-600 mb-4">
              <GraduationCap className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">590+ 高分导师</h3>
            <p className="mt-2 text-sm text-gray-500">
              所有导师均通过四级或六级 590 分以上严格审核，确保教学质量
            </p>
          </div>

          <div className="text-center p-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-green-50 text-green-600 mb-4">
              <Users className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">1 对 1 辅导</h3>
            <p className="mt-2 text-sm text-gray-500">
              每位学生专属一位导师，按月付费，随时沟通，学习更高效
            </p>
          </div>

          <div className="text-center p-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 mb-4">
              <Shield className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">透明定价</h3>
            <p className="mt-2 text-sm text-gray-500">
              月费 ¥50–¥100 导师自主定价，平台仅收 10% 服务费，价格透明
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-100 py-8 text-center text-xs text-gray-400">
        © 2026 CET Peer Link. All rights reserved.
      </footer>
    </div>
  )
}