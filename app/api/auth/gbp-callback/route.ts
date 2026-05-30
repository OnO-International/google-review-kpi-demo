import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  if (!code) {
    return NextResponse.json({ error: 'codeが取得できませんでした' }, { status: 400 })
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: 'http://localhost:3001/api/auth/gbp-callback',
      grant_type: 'authorization_code',
    }),
  })

  const data = await res.json()

  if (!res.ok) {
    return NextResponse.json({ error: 'トークン取得失敗', detail: data }, { status: 500 })
  }

  return new NextResponse(
    `<html><body style="font-family:sans-serif;padding:40px">
      <h2>✅ 認証成功！</h2>
      <p>以下のリフレッシュトークンを <code>.env.local</code> と Vercel の環境変数に追加してください：</p>
      <pre style="background:#f0f0f0;padding:16px;border-radius:8px;word-break:break-all">GOOGLE_REFRESH_TOKEN=${data.refresh_token}</pre>
      <p style="color:gray;font-size:12px">このページを閉じて構いません。</p>
    </body></html>`,
    { headers: { 'Content-Type': 'text/html' } }
  )
}
