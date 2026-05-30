import { NextResponse } from 'next/server'

// このエンドポイントはリフレッシュトークン取得のための一度きりのセットアップ用
export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) {
    return NextResponse.json({ error: 'GOOGLE_CLIENT_ID が設定されていません' }, { status: 500 })
  }

  const redirectUri = 'http://localhost:3001/api/auth/gbp-callback'
  const scope = 'https://www.googleapis.com/auth/business.manage'

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', scope)
  authUrl.searchParams.set('access_type', 'offline')
  authUrl.searchParams.set('prompt', 'consent')

  return NextResponse.redirect(authUrl.toString())
}
