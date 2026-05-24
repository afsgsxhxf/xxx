import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <p className="text-6xl font-extrabold text-gray-200 mb-4">404</p>
        <p className="text-lg font-semibold text-gray-600 mb-2">页面未找到</p>
        <p className="text-sm text-gray-400 mb-6">你访问的页面不存在或已被移除</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-700 transition-colors"
        >
          <Home className="w-4 h-4" /> 返回首页
        </Link>
      </div>
    </div>
  )
}