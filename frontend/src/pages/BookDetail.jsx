import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, MessageSquarePlus, Pencil, Trash2 } from 'lucide-react'
import { api, qs } from '../api'
import { useAuth } from '../auth'
import { ConfirmModal, Cover, Empty, ErrorBox, Field, Modal, Pagination, Spinner, Stars, useApi, useToast } from '../components/ui'

function ReviewForm({ initial, onSubmit, onClose, busy, errors }) {
  const [rating, setRating] = useState(initial?.rating ? Number(initial.rating) : 4)
  const [comment, setComment] = useState(initial?.comment || '')
  return (
    <form id="review-form" onSubmit={(e) => { e.preventDefault(); onSubmit({ rating, comment }) }} noValidate>
      <Field label={`Įvertinimas: ${rating.toFixed(1)} / 5`} name="rating" error={errors.rating}>
        <input id="rating" type="range" min="1" max="5" step="0.5" value={rating} onChange={(e) => setRating(Number(e.target.value))} />
        <Stars value={rating} size={22} />
      </Field>
      <Field label="Komentaras" name="comment" error={errors.comment} hint="Neprivalomas">
        <textarea id="comment" rows="4" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ką manote apie šią knygą?" />
      </Field>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>Atšaukti</button>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saugoma…' : 'Išsaugoti'}</button>
      </div>
    </form>
  )
}

export default function BookDetailPage() {
  const { genreId, bookId } = useParams()
  const { isAuth, isModerator, user } = useAuth()
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null) // {type:'create'|'edit'|'delete', review?}
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})

  const base = `/genres/${genreId}/books/${bookId}`
  const book = useApi(() => api.get(base), [genreId, bookId])
  const reviews = useApi(() => api.get(`${base}/reviews${qs({ page, per_page: 5 })}`), [genreId, bookId, page])

  const close = () => { setModal(null); setErrors({}) }
  const done = (msg) => { toast(msg); close(); reviews.reload(); book.reload() }
  const fail = (e) => { if (e.status === 422) setErrors(e.errors); else { toast(e.message, 'err'); close() } }

  const save = async (body) => {
    setBusy(true); setErrors({})
    try {
      if (modal.type === 'create') { await api.post(`${base}/reviews`, body); done('Atsiliepimas pridėtas.') }
      else { await api.put(`${base}/reviews/${modal.review.id}`, body); done('Atsiliepimas atnaujintas.') }
    } catch (e) { fail(e) } finally { setBusy(false) }
  }
  const remove = async () => {
    setBusy(true)
    try { await api.del(`${base}/reviews/${modal.review.id}`); done('Atsiliepimas ištrintas.') }
    catch (e) { fail(e) } finally { setBusy(false) }
  }

  if (book.error) return <ErrorBox error={book.error.status === 404 ? { message: 'Knyga nerasta.' } : book.error} />
  if (book.loading) return <Spinner />
  const b = book.data
  const all = b.reviews || []
  const avg = all.length ? all.reduce((s, r) => s + Number(r.rating), 0) / all.length : 0
  const mine = isAuth && all.some((r) => r.user_id === user?.id)

  return (
    <>
      <Link to={`/genres/${genreId}`} className="back"><ChevronLeft size={16} /> {b.genre?.name || 'Žanras'}</Link>
      <article className="book-detail">
        <div className="cover-box"><Cover book={b} /></div>
        <div className="book-info">
          <span className="tag">{b.genre?.name}</span>
          <h1>{b.title}</h1>
          <p className="author">{b.author}</p>
          <div className="rating-line">
            {all.length ? <><Stars value={avg} size={22} /><strong>{avg.toFixed(1)}</strong><span>({all.length} atsil.)</span></> : <span>Dar nėra įvertinimų</span>}
          </div>
          <p>{b.description || 'Aprašymo nėra.'}</p>
          {isAuth
            ? <button className="btn btn-primary" onClick={() => setModal({ type: 'create' })} disabled={mine} title={mine ? 'Jau įvertinote šią knygą' : ''}><MessageSquarePlus size={18} /> {mine ? 'Jau įvertinta' : 'Rašyti atsiliepimą'}</button>
            : <p className="notice"><Link to="/login">Prisijunkite</Link>, kad galėtumėte įvertinti knygą.</p>}
        </div>
      </article>

      <section>
        <div className="section-head"><h2>Atsiliepimai</h2></div>
        {reviews.loading ? <Spinner /> : reviews.error ? <ErrorBox error={reviews.error} onRetry={reviews.reload} /> : reviews.data.data.length === 0 ? <Empty>Atsiliepimų dar nėra. Būkite pirmas!</Empty> : (
          <>
            <ul className="reviews">
              {reviews.data.data.map((r) => {
                const own = isAuth && r.user_id === user?.id
                return (
                  <li key={r.id} className="review">
                    <div className="review-head">
                      <Link to={`/users/${r.user_id}`} className="review-author">{r.user?.name}</Link>
                      <Stars value={r.rating} />
                      <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString('lt-LT')}</time>
                    </div>
                    {r.comment && <p>{r.comment}</p>}
                    {(own || isModerator) && (
                      <div className="review-actions">
                        {own && <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'edit', review: r })}><Pencil size={14} /> Redaguoti</button>}
                        <button className="btn btn-ghost btn-sm danger" onClick={() => setModal({ type: 'delete', review: r })}><Trash2 size={14} /> Ištrinti</button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            <Pagination meta={reviews.data.meta} onPage={setPage} />
          </>
        )}
      </section>

      <Modal open={modal?.type === 'create' || modal?.type === 'edit'} title={modal?.type === 'edit' ? 'Redaguoti atsiliepimą' : `Atsiliepimas: ${b.title}`} onClose={close}>
        <ReviewForm initial={modal?.review} onSubmit={save} onClose={close} busy={busy} errors={errors} />
      </Modal>
      <ConfirmModal open={modal?.type === 'delete'} title="Ištrinti atsiliepimą?" message="Šio veiksmo atšaukti negalima." onConfirm={remove} onClose={close} busy={busy} />
    </>
  )
}
