'use client'

import { useEffect, useState } from 'react'
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts'
import { StoreKpi, DashboardSummary } from '@/lib/types'

function KpiCard({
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
    <div className={`bg-white rounded-xl p-4 shadow-sm border-l-4 ${color}`}>
      <p className="text-xs text-gray-500 font-medium">{title}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <span className="text-yellow-400 text-sm">
      {'★'.repeat(Math.floor(rating))}
      {'☆'.repeat(5 - Math.floor(rating))}
      <span className="text-gray-600 ml-1 text-xs">{rating.toFixed(1)}</span>
    </span>
  )
}

export default function Dashboard() {
  const [kpis, setKpis] = useState<StoreKpi[]>([])
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/kpi')
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error)
        setKpis(data.kpis)
        setSummary(data.summary)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-lg animate-pulse">読み込み中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-600">
        ⚠️ エラーが発生しました: {error}
      </div>
    )
  }

  if (kpis.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400 text-lg mb-4">まだデータがありません</p>
        <p className="text-gray-400 text-sm">
          <a href="/stores" className="text-blue-500 underline">店舗管理</a>から店舗を登録してください
        </p>
      </div>
    )
  }

  const shortName = (k: StoreKpi) => {
    const name = k.display_name || k.store_name
    return name.length > 12 ? name.slice(0, 12) + '…' : name
  }

  const ratingChartData = [...kpis]
    .filter((k) => k.avg_rating > 0)
    .sort((a, b) => b.avg_rating - a.avg_rating)
    .map((k) => ({ name: shortName(k), 評価: k.avg_rating }))

  const featuredLabel = `${summary?.featured_month ?? '?'}月`
  const compLabel = `${summary?.comp_month ?? '?'}月`

  const gainChartData = [...kpis]
    .sort((a, b) => b.this_month_gain - a.this_month_gain)
    .map((k) => ({
      name: shortName(k),
      [featuredLabel]: k.this_month_gain,
      [compLabel]: k.last_month_gain,
    }))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">ダッシュボード</h1>
        <div className="text-xs text-gray-400">
          {summary?.last_updated ? `更新: ${summary.last_updated}` : '未取得'}
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard
            title={`${summary.featured_month}月 口コミ獲得数`}
            value={`+${summary.this_month_total_gain}`}
            sub={`${summary.stores_with_place_id}/${summary.total_stores}店舗`}
            color="border-blue-400"
          />
          <KpiCard
            title="平均評価"
            value={`${summary.avg_rating} ★`}
            sub="全店舗平均"
            color="border-yellow-400"
          />
          <KpiCard
            title={`${summary.current_month}月 口コミ獲得数`}
            value={summary.current_month_total_gain >= 0 ? `+${summary.current_month_total_gain}` : `${summary.current_month_total_gain}`}
            sub={(() => {
              const diff = summary.current_month_total_gain - summary.this_month_total_gain
              return diff >= 0
                ? `先月比 +${diff} 🔥`
                : `先月比 ${diff}`
            })()}
            color="border-green-400"
          />
          <KpiCard
            title="平均獲得率"
            value={summary.avg_conversion_rate !== null ? `${summary.avg_conversion_rate}%` : '—'}
            sub="口コミ数÷来客数"
            color="border-purple-400"
          />
        </div>
      )}

      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">
          {featuredLabel} vs {compLabel} 口コミ獲得数（全店舗）
        </h2>
        <ResponsiveContainer width="100%" height={Math.max(300, gainChartData.length * 32)}>
          <BarChart data={gainChartData} layout="vertical" margin={{ left: 0, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey={featuredLabel} fill="#34D399" radius={[0, 4, 4, 0]} />
            <Bar dataKey={compLabel} fill="#93C5FD" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">店舗別 評価点数</h2>
        <ResponsiveContainer width="100%" height={Math.max(300, ratingChartData.length * 32)}>
          <BarChart data={ratingChartData} layout="vertical" margin={{ left: 0, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" domain={[3.5, 5]} tickFormatter={(v: number) => v.toFixed(1)} />
            <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: unknown) => typeof v === 'number' ? v.toFixed(2) : String(v)} />
            <Bar dataKey="評価" fill="#FBBF24" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-700">店舗別 KPI一覧</h2>
        </div>

        {/* スマホ: カード形式 */}
        <div className="md:hidden divide-y divide-gray-50">
          {kpis.map((kpi) => (
            <div key={kpi.store_id} className="px-4 py-3">
              {/* 店舗名 */}
              <div className="mb-2">
                <span className="font-medium text-gray-900 text-sm">
                  {kpi.display_name || kpi.store_name}
                  {!kpi.google_place_id && (
                    <span className="ml-2 text-xs text-orange-400 bg-orange-50 px-1.5 py-0.5 rounded">未設定</span>
                  )}
                </span>
              </div>
              {/* 4項目グリッド */}
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div>
                  <span className="block text-gray-400">口コミ数</span>
                  <span className="text-gray-700 font-medium">
                    {kpi.current_review_count > 0 ? kpi.current_review_count.toLocaleString() : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-gray-400">評価</span>
                  <span className="text-yellow-500 font-medium">
                    {kpi.avg_rating > 0 ? `${kpi.avg_rating}★` : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-gray-400">先月獲得</span>
                  <span className={kpi.this_month_gain > 0 ? 'text-green-600 font-semibold' : 'text-gray-400'}>
                    {kpi.this_month_gain > 0 ? `+${kpi.this_month_gain}` : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-gray-400">獲得率</span>
                  {kpi.conversion_rate !== null ? (
                    <span className={`font-semibold ${kpi.conversion_rate >= 2 ? 'text-green-600' : kpi.conversion_rate >= 1 ? 'text-yellow-600' : 'text-red-500'}`}>
                      {kpi.conversion_rate}%
                    </span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* PC: テーブル形式 */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
                <th className="text-left px-6 py-3 font-medium">店舗名</th>
                <th className="text-right px-4 py-3 font-medium">口コミ数</th>
                <th className="text-center px-4 py-3 font-medium">評価</th>
                <th className="text-right px-4 py-3 font-medium">今月獲得</th>
                <th className="text-right px-4 py-3 font-medium">先月獲得</th>
                <th className="text-right px-4 py-3 font-medium">来客数</th>
                <th className="text-right px-6 py-3 font-medium">獲得率</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {kpis.map((kpi) => (
                <tr key={kpi.store_id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">
                    {kpi.display_name || kpi.store_name}
                    {kpi.display_name && (
                      <span className="ml-1 text-xs text-gray-400">({kpi.store_name})</span>
                    )}
                    {!kpi.google_place_id && (
                      <span className="ml-2 text-xs text-orange-400 bg-orange-50 px-1.5 py-0.5 rounded">未設定</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right text-gray-700">
                    {kpi.current_review_count > 0 ? kpi.current_review_count.toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {kpi.avg_rating > 0 ? <RatingStars rating={kpi.avg_rating} /> : '—'}
                  </td>
                  <td className="px-4 py-4 text-right">
                    {kpi.this_month_gain > 0 ? (
                      <span className="text-green-600 font-semibold">+{kpi.this_month_gain}</span>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-4 text-right text-gray-500">
                    {kpi.last_month_gain > 0 ? `+${kpi.last_month_gain}` : '—'}
                  </td>
                  <td className="px-4 py-4 text-right text-gray-500">
                    {kpi.customer_count !== null ? kpi.customer_count.toLocaleString() : '—'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {kpi.conversion_rate !== null ? (
                      <span className={`font-semibold ${kpi.conversion_rate >= 2 ? 'text-green-600' : kpi.conversion_rate >= 1 ? 'text-yellow-600' : 'text-red-500'}`}>
                        {kpi.conversion_rate}%
                      </span>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
