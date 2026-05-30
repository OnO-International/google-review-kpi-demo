'use client'

import { useState, useRef } from 'react'

type UploadResult = {
  filename: string
  store: string
  status: 'success' | 'error' | 'skip'
  message?: string
}

export default function UploadPage() {
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [results, setResults] = useState<UploadResult[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files))
      setResults([])
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const dropped = Array.from(e.dataTransfer.files).filter(
      (f) => f.name.endsWith('.csv') || f.type === 'text/csv'
    )
    setFiles(dropped)
    setResults([])
  }

  const handleUpload = async () => {
    if (files.length === 0) return
    setUploading(true)
    setResults([])

    const formData = new FormData()
    files.forEach((f) => formData.append('files', f))

    try {
      const r = await fetch('/api/upload-csv', { method: 'POST', body: formData })
      const data = await r.json()
      if (data.error) throw new Error(data.error)
      setResults(data.results)
    } catch (e: unknown) {
      alert('アップロードに失敗しました: ' + (e as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const successCount = results.filter((r) => r.status === 'success').length
  const errorCount = results.filter((r) => r.status === 'error').length
  const skipCount = results.filter((r) => r.status === 'skip').length

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">CSVアップロード</h1>
        <p className="text-sm text-gray-500 mt-1">
          FLAROからエクスポートした月次売上管理表CSVをアップロードしてください
        </p>
      </div>

      {/* アップロードエリア */}
      <div
        className="bg-white rounded-xl shadow-sm p-8 border-2 border-dashed border-gray-200 hover:border-blue-300 transition-colors cursor-pointer text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="text-4xl mb-3">📂</div>
        <p className="text-gray-600 font-medium">CSVファイルをここにドロップ</p>
        <p className="text-gray-400 text-sm mt-1">またはクリックしてファイルを選択</p>
        <p className="text-gray-400 text-xs mt-2">22店舗分まとめて選択できます</p>
      </div>

      {/* 選択されたファイル一覧 */}
      {files.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">
            選択中のファイル（{files.length}件）
          </h2>
          <ul className="space-y-1.5 mb-4">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                <span className="text-green-500">📄</span>
                {f.name}
                <span className="text-gray-400 text-xs">
                  ({(f.size / 1024).toFixed(1)} KB)
                </span>
              </li>
            ))}
          </ul>
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="bg-blue-500 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            {uploading ? '処理中...' : `${files.length}件をアップロード`}
          </button>
        </div>
      )}

      {/* 処理結果 */}
      {results.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-4">
            <h2 className="text-sm font-semibold text-gray-700">処理結果</h2>
            {successCount > 0 && (
              <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
                ✅ 成功: {successCount}件
              </span>
            )}
            {skipCount > 0 && (
              <span className="text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded">
                ⚠️ スキップ: {skipCount}件
              </span>
            )}
            {errorCount > 0 && (
              <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded">
                ❌ エラー: {errorCount}件
              </span>
            )}
          </div>
          <div className="divide-y divide-gray-50">
            {results.map((result, i) => (
              <div key={i} className="px-6 py-3 flex items-start gap-3">
                <span className="text-lg shrink-0">
                  {result.status === 'success' ? '✅' : result.status === 'skip' ? '⚠️' : '❌'}
                </span>
                <div>
                  <p className="text-sm font-medium text-gray-800">{result.store}</p>
                  <p className="text-xs text-gray-400">{result.filename}</p>
                  {result.message && (
                    <p
                      className={`text-xs mt-0.5 ${
                        result.status === 'success' ? 'text-green-600' : result.status === 'skip' ? 'text-yellow-600' : 'text-red-500'
                      }`}
                    >
                      {result.message}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 注意事項 */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 text-sm text-blue-700">
        <p className="font-semibold mb-2">📋 使い方</p>
        <ol className="list-decimal list-inside space-y-1 text-blue-600 text-xs">
          <li>FLAROで各店舗の月次売上管理表をCSVエクスポート（月末が目安）</li>
          <li>22店舗分のCSVファイルをまとめて選択してアップロード</li>
          <li>「スキップ」と表示された店舗は「店舗管理」から先に登録してください</li>
        </ol>
      </div>
    </div>
  )
}
