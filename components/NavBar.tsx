'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

const links = [
  { href: '/', label: 'ダッシュボード' },
  { href: '/store-detail', label: '店舗別' },
  { href: '/stores', label: '店舗管理' },
  { href: '/upload', label: 'CSVアップロード' },
  { href: '/history', label: '過去データ入力' },
]

export default function NavBar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* ロゴ */}
          <Link href="/" className="text-base font-bold text-gray-900 shrink-0">
            🌟 GBP口コミKPI
          </Link>

          {/* PCメニュー */}
          <div className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  pathname === l.href
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>

          <span className="hidden md:block text-xs text-gray-400">Atmos Dining by J.I.S</span>

          {/* ハンバーガーボタン（スマホのみ） */}
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-md text-gray-500 hover:bg-gray-100"
            aria-label="メニュー"
          >
            {open ? (
              // ✕アイコン
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              // ≡アイコン
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* スマホドロップダウンメニュー */}
      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`block px-6 py-3 text-sm font-medium border-b border-gray-50 transition-colors ${
                pathname === l.href
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              {l.label}
            </Link>
          ))}
          <div className="px-6 py-3 text-xs text-gray-400">Atmos Dining by J.I.S</div>
        </div>
      )}
    </nav>
  )
}
