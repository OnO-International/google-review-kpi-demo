import { NextRequest, NextResponse } from 'next/server'
import { searchPlaces } from '@/lib/places-api'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')

  if (!q) {
    return NextResponse.json({ error: 'クエリが必要です' }, { status: 400 })
  }

  try {
    const results = await searchPlaces(q)
    return NextResponse.json(results)
  } catch (e: unknown) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
