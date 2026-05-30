import { NextResponse } from 'next/server'

// デモ環境: 架空の口コミデータを返す
const DEMO_REVIEWS: Record<number, { author: string; rating: number; text: string; date: string }[]> = {
  1: [
    { author: "田中 太郎", rating: 5, text: "天神で一番お気に入りの居酒屋です。料理もお酒も最高！また絶対来ます。", date: "2026-05-20" },
    { author: "佐藤 花子", rating: 5, text: "雰囲気が良くてスタッフさんも親切。友人の誕生日に使いました。大満足です！", date: "2026-05-15" },
    { author: "山本 健二", rating: 4, text: "コスパが良くておすすめ。串焼きが特に美味しかったです。", date: "2026-05-10" },
    { author: "鈴木 美咲", rating: 5, text: "会社の飲み会で利用。個室もあって話しやすかったです。料理のボリュームも◎", date: "2026-05-05" },
    { author: "中村 拓也", rating: 4, text: "天神エリアで口コミ評判を見て来店。期待通りの美味しさでした！", date: "2026-04-28" },
  ],
  2: [
    { author: "伊藤 大輔", rating: 5, text: "博多駅から徒歩すぐで便利。出張帰りに立ち寄りました。また来たい！", date: "2026-05-18" },
    { author: "渡辺 涼子", rating: 4, text: "焼き鳥がとても美味しかった。店内の雰囲気も良く居心地抜群です。", date: "2026-05-12" },
    { author: "小林 一郎", rating: 5, text: "スタッフの対応が素晴らしい。料理も絶品で大満足の夜でした。", date: "2026-05-08" },
    { author: "加藤 奈々", rating: 4, text: "飲み放題プランがお得！友達と楽しい時間を過ごせました。", date: "2026-04-30" },
    { author: "松本 翔", rating: 5, text: "コース料理のクオリティが高い。特別な日のディナーに最適です。", date: "2026-04-25" },
  ],
  3: [
    { author: "井上 さくら", rating: 5, text: "薬院の隠れた名店！地元の方に教えてもらいました。本当に美味しい。", date: "2026-05-17" },
    { author: "木村 和也", rating: 4, text: "アットホームな雰囲気で居心地が良い。常連になりたいお店です。", date: "2026-05-11" },
    { author: "林 由美子", rating: 5, text: "魚料理が絶品！日本酒との相性も最高でした。おすすめのお店です。", date: "2026-05-06" },
    { author: "清水 勝", rating: 4, text: "価格も手頃でランチも美味しい。週に一回は来たいほど気に入っています。", date: "2026-04-29" },
    { author: "山田 麻衣", rating: 5, text: "接客が丁寧で料理も丁寧に作られている感じがします。また必ず来ます！", date: "2026-04-22" },
  ],
  4: [
    { author: "中島 竜二", rating: 5, text: "西新で一番好きな居酒屋。地元民として自慢できるお店です！", date: "2026-05-19" },
    { author: "小川 真理", rating: 4, text: "リーズナブルで美味しい。女子会にもぴったりの雰囲気でした。", date: "2026-05-13" },
    { author: "石田 哲也", rating: 4, text: "串焼きの種類が豊富。友人と色々試せて楽しかったです。", date: "2026-05-07" },
    { author: "橋本 千尋", rating: 5, text: "予約なしで入れて助かりました。料理もお酒も大満足です！", date: "2026-05-01" },
    { author: "前田 義雄", rating: 4, text: "スタッフの笑顔が素敵。また絶対に来ます！おすすめのお店です。", date: "2026-04-24" },
  ],
  5: [
    { author: "藤田 紀子", rating: 5, text: "大橋エリアで探していたらここに。料理のレベルが高くて驚きました！", date: "2026-05-16" },
    { author: "後藤 英樹", rating: 4, text: "落ち着いた雰囲気で大人の飲み会に最適。料理も丁寧で美味しい。", date: "2026-05-09" },
    { author: "西村 かなえ", rating: 5, text: "デートで利用。個室があって二人でゆっくり話せました。また来ます！", date: "2026-05-04" },
    { author: "岡田 雄太", rating: 4, text: "コスパが良くてまた来たいと思える居酒屋です。地元で人気なのも納得。", date: "2026-04-27" },
    { author: "長谷川 智", rating: 5, text: "スタッフさんが明るくて楽しい時間を過ごせました！料理も最高です。", date: "2026-04-20" },
  ],
  6: [
    { author: "坂本 麗奈", rating: 5, text: "姪浜の新しいお気に入り！オープンしてすぐ行きましたがすでに人気店です。", date: "2026-05-21" },
    { author: "遠藤 誠一", rating: 4, text: "新しいお店だけど料理のクオリティが高い。スタッフも感じが良い。", date: "2026-05-14" },
    { author: "青木 絵里", rating: 5, text: "子連れでも入りやすい雰囲気。料理も美味しくて家族全員大満足！", date: "2026-05-09" },
    { author: "近藤 浩二", rating: 4, text: "地元にこんな良いお店ができて嬉しい。定期的に通いたいと思います。", date: "2026-05-03" },
    { author: "石井 夏希", rating: 5, text: "友達に教えてもらって来店。本当に来て良かった！また来ます。", date: "2026-04-26" },
  ],
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const storeId = parseInt(searchParams.get('store_id') ?? '1')
  const reviews = DEMO_REVIEWS[storeId] ?? []
  return NextResponse.json({ reviews })
}
