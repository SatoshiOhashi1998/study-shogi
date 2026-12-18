import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'

type Tag = { id: number; name: string; image_count?: number }
type ImageItem = {
  id: number
  filename: string
  taken_at: string | null
  title: string
  memo: string
  file_size: number
  width: number | null
  height: number | null
  file_exists: boolean
  image_url: string | null
  tags: Tag[]
}
type ImageResponse = {
  items: ImageItem[]
  pagination: { page: number; per_page: number; total: number; total_pages: number }
}
const API = '/api/shogi'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(API + path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.message || 'APIリクエストに失敗しました。')
  }
  return response.json() as Promise<T>
}

function App() {
  const [images, setImages] = useState<ImageItem[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [selected, setSelected] = useState<ImageItem | null>(null)
  const [query, setQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState<ImageResponse['pagination'] | null>(null)
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editMemo, setEditMemo] = useState('')
  const [editTags, setEditTags] = useState('')

  const loadTags = useCallback(async () => {
    const result = await request<{ items: Tag[] }>('/tags')
    setTags(result.items)
  }, [])

  const loadImages = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '36' })
      if (query.trim()) params.set('q', query.trim())
      if (selectedTag) params.set('tag', selectedTag)
      const result = await request<ImageResponse>('/images?' + params.toString())
      setImages(result.items)
      setPagination(result.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : '画像を読み込めませんでした。')
    } finally {
      setLoading(false)
    }
  }, [page, query, selectedTag])

  useEffect(() => { void loadImages() }, [loadImages])
  useEffect(() => { void loadTags().catch(() => undefined) }, [loadTags])

  const openDetail = (image: ImageItem) => {
    setSelected(image)
    setEditTitle(image.title || '')
    setEditDate(image.taken_at ? image.taken_at.slice(0, 10) : '')
    setEditMemo(image.memo || '')
    setEditTags(image.tags.map((tag) => tag.name).join(', '))
    setNotice('')
  }

  const saveDetail = async () => {
    if (!selected) return
    setSaving(true)
    setError('')
    try {
      await request('/images/' + selected.id, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editTitle,
          taken_at: editDate,
          memo: editMemo,
          tags: editTags.split(',').map((tag) => tag.trim()).filter(Boolean),
        }),
      })
      setSelected(null)
      setNotice('画像情報を保存しました。')
      await Promise.all([loadImages(), loadTags()])
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存に失敗しました。')
    } finally {
      setSaving(false)
    }
  }

  const runScan = async () => {
    setScanning(true)
    setError('')
    setNotice('')
    try {
      const result = await request<{ added: number; updated: number; missing: number; errors: number }>('/scan', { method: 'POST' })
      setNotice('スキャン完了：新規 ' + result.added + ' 件 / 更新 ' + result.updated + ' 件 / 見つからない画像 ' + result.missing + ' 件 / エラー ' + result.errors + ' 件')
      setPage(1)
      await Promise.all([loadImages(), loadTags()])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'スキャンに失敗しました。')
    } finally {
      setScanning(false)
    }
  }

  const totalLabel = useMemo(() => pagination ? pagination.total.toLocaleString('ja-JP') + ' 枚' : '— 枚', [pagination])

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/"><span className="brand-mark">将</span><span>STUDY SHOGI<small>PERSONAL SHOGI LIBRARY</small></span></a>
        <span className="topbar-note">研究資料を、ひとつの場所に。</span>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">SHOGI STUDY WORKSPACE</p>
          <h1>将棋の研究を、<br /><em>蓄積する。</em></h1>
          <p className="hero-copy">局面図や棋譜のスクリーンショットを整理して、<br />いつでも検索・振り返りができる研究ライブラリ。</p>
        </div>
        <div className="hero-piece" aria-hidden="true">王</div>
      </section>

      <section className="library-section">
        <div className="section-head">
          <div><p className="eyebrow">YOUR COLLECTION</p><h2>局面ライブラリ</h2></div>
          <div className="collection-count"><strong>{totalLabel}</strong><span>登録画像</span></div>
        </div>

        <div className="toolbar">
          <label className="search-box"><span>⌕</span><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="タイトル・ファイル名・メモを検索" /></label>
          <select value={selectedTag} onChange={(event) => { setSelectedTag(event.target.value); setPage(1) }} aria-label="タグで絞り込み">
            <option value="">すべてのタグ</option>
            {tags.map((tag) => <option key={tag.id} value={tag.name}>{tag.name} ({tag.image_count ?? 0})</option>)}
          </select>
          <button className="scan-button" onClick={() => void runScan()} disabled={scanning}>{scanning ? 'スキャン中…' : '↻　画像を再スキャン'}</button>
        </div>

        {notice && <p className="notice">{notice}</p>}
        {error && <p className="error">{error}</p>}

        {loading ? <div className="empty-state">ライブラリを読み込んでいます…</div> :
          images.length === 0 ? <div className="empty-state"><span className="empty-piece">歩</span><h3>画像がまだありません</h3><p>PersonalHubの環境変数 SHOGI_IMAGE_DIR に画像フォルダを設定し、再スキャンしてください。</p></div> :
          <div className="image-grid">
            {images.map((image) => <button className="image-card" key={image.id} onClick={() => openDetail(image)}>
              <span className="image-preview">{image.image_url ? <img src={image.image_url} alt={image.title || image.filename} loading="lazy" /> : <span>画像なし</span>}</span>
              <span className="image-info"><strong>{image.title || image.filename}</strong><small>{image.taken_at ? new Date(image.taken_at).toLocaleDateString('ja-JP') : '日付未設定'}</small>
                <span className="tag-list">{image.tags.slice(0, 3).map((tag) => <i key={tag.id}>{tag.name}</i>)}</span>
              </span>
            </button>)}
          </div>
        }

        {pagination && pagination.total_pages > 1 && <nav className="pagination" aria-label="ページ送り">
          <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>前へ</button>
          <span>{page} / {pagination.total_pages}</span>
          <button disabled={page >= pagination.total_pages} onClick={() => setPage((value) => value + 1)}>次へ</button>
        </nav>}
      </section>

      {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}>
        <section className="detail-modal" onClick={(event) => event.stopPropagation()}>
          <div className="modal-head"><div><p className="eyebrow">IMAGE DETAILS · ID {selected.id}</p><h2>画像情報</h2></div><button className="close-button" onClick={() => setSelected(null)} aria-label="閉じる">×</button></div>
          <div className="detail-layout">
            <div className="detail-preview">{selected.image_url && <img src={selected.image_url} alt={selected.filename} />}</div>
            <div className="edit-fields">
              <label>タイトル<input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} /></label>
              <label>日付<input type="date" value={editDate} onChange={(event) => setEditDate(event.target.value)} /></label>
              <label>タグ（カンマ区切り）<input value={editTags} onChange={(event) => setEditTags(event.target.value)} placeholder="定跡, 序盤, 角換わり" /></label>
              <label>メモ<textarea value={editMemo} onChange={(event) => setEditMemo(event.target.value)} rows={5} /></label>
              <p className="file-meta">{selected.filename}<br />{selected.width && selected.height ? selected.width + ' × ' + selected.height + ' px · ' : ''}{(selected.file_size / 1024).toFixed(1)} KB</p>
              <button className="save-button" onClick={() => void saveDetail()} disabled={saving}>{saving ? '保存中…' : '変更を保存'}</button>
            </div>
          </div>
        </section>
      </div>}
      <footer className="footer">STUDY SHOGI <span>·</span> PERSONAL STUDY TOOL</footer>
    </main>
  )
}

export default App
