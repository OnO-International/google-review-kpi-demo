'use client'

import { useEffect, useState } from 'react'
import { Store } from '@/lib/types'

type PlaceResult = {
  placeId: string
  name: string
  address: string
  rating: number
  reviewCount: number
}

export default function StoresPage() {
  const [stores, setStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<PlaceResult[]>([])
  const [searching, setSearching] = useState(false)
  const [editingStore, setEditingStore] = useState<Store | null>(null)
  const [form, setForm] = useState({ store_code: '', store_name: '', display_name: '', google_place_id: '' })
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const fetchStores = () => {
    setLoading(true)
    fetch('/api/stores')
      .then((r) => r.json())
      .then(setStores)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchStores()
  }, [])

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text })
    setTimeout(() => setMessage(null), 4000)
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) return
    setSearching(true)
    setSearchResults([])
    try {
      const r = await fetch(`/api/stores/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await r.json()
      setSearchResults(data)
    } catch {
      showMessage('error', 'Google検索に失敗しました')
    } finally {
      setSearching(false)
    }
  }

  const handleSelectPlace = (place: PlaceResult) => {
    setForm((f) => ({ ...f, google_place_id: place.placeId }))
    setSearchResults([])
    setSearchQuery('')
    showMessage('success', `「${place.name}」を選択しました。保存してください。`)
  }

  const handleSave = async () => {
    if (!form.store_code || !form.store_name) {
      showMessage('error', '店舗コードと店舗名は必須です')
      return
    }
    setSaving(true)
    try {
      const url = editingStore ? `/api/stores/${editingStore.id}` : '/api/stores'
      const method = editingStore ? 'PUT' : 'POST'
      const r = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error)
      showMessage('success', editingStore ? '更新しました' : '店舗を追加しました')
      setForm({ store_code: '', store_name: '', display_name: '', google_place_id: '' })
      setEditingStore(null)
      fetchStores()
    } catch (e: unknown) {
      showMessage('error', (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (store: Store) => {
    setEditingStore(store)
    setForm({
      store_code: store.store_code,
      store_name: store.store_name,
      display_name: store.display_name || '',
      google_place_id: store.google_place_id || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (store: Store) => {
    if (!confirm(`「${store.store_name}」を削除しますか？\n口コミデータもすべて削除されます。`)) return
    try {
      await fetch(`/api/stores/${store.id}`, { method: 'DELETE' })
      showMessage('success', '削除しました')
      fetchStores()
    } catch {
      showMessage('error', '削除に失敗しました')
    }
  }

  const handleCancel = () => {
    setEditingStore(null)
    setForm({ store_code: '', store_name: '', display_name: '', google_place_id: '' })
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">店舗管理</h1>

      {message && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.type === 'success' ? '✅ ' : '⚠️ '}
          {message.text}
        </div>
      )}

      {/* 登録・編集フォーム */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">
          {editingStore ? `「${editingStore.store_name}」を編集` : '店舗を追加'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">店舗コード *</label>
            <input
              type="text"
              value={form.store_code}
              onChange={(e) => setForm((f) => ({ ...f, store_code: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="例: 1020"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">店舗名 *</label>
            <input
              type="text"
              value={form.store_name}
              onChange={(e) => setForm((f) => ({ ...f, store_name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="例: よいこ 福岡天神店"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              通称名（表示名）
              <span className="text-gray-400 ml-1">— グラフ・一覧での省略表示用</span>
            </label>
            <input
              type="text"
              value={form.display_name}
              onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="例: 天神よいこ（空白の場合は店舗名を使用）"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Google Place ID</label>
            <input
              type="text"
              value={form.google_place_id}
              onChange={(e) => setForm((f) => ({ ...f, google_place_id: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="下の検索から選択するか直接入力"
            />
          </div>
        </div>

        {/* Google Places 検索 */}
        <div className="border border-gray-100 rounded-lg p-4 bg-gray-50 mb-4">
          <p className="text-xs text-gray-500 mb-2">
            🔍 店舗名で Google を検索して Place ID を取得
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder='例: "よいこ 福岡" のように店舗名＋場所で検索'
            />
            <button
              onClick={handleSearch}
              disabled={searching}
              className="bg-gray-700 text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-800 disabled:opacity-50 transition-colors"
            >
              {searching ? '検索中…' : '検索'}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="mt-3 space-y-2">
              {searchResults.map((place) => (
                <div
                  key={place.placeId}
                  className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{place.name}</p>
                    <p className="text-xs text-gray-400">{place.address}</p>
                    <p className="text-xs text-yellow-500">
                      ★{place.rating} ({place.reviewCount?.toLocaleString()}件)
                    </p>
                  </div>
                  <button
                    onClick={() => handleSelectPlace(place)}
                    className="text-xs bg-blue-500 text-white px-3 py-1.5 rounded-lg hover:bg-blue-600 transition-colors ml-4 shrink-0"
                  >
                    選択
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            {saving ? '保存中…' : editingStore ? '更新する' : '追加する'}
          </button>
          {editingStore && (
            <button
              onClick={handleCancel}
              className="border border-gray-200 text-gray-600 px-6 py-2 rounded-lg text-sm hover:bg-gray-50 transition-colors"
            >
              キャンセル
            </button>
          )}
        </div>
      </div>

      {/* 店舗一覧 */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">
            登録店舗一覧 ({stores.length}店舗)
          </h2>
        </div>
        {loading ? (
          <div className="text-center py-12 text-gray-400 text-sm animate-pulse">読み込み中...</div>
        ) : stores.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">
            まだ店舗が登録されていません
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
                  <th className="text-left px-6 py-3 font-medium">店舗コード</th>
                  <th className="text-left px-4 py-3 font-medium">店舗名</th>
                  <th className="text-left px-4 py-3 font-medium">通称名</th>
                  <th className="text-left px-4 py-3 font-medium">Google Place ID</th>
                  <th className="text-center px-6 py-3 font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stores.map((store) => (
                  <tr key={store.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-gray-500">{store.store_code}</td>
                    <td className="px-4 py-4 font-medium text-gray-900">{store.store_name}</td>
                    <td className="px-4 py-4 text-gray-500">
                      {store.display_name ? (
                        <span className="text-blue-600 font-medium">{store.display_name}</span>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {store.google_place_id ? (
                        <span className="text-xs text-gray-400 font-mono bg-gray-100 px-2 py-1 rounded">
                          {store.google_place_id.slice(0, 20)}...
                        </span>
                      ) : (
                        <span className="text-xs text-orange-400 bg-orange-50 px-2 py-1 rounded">
                          未設定
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex gap-2 justify-center">
                        <button
                          onClick={() => handleEdit(store)}
                          className="text-xs text-blue-500 hover:text-blue-700 px-3 py-1 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
                        >
                          編集
                        </button>
                        <button
                          onClick={() => handleDelete(store)}
                          className="text-xs text-red-400 hover:text-red-600 px-3 py-1 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          削除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
