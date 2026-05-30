import { NextResponse } from 'next/server'

// デモ環境: データはSupabaseに直接シードされています
export async function POST() {
  return NextResponse.json({ message: 'デモ環境です。データはSupabaseに直接登録されています。', demo: true })
}

export async function GET() {
  return NextResponse.json({ message: 'デモ環境です。データはSupabaseに直接登録されています。', demo: true })
}
