import { useState, useRef } from 'react'
import { Upload, X, FileImage, AlertCircle } from 'lucide-react'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_SIZE = 5 * 1024 * 1024

export default function TranscriptUploader({ file, onFileChange }) {
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)

  function validate(file) {
    setError('')
    if (!file) return false
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('仅支持 JPG、PNG、WebP 或 PDF 格式')
      return false
    }
    if (file.size > MAX_SIZE) {
      setError('文件大小不能超过 5MB')
      return false
    }
    return true
  }

  function handleFile(file) {
    if (!validate(file)) return false
    onFileChange(file)
    if (file.type !== 'application/pdf') {
      const url = URL.createObjectURL(file)
      setPreview(url)
    }
    return true
  }

  function handleRemove() {
    onFileChange(null)
    setPreview(null)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  function onDrop(e) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={(e) => {
          const file = e.target.files[0]
          if (file) handleFile(file)
        }}
        className="hidden"
      />

      {file ? (
        <div className="relative rounded-xl border border-gray-200 bg-gray-50 overflow-hidden">
          {preview ? (
            <img src={preview} alt="成绩单预览" className="w-full h-48 object-contain bg-white" />
          ) : (
            <div className="flex items-center gap-3 p-4">
              <FileImage className="w-8 h-8 text-gray-400" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-700 truncate">{file.name}</p>
                <p className="text-xs text-gray-400">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleRemove}
            className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-full shadow-sm hover:bg-white transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex flex-col items-center gap-3 p-8 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
            dragOver
              ? 'border-brand-500 bg-brand-50'
              : 'border-gray-200 hover:border-brand-400 hover:bg-gray-50'
          }`}
        >
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
            dragOver ? 'bg-brand-100 text-brand-600' : 'bg-gray-100 text-gray-400'
          }`}>
            <Upload className="w-6 h-6" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">点击或拖拽上传成绩单</p>
            <p className="text-xs text-gray-400 mt-1">支持 JPG、PNG、WebP、PDF，最大 5MB</p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-1.5 mt-2 text-xs text-red-500">
          <AlertCircle className="w-3.5 h-3.5" />
          {error}
        </div>
      )}
    </div>
  )
}