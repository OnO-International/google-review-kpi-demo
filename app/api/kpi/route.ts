import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { StoreKpi, DashboardSummary } from '@/lib/types'

// 5分間キャッシュ（ダッシュボード表示を高速化）
export const revalidate = 300

export async function GET() {
  const db = supabaseAdmin()
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  // ダッシュボードは「先月」をメイン表示とする
  const featuredMonth = month === 1 ? 12 : month - 1
  const featuredYear = month === 1 ? year - 1 : year
  const compMonth = featuredMonth === 1 ? 12 : featuredMonth - 1
  const compYear = featuredMonth === 1 ? featuredYear - 1 : featuredYear

  const currentMonthStart = `${year}-${String(month).padStart(2, '0')}-01`
  const featuredMonthStart = `${featuredYear}-${String(featuredMonth).padStart(2, '0')}-01`
  const compMonthStart = `${compYear}-${String(compMonth).padStart(2, '0')}-01`

  // 過去月の獲得数計算に必要な「先々々月（比較月の前月）」
  const prevCompMonth = compMonth === 1 ? 12 : compMonth - 1
  const prevCompYear = compMonth === 1 ? compYear - 1 : compYear
  const prevCompMonthStart = `${prevCompYear}-${String(prevCompMonth).padStart(2, '0')}-01`

  // 全データを並列で一括取得
  const [storesRes, snapshotsRes, flaroRes, lastUpdatedRes] = await Promise.all([
    db.from('stores').select('*').order('store_code'),
    db.from('review_snapshots')
      .select('store_id, review_count, avg_rating, snapshot_date')
      .gte('snapshot_date', prevCompMonthStart)
      .order('snapshot_date', { ascending: true }),
    db.from('monthly_flaro_data')
      .select('store_id, customer_count')
      .eq('year', featuredYear)
      .eq('month', featuredMonth),
    db.from('review_snapshots')
      .select('snapshot_date')
      .order('snapshot_date', { ascending: false })
      .limit(1)
      .single(),
  ])

  if (storesRes.error) {
    return NextResponse.json({ error: storesRes.error.message }, { status: 500 })
  }

  const stores = storesRes.data ?? []
  const snapshots = snapshotsRes.data ?? []
  const flaroList = flaroRes.data ?? []

  // 店舗ごとにスナップショットを分類
  const snapshotsByStore = new Map<number, typeof snapshots>()
  for (const s of snapshots) {
    if (!snapshotsByStore.has(s.store_id)) snapshotsByStore.set(s.store_id, [])
    snapshotsByStore.get(s.store_id)!.push(s)
  }

  const flaroByStore = new Map<number, number>()
  for (const f of flaroList) {
    flaroByStore.set(f.store_id, f.customer_count)
  }

  const kpis: StoreKpi[] = stores.map((store) => {
    const storeSnaps = snapshotsByStore.get(store.id) ?? []

    // 最新スナップショット（口コミ数・評価表示用）
    const latestSnapshot = storeSnaps[storeSnaps.length - 1] ?? null

    // 今月のスナップショット群
    const currentMonthSnaps = storeSnaps.filter(
      (s) => s.snapshot_date >= currentMonthStart
    )

    // 先月（フィーチャー月）のスナップショット群
    const featuredSnaps = storeSnaps.filter(
      (s) => s.snapshot_date >= featuredMonthStart && s.snapshot_date < currentMonthStart
    )

    // 先々月（比較月）のスナップショット群
    const compSnaps = storeSnaps.filter(
      (s) => s.snapshot_date >= compMonthStart && s.snapshot_date < featuredMonthStart
    )

    // 先々々月（比較月の前月）のスナップショット群（過去月の獲得数計算用）
    const prevCompSnaps = storeSnaps.filter(
      (s) => s.snapshot_date >= prevCompMonthStart && s.snapshot_date < compMonthStart
    )

    const currentReviewCount = latestSnapshot?.review_count ?? 0
    const avgRating = latestSnapshot?.avg_rating ?? 0

    // 今月の獲得数（リアルタイム・当月は既存ロジック）
    let currentMonthGain = 0
    if (currentMonthSnaps.length >= 2) {
      currentMonthGain = Math.max(0,
        currentMonthSnaps[currentMonthSnaps.length - 1].review_count - currentMonthSnaps[0].review_count
      )
    } else if (currentMonthSnaps.length === 1 && featuredSnaps.length >= 1) {
      currentMonthGain = Math.max(0,
        currentMonthSnaps[0].review_count - featuredSnaps[featuredSnaps.length - 1].review_count
      )
    }

    // 先月（過去月）の獲得数: 前月末 → 当月末の差分
    let thisMonthGain = 0
    const featuredLastSnap = featuredSnaps[featuredSnaps.length - 1] ?? null
    const compLastSnap = compSnaps[compSnaps.length - 1] ?? null
    if (featuredLastSnap && compLastSnap) {
      thisMonthGain = Math.max(0, featuredLastSnap.review_count - compLastSnap.review_count)
    }

    // 先々月（過去月）の獲得数: 前月末 → 当月末の差分
    let lastMonthGain = 0
    const prevCompLastSnap = prevCompSnaps[prevCompSnaps.length - 1] ?? null
    if (compLastSnap && prevCompLastSnap) {
      lastMonthGain = Math.max(0, compLastSnap.review_count - prevCompLastSnap.review_count)
    }

    const customerCount = flaroByStore.get(store.id) ?? null
    const conversionRateRaw =
      customerCount && customerCount > 0 && thisMonthGain > 0
        ? Math.round((thisMonthGain / customerCount) * 10000) / 100
        : null
    // 0.01%未満は表示しない（0%表示を防ぐ）
    const conversionRate = conversionRateRaw !== null && conversionRateRaw >= 0.01 ? conversionRateRaw : null

    return {
      store_id: store.id,
      store_name: store.store_name,
      display_name: store.display_name ?? null,
      store_code: store.store_code,
      google_place_id: store.google_place_id,
      current_review_count: currentReviewCount,
      avg_rating: Math.round(avgRating * 10) / 10,
      this_month_gain: thisMonthGain,
      last_month_gain: lastMonthGain,
      current_month_gain: currentMonthGain,
      customer_count: customerCount,
      conversion_rate: conversionRate,
    }
  })

  // サマリー計算
  const storesWithData = kpis.filter((k) => k.current_review_count > 0)
  const totalReviews = kpis.reduce((sum, k) => sum + k.current_review_count, 0)
  const avgRating =
    storesWithData.length > 0
      ? Math.round(
          (storesWithData.reduce((sum, k) => sum + k.avg_rating, 0) / storesWithData.length) * 10
        ) / 10
      : 0
  const thisMonthtotalGain = kpis.reduce((sum, k) => sum + k.this_month_gain, 0)
  const lastMonthtotalGain = kpis.reduce((sum, k) => sum + k.last_month_gain, 0)
  const currentMonthTotalGain = kpis.reduce((sum, k) => sum + k.current_month_gain, 0)

  const storesWithConversion = kpis.filter((k) => k.conversion_rate !== null)
  const avgConversionRate =
    storesWithConversion.length > 0
      ? Math.round(
          (storesWithConversion.reduce((sum, k) => sum + (k.conversion_rate ?? 0), 0) /
            storesWithConversion.length) *
            10
        ) / 10
      : null

  const summary: DashboardSummary = {
    total_reviews: totalReviews,
    avg_rating: avgRating,
    this_month_total_gain: thisMonthtotalGain,
    avg_conversion_rate: avgConversionRate,
    stores_with_place_id: stores.filter((s) => s.google_place_id).length,
    total_stores: stores.length,
    last_updated: lastUpdatedRes.data?.snapshot_date ?? null,
    featured_month: featuredMonth,
    featured_year: featuredYear,
    comp_month: compMonth,
    last_month_total_gain: lastMonthtotalGain,
    current_month: month,
    current_month_total_gain: currentMonthTotalGain,
  }

  return NextResponse.json({ kpis, summary })
}
