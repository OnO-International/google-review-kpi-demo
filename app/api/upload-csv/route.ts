import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import iconv from 'iconv-lite'

function parseDate(periodStr: string): { year: number; month: number } | null {
  // "対象期間：2026/03/01~2026/03/15" から年月を抽出
  const match = periodStr.match(/(\d{4})\/(\d{2})\/\d{2}/)
  if (!match) return null
  return { year: parseInt(match[1]), month: parseInt(match[2]) }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'ファイルが選択されていません' }, { status: 400 })
    }

    const db = supabaseAdmin()
    const results: { filename: string; store: string; status: string; message?: string }[] = []

    for (const file of files) {
      try {
        const buffer = Buffer.from(await file.arrayBuffer())
        // Shift-JIS / CP932 を UTF-8 に変換
        const text = iconv.decode(buffer, 'CP932')
        const lines = text
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.length > 0)

        // 期間行から年月を取得（2行目）
        const periodLine = lines.find((l) => l.includes('対象期間'))
        if (!periodLine) {
          results.push({ filename: file.name, store: '不明', status: 'error', message: '対象期間が見つかりません' })
          continue
        }
        const dateInfo = parseDate(periodLine)
        if (!dateInfo) {
          results.push({ filename: file.name, store: '不明', status: 'error', message: '日付の解析に失敗しました' })
          continue
        }

        // ヘッダー行を探す（「店舗コード」を含む行）
        const headerIndex = lines.findIndex((l) => l.includes('店舗コード'))
        if (headerIndex === -1) {
          results.push({ filename: file.name, store: '不明', status: 'error', message: 'ヘッダー行が見つかりません' })
          continue
        }

        // データ行を処理
        for (let i = headerIndex + 1; i < lines.length; i++) {
          const line = lines[i]
          // CSVパース（カンマで分割してクォートを除去）
          const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim())

          const storeCode = cols[0]
          const storeName = cols[1]

          // 合計行・空行をスキップ
          if (!storeCode || storeCode === '' || storeName === '合計') continue

          const netSales = parseInt(cols[2]) || 0
          const customerCount = parseInt(cols[6]) || 0
          const avgSpend = parseInt(cols[7]) || 0
          const groupCount = parseInt(cols[8]) || 0

          // 店舗をDBで検索
          const { data: store } = await db
            .from('stores')
            .select('id, store_name')
            .eq('store_code', storeCode)
            .single()

          if (!store) {
            results.push({
              filename: file.name,
              store: `${storeName}(${storeCode})`,
              status: 'skip',
              message: 'DB未登録の店舗（店舗管理から追加してください）',
            })
            continue
          }

          // upsert（同じ年月があれば上書き）
          const { error: upsertError } = await db.from('monthly_flaro_data').upsert(
            {
              store_id: store.id,
              year: dateInfo.year,
              month: dateInfo.month,
              customer_count: customerCount,
              net_sales: netSales,
              avg_spend: avgSpend,
              group_count: groupCount,
            },
            { onConflict: 'store_id,year,month' }
          )

          if (upsertError) {
            results.push({ filename: file.name, store: storeName, status: 'error', message: upsertError.message })
          } else {
            results.push({
              filename: file.name,
              store: storeName,
              status: 'success',
              message: `${dateInfo.year}年${dateInfo.month}月 客数:${customerCount}人`,
            })
          }
        }
      } catch (e: unknown) {
        results.push({ filename: file.name, store: '不明', status: 'error', message: (e as Error).message })
      }
    }

    return NextResponse.json({ results })
  } catch (e: unknown) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
