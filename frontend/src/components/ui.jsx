import { useEffect, useRef, useState, createContext, useContext, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Star, X, CheckCircle2, AlertTriangle } from 'lucide-react'

/* ---------- Viršelis (SVG, generuojamas pagal pavadinimą, jei nėra cover_image) ---------- */
const PALETTES = [
  ['#8c2f39', '#f6efe3'], ['#2f5d50', '#f6efe3'], ['#4a2c1a', '#e4c88e'],
  ['#6b3a52', '#f6efe3'], ['#b8893b', '#2a1d14'], ['#35506b', '#f6efe3'],
]
function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
function wrap(text, max) {
  const lines = []; let cur = ''
  text.split(' ').forEach((w) => {
    if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w } else cur = (cur + ' ' + w).trim()
  })
  if (cur) lines.push(cur)
  return lines.slice(0, 4)
}
export function coverDataUri(title, author) {
  const [bg, fg] = PALETTES[hash(title) % PALETTES.length]
  const lines = wrap(title, 13)
  const t = lines.map((l, i) => `<text x="150" y="${150 + i * 34}" text-anchor="middle" font-family="Georgia,serif" font-size="27" font-weight="700" fill="${fg}">${esc(l)}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 440"><rect width="300" height="440" fill="${bg}"/><rect x="14" y="14" width="272" height="412" fill="none" stroke="${fg}" stroke-opacity=".5" stroke-width="3"/><path d="M110 92h80" stroke="${fg}" stroke-width="3" stroke-linecap="round"/>${t}<text x="150" y="388" text-anchor="middle" font-family="Georgia,serif" font-size="18" fill="${fg}" fill-opacity=".85">${esc(author)}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
export function Cover({ book, className = '' }) {
  const [broken, setBroken] = useState(false)
  const src = book.cover_image && !broken ? book.cover_image : coverDataUri(book.title, book.author)
  return <img className={`cover ${className}`} src={src} alt={`Knygos „${book.title}“ viršelis`} loading="lazy" onError={() => setBroken(true)} />
}

/* ---------- Žvaigždutės: kiekviena žvaigždė užpildoma atskirai (0, ½ arba pilna) ---------- */
export function Stars({ value = 0, size = 18 }) {
  const v = Math.max(0, Math.min(5, Number(value)))
  return (
    <span className="stars" role="img" aria-label={`Įvertinimas ${v.toFixed(1)} iš 5`} style={{ '--star': `${size}px` }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, v - i)) // 1 = pilna, 0.5 = pusė
        return (
          <span className="star" key={i} aria-hidden="true">
            <Star size={size} fill="currentColor" strokeWidth={1.5} className="star-bg" />
            <span className="star-clip" style={{ width: `${fill * 100}%` }}>
              <Star size={size} fill="currentColor" strokeWidth={1.5} className="star-fg" />
            </span>
          </span>
        )
      })}
    </span>
  )
}

/* ---------- Puslapiavimas ---------- */
export function Pagination({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null
  const { current_page: cur, last_page: last } = meta
  const pages = []
  for (let p = 1; p <= last; p++) if (p === 1 || p === last || Math.abs(p - cur) <= 1) pages.push(p)
  const withGaps = pages.flatMap((p, i) => (i && p - pages[i - 1] > 1 ? ['…' + p, p] : [p]))
  return (
    <nav className="pagination" aria-label="Puslapiai">
      <button className="btn btn-ghost btn-sm" disabled={cur <= 1} onClick={() => onPage(cur - 1)} aria-label="Ankstesnis puslapis"><ChevronLeft size={18} /></button>
      {withGaps.map((p) => typeof p === 'string'
        ? <span key={p} className="page-gap">…</span>
        : <button key={p} className={`page-num ${p === cur ? 'active' : ''}`} aria-current={p === cur ? 'page' : undefined} onClick={() => onPage(p)}>{p}</button>)}
      <button className="btn btn-ghost btn-sm" disabled={cur >= last} onClick={() => onPage(cur + 1)} aria-label="Kitas puslapis"><ChevronRight size={18} /></button>
    </nav>
  )
}

/* ---------- Modalinis langas ---------- */
export function Modal({ open, title, onClose, children, footer }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)
  // onClose keičiasi kiekvieno render'io metu; laikome ref'e, kad efektas (ir fokusas) vykdytųsi tik atidarant
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  useEffect(() => {
    if (!open) { setShown(false); return }
    const prev = document.activeElement
    const raf = requestAnimationFrame(() => setShown(true))
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current()
      if (e.key === 'Tab' && ref.current) { // fokuso gaudyklė
        const f = ref.current.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    setTimeout(() => ref.current?.querySelector('input,select,textarea,button.btn-primary,button.btn-danger')?.focus(), 60)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [open])
  if (!open) return null
  return createPortal(
    <div className={`modal-backdrop ${shown ? 'show' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && closeRef.current()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={ref}>
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Uždaryti"><X size={20} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Ištrinti', onConfirm, onClose, busy }) {
  return (
    <Modal open={open} title={title} onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Atšaukti</button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Vykdoma…' : confirmLabel}</button>
      </>}>
      <p>{message}</p>
    </Modal>
  )
}

/* ---------- Pranešimai ---------- */
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((text, type = 'ok') => {
    const id = Math.random()
    setItems((l) => [...l, { id, text, type }])
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), 4000)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.type === 'ok' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}<span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- Formų pagalbininkai ---------- */
export function Field({ label, name, error, hint, children }) {
  const msg = Array.isArray(error) ? error[0] : error
  return (
    <div className={`field ${msg ? 'has-error' : ''}`}>
      <label htmlFor={name}>{label}</label>
      {children}
      {hint && !msg && <small className="hint">{hint}</small>}
      {msg && <small className="error" role="alert">{msg}</small>}
    </div>
  )
}

export function Spinner({ label = 'Kraunama…' }) {
  return <div className="spinner-wrap" role="status"><span className="spinner" aria-hidden="true" /><span>{label}</span></div>
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <AlertTriangle size={28} />
      <p>{error?.message || 'Įvyko klaida.'}</p>
      {onRetry && <button className="btn btn-ghost" onClick={onRetry}>Bandyti dar kartą</button>}
    </div>
  )
}

export function Empty({ children }) { return <div className="state-box">{children}</div> }

/* ---------- Duomenų gavimas ---------- */
export function useApi(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    fn().then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }))
    return () => { alive = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return { ...state, reload: () => setTick((t) => t + 1) }
}
