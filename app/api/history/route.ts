import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// 過去の口コミスナップショットを手動登録
export async function POST(request: Request) {
  const db = supabaseAdmin()
  const body = await request.json()
  const { store_id, year, month, review_count, avg_rating } = body

  if (!store_id || !year || !month || review_count === undefined) {
    return NextResponse.json({ error: '必須項目が不足しています' }, { status: 400 })
  }

  // その月の末日を snapshot_date として登録（月末日付）
  const lastDay = new Date(year, month, 0).getDate()
  const snapshotDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`

  const { error } = await db.from('review_snapshots').upsert(
    {
      store_id,
      snapshot_date: snapshotDate,
      review_count,
      avg_rating: avg_rating ?? 0,
    },
    { onConflict: 'store_id,snapshot_date' }
  )

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, snapshot_date: snapshotDate })
}

// 登録済みの過去データ一覧取得
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const storeId = searchParams.get('store_id')

  if (!storeId) {
    return NextResponse.json({ error: 'store_id is required' }, { status: 400 })
  }

  const db = supabaseAdmin()
  const { data, error } = await db
    .from('review_snapshots')
    .select('snapshot_date, review_count, avg_rating')
    .eq('store_id', storeId)
    .order('snapshot_date', { ascending: false })
    .limit(50)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}
