-- ============================================
-- アトモス 口コミKPIダッシュボード DBスキーマ
-- Supabase SQL Editor で実行してください
-- ============================================

-- 店舗マスタ
CREATE TABLE IF NOT EXISTS stores (
  id SERIAL PRIMARY KEY,
  store_code VARCHAR(20) UNIQUE NOT NULL,
  store_name VARCHAR(100) NOT NULL,
  google_place_id VARCHAR(200),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 口コミ日次スナップショット（Google Places APIから毎日取得）
CREATE TABLE IF NOT EXISTS review_snapshots (
  id SERIAL PRIMARY KEY,
  store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  review_count INTEGER NOT NULL DEFAULT 0,
  avg_rating DECIMAL(3,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(store_id, snapshot_date)
);

-- FLAROからの月次来客データ
CREATE TABLE IF NOT EXISTS monthly_flaro_data (
  id SERIAL PRIMARY KEY,
  store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  customer_count INTEGER NOT NULL DEFAULT 0,
  net_sales BIGINT DEFAULT 0,
  avg_spend INTEGER DEFAULT 0,
  group_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(store_id, year, month)
);

-- インデックス（検索高速化）
CREATE INDEX IF NOT EXISTS idx_review_snapshots_store_date
  ON review_snapshots(store_id, snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_monthly_flaro_store_ym
  ON monthly_flaro_data(store_id, year, month);

-- RLS（行レベルセキュリティ）を無効化（社内ツールのため）
ALTER TABLE stores DISABLE ROW LEVEL SECURITY;
ALTER TABLE review_snapshots DISABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_flaro_data DISABLE ROW LEVEL SECURITY;
