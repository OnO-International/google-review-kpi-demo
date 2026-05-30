export type Store = {
  id: number
  store_code: string
  store_name: string
  display_name: string | null
  google_place_id: string | null
  created_at: string
}

export type ReviewSnapshot = {
  id: number
  store_id: number
  snapshot_date: string
  review_count: number
  avg_rating: number
  created_at: string
}

export type MonthlyFlaroData = {
  id: number
  store_id: number
  year: number
  month: number
  customer_count: number
  net_sales: number
  avg_spend: number
  group_count: number
  created_at: string
}

export type StoreKpi = {
  store_id: number
  store_name: string
  display_name: string | null
  store_code: string
  google_place_id: string | null
  current_review_count: number
  avg_rating: number
  this_month_gain: number
  last_month_gain: number
  current_month_gain: number
  customer_count: number | null
  conversion_rate: number | null
}

export type DashboardSummary = {
  total_reviews: number
  avg_rating: number
  this_month_total_gain: number
  avg_conversion_rate: number | null
  stores_with_place_id: number
  total_stores: number
  last_updated: string | null
  featured_month: number
  featured_year: number
  comp_month: number
  last_month_total_gain: number
  current_month: number
  current_month_total_gain: number
}
