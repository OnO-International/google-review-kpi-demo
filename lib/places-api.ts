const PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY!
const BASE_URL = 'https://places.googleapis.com/v1'

export type PlaceReview = {
  authorName: string
  rating: number
  text: string
  publishTime: string
  relativeTime: string
}

export async function getPlaceReviews(placeId: string): Promise<PlaceReview[]> {
  const url = `${BASE_URL}/places/${placeId}?languageCode=ja`
  const response = await fetch(url, {
    headers: {
      'X-Goog-Api-Key': PLACES_API_KEY,
      'X-Goog-FieldMask': 'reviews',
    },
  })
  const data = await response.json()
  if (!response.ok) throw new Error(`Places API error: ${JSON.stringify(data)}`)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.reviews || [])
    .map((r: any) => ({
      authorName: r.authorAttribution?.displayName ?? '匿名',
      rating: r.rating ?? 0,
      text: r.text?.text ?? '',
      publishTime: r.publishTime ?? '',
      relativeTime: r.relativePublishTimeDescription ?? '',
    }))
    .sort((a: PlaceReview, b: PlaceReview) =>
      new Date(b.publishTime).getTime() - new Date(a.publishTime).getTime()
    )
    .slice(0, 5)
}

export async function getPlaceDetails(placeId: string) {
  const url = `${BASE_URL}/places/${placeId}`
  const response = await fetch(url, {
    headers: {
      'X-Goog-Api-Key': PLACES_API_KEY,
      'X-Goog-FieldMask': 'displayName,rating,userRatingCount',
    },
  })
  const data = await response.json()

  if (!response.ok) {
    throw new Error(`Places API error: ${JSON.stringify(data)}`)
  }

  return {
    name: data.displayName?.text as string,
    reviewCount: (data.userRatingCount as number) || 0,
    avgRating: (data.rating as number) || 0,
  }
}

export async function searchPlaces(query: string) {
  const url = `${BASE_URL}/places:searchText`
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': PLACES_API_KEY,
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount',
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: 'ja',
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(`Places API error: ${JSON.stringify(data)}`)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.places || []).slice(0, 5).map((place: any) => ({
    placeId: place.id as string,
    name: place.displayName?.text as string,
    address: place.formattedAddress as string,
    rating: place.rating as number,
    reviewCount: place.userRatingCount as number,
  }))
}
