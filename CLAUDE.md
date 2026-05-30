# アトモス GBP口コミKPIダッシュボード — プロジェクトメモ

## 本番URL（絶対に変えない）
**https://atmos-review-kpi.vercel.app**
全社員に共有済みのURL。デプロイ先を変えないこと。

---

## アカウント情報

| サービス | アカウント | 備考 |
|---|---|---|
| **Vercel** | atmos-dining（atmos.nextgen.team@gmail.com） | チームID: team_qu9FkTu1TIjqq5Tl1h53EbZa |
| **GitHub** | atmos-dining / atmos-review-kpi | `gh auth switch --user atmos-dining` で切替 |
| **Supabase** | jakqkyiwrgykupnqhewv.supabase.co | .env.local に認証情報あり |
| **Google Cloud** | atmos-gbp-api プロジェクト | GBP API用OAuth設定済み |

⚠️ `hibiki20240414@gmail.com` はOnO用の別アカウント。絶対に混ぜない。

---

## デプロイの仕組み

- `main` ブランチにpushすると GitHub Actions が自動でVercelにデプロイ
- `.github/workflows/deploy.yml` が実行される
- GitHub Secrets に以下を設定済み：
  - `VERCEL_TOKEN` — 有効期限なし（No Expiration）で設定すること
  - `VERCEL_PROJECT_ID` — `prj_GPEmILnOrlytfQEzFlvV1qwgIuR9`
  - `VERCEL_ORG_ID` — `team_qu9FkTu1TIjqq5Tl1h53EbZa`
- トークンが切れたら → https://vercel.com/account/tokens で再作成 → GitHubのSecrets更新

---

## 技術スタック

- **フレームワーク**: Next.js 16 (App Router) + TypeScript
- **DB**: Supabase (PostgreSQL)
- **スタイル**: Tailwind CSS
- **デプロイ**: Vercel (atmos-diningアカウント)
- **外部API**: Google Business Profile (GBP) API v4

---

## Supabaseのテーブル構成

| テーブル | 内容 |
|---|---|
| `stores` | 店舗マスタ（id, store_name, display_name, google_place_id, store_code） |
| `review_snapshots` | 毎日の口コミ数・評価スナップショット（store_id, snapshot_date, review_count, avg_rating） |
| `monthly_flaro_data` | フラーロからの来客数・売上データ（手入力 or CSV） |
| `gbp_monthly_data` | GBPインサイトデータ（views, clicks等） |
| `ga4_monthly_data` | GA4データ |
| `gsc_monthly_data` / `gsc_page_data` / `gsc_query_data` | Search Consoleデータ |

---

## 主要ファイル

```
app/
├── page.tsx              # ダッシュボード（全店舗KPI一覧）
├── store-detail/         # 店舗別詳細ページ
├── stores/               # 店舗管理ページ
├── history/              # 過去データ入力ページ
├── upload/               # CSVアップロードページ
└── api/
    ├── kpi/              # ダッシュボード用KPIデータ
    ├── store-kpi/        # 店舗別月次KPIデータ
    ├── store-reviews/    # 店舗別口コミ取得（GBP API）
    ├── fetch-reviews/    # 全店舗の口コミ一括取得（毎日cronで実行）
    ├── history/          # 過去データ手入力API
    ├── upload-csv/       # CSVアップロードAPI
    └── stores/           # 店舗一覧API

lib/
├── gbp-api.ts            # GBP APIアクセス（口コミ取得・並列処理）
├── supabase.ts           # Supabaseクライアント
└── types.ts              # 型定義

public/
├── apple-touch-icon.png  # iOSホーム画面アイコン (180x180)
├── icon-192.png          # Android アイコン (192x192)
├── icon-512.png          # Android アイコン (512x512)
└── manifest.json         # PWA設定（ホーム画面追加時の名前: GBP口コミKPI）
```

---

## 月間口コミ獲得数の計算ロジック

**過去月（〜当月の前月）**: 前月末スナップショット → 当月末スナップショットの差分
**当月・今後**: 月初スナップショット → 月末スナップショットの差分

→ `app/api/store-kpi/route.ts` と `app/api/kpi/route.ts` で実装

---

## 過去データの手入力

- サイト上の「過去データを入力」メニューから入力
- 入力した値は `review_snapshots` テーブルの月末日付レコードとして保存
- 間違えた場合はSupabaseダッシュボードまたはAPIで直接削除・修正する
  - 例: `DELETE FROM review_snapshots WHERE id = xxx`

---

## GBP APIの重要な仕様・注意点

- 同じPlaceIDで複数のGBPアカウントに登録されている店舗がある（重複）
- `getGbpReviews()` では `filter()` で全マッチを取得し、口コミ数が最多のものを採用
- 9アカウント分を `Promise.all()` で並列取得（逐次だとVercel coldstartでタイムアウト）
- テキストコメントがあるもののみ最新5件を表示
- `lib/gbp-api.ts` を参照

---

## ホーム画面アイコン（iOS / Android）

- **iOS**: Safariで開く → 共有 → ホーム画面に追加
- **Android**: Chromeで開く → メニュー(⋮) → ホーム画面に追加
- アイコンはアトモスロゴ＋Googleバッジデザイン（`public/icon-512.png` が元画像）
- 一度追加したアイコンは自動更新されない。変更時は削除→再追加が必要
- ホーム画面でのアプリ名: **GBP口コミKPI**

---

## 店舗一覧（store_id対応）

| ID | 表示名 | 備考 |
|---|---|---|
| 1 | 六本松ごえん | |
| 2 | 一期 | |
| 3 | 吉塚ごえん | |
| 4 | だんじ | |
| 5 | ちゃってん | |
| 6 | よかうお | |
| 7 | かこヲ | |
| 8 | ぶんた | |
| 9 | たれよし | |
| 10 | だるま | |
| 11 | 酒処あかり | |
| 12 | ２丁目のあかり | |
| 13 | 食堂うめぼし | |
| 14 | 西のうめぼし | |
| 15 | うめぼし天神南 | |
| 16 | イタうめ | GBP未登録 |
| 17 | フェスタ | |
| 18 | ノムカ | |
| 19 | よいコ | |
| 20 | ろくでなし | |
| 21 | 高宮サンディ | |

---

## ローカル開発

```bash
cd /Users/atmosshuta/web_app/atmos-review-kpi
npm run dev   # http://localhost:3000 で起動
```

`.env.local` に以下が必要：
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REFRESH_TOKEN`
