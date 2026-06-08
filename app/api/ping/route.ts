import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export async function GET() {
  const db = supabaseAdmin()
  await db.from('stores').select('id').limit(1)
  return NextResponse.json({ ok: true, timestamp: new Date().toISOString() })
}
