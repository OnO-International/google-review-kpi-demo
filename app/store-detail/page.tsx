'use client'

import { useEffect, useState } from 'react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { Store } from '@/lib/types'

type MonthlyKpi = {
  label: string
  year: number
  month: number
  review_count: number | null
  avg_rating: number | null
  gain: number | null
  customer_count: number | null
  conversion_rate: number | null
}

type Review = {
  authorName: string
  rating: number
  text: string
  publishTime: string
  relativeTime: string
}

function StatCard({
  title,
  value,
  sub,
  color,
}: {
  title: string
  value: string
  sub?: string
  color: string
}) {
  return (
    <div className={`bg-white rounded-xl p-5 shadow-sm border-l-4 ${color}`}>
      <p className="text-xs text-gray-500 font-medium">{title}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

export default function StoreDetailPage() {
  const [stores, setStores] = useState<Store[]>([])
  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(null)
  const [monthlyKpis, setMonthlyKpis] = useState<MonthlyKpi[]>([])
  const [storeName, setStoreName] = useState('')
  const [loading, setLoading] = useState(false)
  const [storesLoading, setStoresLoading] = useState(true)
  const [reviews, setReviews] = useState<Review[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(false)

  // 店舗一覧取得
  useEffect(() => {
    fetch('/api/stores')
      .then((r) => r.json())
      .then((data) => {
        setStores(data)
        if (data.length > 0) setSelectedStoreId(data[0].id)
      })
      .finally(() => setStoresLoading(false))
  }, [])

  // 選択店舗のKPI取得
  useEffect(() => {
    if (!selectedStoreId) return
    setLoading(true)
    fetch(`/api/store-kpi?store_id=${selectedStoreId}`)
      .then((r) => r.json())
      .then((data) => {
        setMonthlyKpis(data.monthlyKpis || [])
        setStoreName(data.store?.store_name || '')
      })
      .finally(() => setLoading(false))

    // 口コミ取得
    setReviews([])
    setReviewsLoading(true)
    fetch(`/api/store-reviews?store_id=${selectedStoreId}`)
      .then((r) => r.json())
      .then((data) => setReviews(data.reviews || []))
      .finally(() => setReviewsLoading(false))
  }, [selectedStoreId])

  // 各カード用の最新データ（それぞれ有効データのある最新月を使用）
  const latestReview = [...monthlyKpis].reverse().find((k) => k.review_count !== null)
  const latestGain = [...monthlyKpis].reverse().find((k) => k.gain !== null && k.gain > 0)
  const latestConversion = [...monthlyKpis].reverse().find((k) => k.conversion_rate !== null)

  // グラフ用データ（nullを除外して表示）
  const chartData = monthlyKpis.map((k) => ({
    label: k.label,
    口コミ数: k.review_count,
    評価: k.avg_rating,
    月間獲得: k.gain,
    来客数: k.customer_count,
    獲得率: k.conversion_rate,
  }))

  if (storesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-lg animate-pulse">読み込み中...</div>
      </div>
    )
  }

  if (stores.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400 text-lg mb-4">店舗が登録されていません</p>
        <a href="/stores" className="text-blue-500 underline text-sm">
          店舗管理から登録してください
        </a>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ヘッダー */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <h1 className="text-2xl font-bold text-gray-900">店舗別ダッシュボード</h1>
        <div className="flex items-center gap-3">
          <label className="text-sm text-gray-500 font-medium whitespace-nowrap">店舗を選択</label>
          <select
            value={selectedStoreId ?? ''}
            onChange={(e) => setSelectedStoreId(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-800 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-300 min-w-[200px]"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.store_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-400 animate-pulse">データを取得中...</div>
        </div>
      ) : (
        <>
          {/* サマリーカード */}
          {latestReview && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                title="現在の口コミ数"
                value={latestReview.review_count?.toLocaleString() ?? '—'}
                sub="最新データ"
                color="border-blue-400"
              />
              <StatCard
                title="平均評価"
                value={latestReview.avg_rating ? `${latestReview.avg_rating} ★` : '—'}
                sub="最新データ"
                color="border-yellow-400"
              />
              <StatCard
                title="直近の月間獲得"
                value={latestGain ? `+${latestGain.gain}` : '—'}
                sub={latestGain ? `${latestGain.label}` : '口コミ獲得数'}
                color="border-green-400"
              />
              <StatCard
                title="獲得率"
                value={latestConversion ? `${latestConversion.conversion_rate}%` : '—'}
                sub={latestConversion ? `${latestConversion.label}` : 'FLAROデータ未登録'}
                color="border-purple-400"
              />
            </div>
          )}

          {/* 口コミ数推移 */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">
              📈 口コミ数の推移（直近13ヶ月）
            </h2>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={chartData} margin={{ left: 0, right: 20, top: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="口コミ数"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* 評価推移 */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">
              ⭐ 平均評価の推移（直近13ヶ月）
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData} margin={{ left: 0, right: 20, top: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[3, 5]} tickFormatter={(v: number) => v.toFixed(1)} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: unknown) => (typeof v === 'number' ? v.toFixed(2) : String(v))} />
                <ReferenceLine y={4} stroke="#FCD34D" strokeDasharray="4 4" label={{ value: '4.0', fontSize: 10, fill: '#9CA3AF' }} />
                <Line
                  type="monotone"
                  dataKey="評価"
                  stroke="#FBBF24"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* 月間獲得数 + 獲得率 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">
                📊 月間口コミ獲得数
              </h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ left: 0, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="月間獲得" fill="#34D399" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">
                👥 口コミ獲得率（%）
              </h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ left: 0, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${v}%`} />
                  <Tooltip formatter={(v: unknown) => (typeof v === 'number' ? `${v}%` : String(v))} />
                  <ReferenceLine y={2} stroke="#F87171" strokeDasharray="4 4" label={{ value: '目標2%', fontSize: 10, fill: '#9CA3AF' }} />
                  <Bar dataKey="獲得率" fill="#A78BFA" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 月別データテーブル */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">月別 KPI詳細</h2>
              <a
                href={`/history?store_id=${selectedStoreId}`}
                className="text-xs text-blue-500 hover:underline"
              >
                + 過去データを入力
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
                    <th className="text-left px-6 py-3 font-medium">月</th>
                    <th className="text-right px-4 py-3 font-medium">口コミ数</th>
                    <th className="text-right px-4 py-3 font-medium">平均評価</th>
                    <th className="text-right px-4 py-3 font-medium">月間獲得</th>
                    <th className="text-right px-4 py-3 font-medium">来客数</th>
                    <th className="text-right px-6 py-3 font-medium">獲得率</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {[...monthlyKpis].reverse().map((k) => (
                    <tr key={k.label} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3 font-medium text-gray-800">{k.label}</td>
                      <td className="px-4 py-3 text-right text-gray-700">
                        {k.review_count !== null ? k.review_count.toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-yellow-500 font-medium">
                        {k.avg_rating !== null ? k.avg_rating.toFixed(2) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {k.gain !== null && k.gain > 0 ? (
                          <span className="text-green-600 font-semibold">+{k.gain}</span>
                        ) : k.gain === 0 ? (
                          <span className="text-gray-400">0</span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500">
                        {k.customer_count !== null ? k.customer_count.toLocaleString() : '—'}
                      </td>
                      <td className="px-6 py-3 text-right">
                        {k.conversion_rate !== null ? (
                          <span
                            className={`font-semibold ${
                              k.conversion_rate >= 2
                                ? 'text-green-600'
                                : k.conversion_rate >= 1
                                ? 'text-yellow-600'
                                : 'text-red-500'
                            }`}
                          >
                            {k.conversion_rate}%
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 最新口コミ */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-700">最新の口コミ（最大5件）</h2>
            </div>
            {reviewsLoading ? (
              <div className="px-6 py-8 text-center text-gray-400 text-sm animate-pulse">口コミを取得中...</div>
            ) : reviews.length === 0 ? (
              <div className="px-6 py-8 text-center text-gray-400 text-sm">口コミが見つかりません</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {reviews.map((r, i) => (
                  <div key={i} className="px-6 py-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm text-gray-800">{r.authorName}</span>
                      <span className="text-xs text-gray-400">{r.relativeTime}</span>
                    </div>
                    <div className="text-yellow-400 text-sm mb-2">
                      {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                    </div>
                    {r.text ? (
                      <p className="text-sm text-gray-600 leading-relaxed">{r.text}</p>
                    ) : (
                      <p className="text-sm text-gray-300 italic">テキストなし</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
