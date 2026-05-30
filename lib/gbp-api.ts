type GbpReview = {
  authorName: string
  rating: number
  text: string
  publishTime: string
  relativeTime: string
}

async function getAccessToken(): Promise<string> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN!,
      grant_type: 'refresh_token',
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`Token refresh failed: ${JSON.stringify(data)}`)
  return data.access_token
}

// ロケーション一覧をメモリにキャッシュ（1時間）
let locationsCache: { placeId: string; locationName: string }[] | null = null
let locationsCacheTime = 0

async function fetchAccountLocations(
  accountName: string,
  accessToken: string
): Promise<{ placeId: string; locationName: string }[]> {
  const results: { placeId: string; locationName: string }[] = []
  let pageToken: string | undefined
  do {
    const url = `https://mybusinessaccountmanagement.googleapis.com/v1/${accountName}/locations?readMask=name,metadata&pageSize=100${pageToken ? `&pageToken=${pageToken}` : ''}`
    const locRes = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
    const locData = await locRes.json()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const loc of (locData.locations || []) as any[]) {
      if (loc.metadata?.placeId) {
        const fullName = loc.name.startsWith('accounts/')
          ? loc.name
          : `${accountName}/${loc.name}`
        results.push({ placeId: loc.metadata.placeId, locationName: fullName })
      }
    }
    pageToken = locData.nextPageToken
  } while (pageToken)
  return results
}

async function getLocations(accessToken: string) {
  if (locationsCache && Date.now() - locationsCacheTime < 3600000) {
    return locationsCache
  }

  // アカウント一覧取得
  const accountsRes = await fetch(
    'https://mybusinessaccountmanagement.googleapis.com/v1/accounts',
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )
  const accountsData = await accountsRes.json()
  const accounts: { name: string }[] = accountsData.accounts || []

  // 全アカウントのロケーションを並列取得
  const results = await Promise.all(
    accounts.map((a) => fetchAccountLocations(a.name, accessToken))
  )

  const locations = results.flat()
  locationsCache = locations
  locationsCacheTime = Date.now()
  return locations
}

function mapRating(starRating: string): number {
  const map: Record<string, number> = { FIVE: 5, FOUR: 4, THREE: 3, TWO: 2, ONE: 1 }
  return map[starRating] ?? 0
}

function formatRelativeTime(isoString: string): string {
  if (!isoString) return ''
  const diff = Date.now() - new Date(isoString).getTime()
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  const months = Math.floor(diff / (86400000 * 30))
  if (hours < 1) return 'たった今'
  if (hours < 24) return `${hours}時間前`
  if (days < 30) return `${days}日前`
  if (months < 12) return `${months}ヶ月前`
  return `${Math.floor(months / 12)}年前`
}

async function fetchReviewsForLocation(locationName: string, accessToken: string) {
  const reviewsRes = await fetch(
    `https://mybusiness.googleapis.com/v4/${locationName}/reviews?orderBy=updateTime+desc&pageSize=50`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )
  if (!reviewsRes.ok) {
    const text = await reviewsRes.text()
    console.error(`Reviews API error for ${locationName}:`, reviewsRes.status, text.slice(0, 200))
    return []
  }
  const reviewsData = await reviewsRes.json()
  return reviewsData.reviews || []
}

export async function getGbpReviews(placeId: string): Promise<GbpReview[]> {
  const accessToken = await getAccessToken()
  const locations = await getLocations(accessToken)

  // 同じPlaceIDが複数登録されている場合があるため、全マッチを取得
  const matched = locations.filter((l) => l.placeId === placeId)
  if (matched.length === 0) return []

  // 複数ある場合は口コミが多い方を使う
  let bestReviews: unknown[] = []
  for (const loc of matched) {
    const reviews = await fetchReviewsForLocation(loc.locationName, accessToken)
    if (reviews.length > bestReviews.length) {
      bestReviews = reviews
    }
    if (bestReviews.length >= 20) break
  }

  // テキストありのみ抽出、最新5件
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const withText = (bestReviews as any[]).filter((r: any) => r.comment && r.comment.trim() !== '')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return withText.slice(0, 5).map((r: any) => ({
    authorName: r.reviewer?.displayName ?? '匿名',
    rating: mapRating(r.starRating),
    text: r.comment ?? '',
    publishTime: r.updateTime ?? r.createTime ?? '',
    relativeTime: formatRelativeTime(r.updateTime ?? r.createTime ?? ''),
  }))
}
