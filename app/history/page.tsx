'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Store } from '@/lib/types'

type HistoryEntry = {
  snapshot_date: string
  review_count: number
  avg_rating: number
}

function HistoryForm() {
  const searchParams = useSearchParams()
  const initialStoreId = searchParams.get('store_id')

  const [stores, setStores] = useState<Store[]>([])
  const [selectedStoreId, setSelectedStoreId] = useState<string>(initialStoreId ?? '')
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth()) // 先月デフォルト
  const [reviewCount, setReviewCount] = useState('')
  const [avgRating, setAvgRating] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    fetch('/api/stores').then((r) => r.json()).then((data) => {
      setStores(data)
      if (!initialStoreId && data.length > 0) setSelectedStoreId(String(data[0].id))
    })
  }, [initialStoreId])

  useEffect(() => {
    if (!selectedStoreId) return
    setHistoryLoading(true)
    fetch(`/api/history?store_id=${selectedStoreId}`)
      .then((r) => r.json())
      .then((data) => setHistory(data.data || []))
      .finally(() => setHistoryLoading(false))
  }, [selectedStoreId])

  const selectedStore = stores.find((s) => String(s.id) === selectedStoreId)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedStoreId || !reviewCount) return
    setSaving(true)
    setMessage(null)

    const res = await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        store_id: Number(selectedStoreId),
        year,
        month,
        review_count: Number(reviewCount),
        avg_rating: avgRating ? Number(avgRating) : 0,
      }),
    })

    const data = await res.json()
    if (res.ok) {
      setMessage({ type: 'success', text: `${year}年${month}月のデータを保存しました（${data.snapshot_date}）` })
      setReviewCount('')
      setAvgRating('')
      // 履歴を再取得
      fetch(`/api/history?store_id=${selectedStoreId}`)
        .then((r) => r.json())
        .then((d) => setHistory(d.data || []))
    } else {
      setMessage({ type: 'error', text: data.error || '保存に失敗しました' })
    }
    setSaving(false)
  }

  // 年の選択肢（過去3年）
  const currentYear = new Date().getFullYear()
  const years = [currentYear - 2, currentYear - 1, currentYear]

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">過去データ入力</h1>
        <a href="/store-detail" className="text-sm text-blue-500 hover:underline">
          ← 店舗別ダッシュボードへ
        </a>
      </div>

      <p className="text-sm text-gray-500">
        Google Places APIで取得できない過去の口コミ数・評価を手動で入力します。
        月末時点のデータを入力してください。
      </p>

      {/* 入力フォーム */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">データ入力</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 店舗選択 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">店舗</label>
            <select
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
              required
            >
              <option value="">店舗を選択してください</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.store_name}
                </option>
              ))}
            </select>
          </div>

          {/* 年月 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">年</label>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                {years.map((y) => (
                  <option key={y} value={y}>{y}年</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">月</label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>{m}月</option>
                ))}
              </select>
            </div>
          </div>

          {/* 口コミ数 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              口コミ数（月末時点）<span className="text-red-400 ml-1">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={reviewCount}
              onChange={(e) => setReviewCount(e.target.value)}
              placeholder="例: 142"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
              required
            />
          </div>

          {/* 平均評価 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              平均評価（月末時点）
              <span className="text-gray-400 text-xs ml-2">任意</span>
            </label>
            <input
              type="number"
              min="1"
              max="5"
              step="0.01"
              value={avgRating}
              onChange={(e) => setAvgRating(e.target.value)}
              placeholder="例: 4.32"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>

          {message && (
            <div
              className={`rounded-lg px-4 py-3 text-sm ${
                message.type === 'success'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {message.type === 'success' ? '✅ ' : '⚠️ '}{message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !selectedStoreId || !reviewCount}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-medium py-2.5 px-4 rounded-lg transition-colors text-sm"
          >
            {saving ? '保存中...' : '保存する'}
          </button>
        </form>
      </div>

      {/* 登録済みデータ一覧 */}
      {selectedStore && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">
              {selectedStore.store_name} の登録データ
            </h2>
          </div>
          {historyLoading ? (
            <div className="p-6 text-center text-gray-400 text-sm">読み込み中...</div>
          ) : history.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">データがありません</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
                  <th className="text-left px-6 py-3 font-medium">日付</th>
                  <th className="text-right px-4 py-3 font-medium">口コミ数</th>
                  <th className="text-right px-6 py-3 font-medium">平均評価</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {history.map((h) => (
                  <tr key={h.snapshot_date} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-gray-700">{h.snapshot_date}</td>
                    <td className="px-4 py-3 text-right text-gray-700">{h.review_count.toLocaleString()}</td>
                    <td className="px-6 py-3 text-right text-yellow-500">
                      {h.avg_rating > 0 ? h.avg_rating.toFixed(2) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<div className="text-center py-16 text-gray-400">読み込み中...</div>}>
      <HistoryForm />
    </Suspense>
  )
}
