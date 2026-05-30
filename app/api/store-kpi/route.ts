import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const storeId = searchParams.get('store_id')

  if (!storeId) {
    return NextResponse.json({ error: 'store_id is required' }, { status: 400 })
  }

  const db = supabaseAdmin()

  // 直近13ヶ月分の年月リストを生成
  const months: { year: number; month: number; label: string }[] = []
  const now = new Date()
  for (let i = 12; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`,
    })
  }

  // 店舗情報
  const { data: store, error: storeError } = await db
    .from('stores')
    .select('*')
    .eq('id', storeId)
    .single()

  if (storeError || !store) {
    return NextResponse.json({ error: '店舗が見つかりません' }, { status: 404 })
  }

  // 13ヶ月分のスナップショット（各月末に近い最新値を取得）
  const startDate = `${months[0].year}-${String(months[0].month).padStart(2, '0')}-01`
  const { data: snapshots } = await db
    .from('review_snapshots')
    .select('snapshot_date, review_count, avg_rating')
    .eq('store_id', storeId)
    .gte('snapshot_date', startDate)
    .order('snapshot_date', { ascending: true })

  // 13ヶ月分のFLARO来客データ
  const { data: flaroList } = await db
    .from('monthly_flaro_data')
    .select('year, month, customer_count')
    .eq('store_id', storeId)
    .gte('year', months[0].year)
    .order('year', { ascending: true })
    .order('month', { ascending: true })

  // 月ごとのKPIを計算
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  const monthlyKpis = months.map((m, idx) => {
    const isPastMonth = m.year < currentYear || (m.year === currentYear && m.month < currentMonth)

    const monthStart = `${m.year}-${String(m.month).padStart(2, '0')}-01`
    const nextMonth = m.month === 12 ? 1 : m.month + 1
    const nextYear = m.month === 12 ? m.year + 1 : m.year
    const monthEnd = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`

    // その月のスナップショット
    const monthSnaps = (snapshots || []).filter(
      (s) => s.snapshot_date >= monthStart && s.snapshot_date < monthEnd
    )

    // 月末値（最後のスナップショット）
    const lastSnap = monthSnaps[monthSnaps.length - 1] ?? null
    // 月初値（最初のスナップショット）
    const firstSnap = monthSnaps[0] ?? null

    // 月間獲得数
    let gain: number | null
    if (isPastMonth && idx > 0) {
      // 過去月: 前月末 → 当月末の差分
      const prevM = months[idx - 1]
      const prevMonthStart = `${prevM.year}-${String(prevM.month).padStart(2, '0')}-01`
      const prevMonthSnaps = (snapshots || []).filter(
        (s) => s.snapshot_date >= prevMonthStart && s.snapshot_date < monthStart
      )
      const prevLastSnap = prevMonthSnaps[prevMonthSnaps.length - 1] ?? null
      gain = lastSnap && prevLastSnap ? lastSnap.review_count - prevLastSnap.review_count : null
    } else {
      // 当月（今後）: 月内スナップショットの差分（既存ロジック）
      gain =
        firstSnap && lastSnap && lastSnap !== firstSnap
          ? lastSnap.review_count - firstSnap.review_count
          : lastSnap
          ? 0
          : null
    }

    // 来客数
    const flaro = (flaroList || []).find((f) => f.year === m.year && f.month === m.month)
    const customerCount = flaro?.customer_count ?? null

    // 獲得率（2桁表示・0.01%未満は非表示）
    const conversionRateRaw =
      customerCount && customerCount > 0 && gain !== null && gain > 0
        ? Math.round((gain / customerCount) * 10000) / 100
        : null
    const conversionRate = conversionRateRaw !== null && conversionRateRaw >= 0.01 ? conversionRateRaw : null

    return {
      label: m.label,
      year: m.year,
      month: m.month,
      review_count: lastSnap?.review_count ?? null,
      avg_rating: lastSnap ? Math.round(lastSnap.avg_rating * 100) / 100 : null,
      gain,
      customer_count: customerCount,
      conversion_rate: conversionRate,
    }
  })

  return NextResponse.json({ store, monthlyKpis })
}
