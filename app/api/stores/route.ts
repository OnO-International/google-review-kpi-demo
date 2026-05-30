import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  const db = supabaseAdmin()
  const { data, error } = await db
    .from('stores')
    .select('*')
    .order('store_code', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { store_code, store_name, display_name, google_place_id } = body

  if (!store_code || !store_name) {
    return NextResponse.json({ error: '店舗コードと店舗名は必須です' }, { status: 400 })
  }

  const db = supabaseAdmin()
  const { data, error } = await db
    .from('stores')
    .insert({ store_code, store_name, display_name: display_name || null, google_place_id: google_place_id || null })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json(data, { status: 201 })
}
