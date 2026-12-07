import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { api, qs } from '../api'
import { useAuth } from '../auth'
import { ConfirmModal, Empty, ErrorBox, Pagination, Spinner, Stars, useApi, useToast } from '../components/ui'

// Moderatoriaus ir administratoriaus skiltis: visi atsiliepimai (naujausi pirmi) ir jų šalinimas
export default function ModerationPage() {
  const { isAuth, isModerator } = useAuth()
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data, error, loading, reload } = useApi(() => api.get(`/reviews${qs({ page, per_page: 10, sort: 'latest' })}`), [page])

  if (!isAuth) return <Navigate to="/login" state={{ from: '/moderation' }} replace />
  if (!isModerator) return <ErrorBox error={{ message: 'Šis skyrius skirtas moderatoriams ir administratoriams (403).' }} />

  const remove = async () => {
    setBusy(true)
    try {
      await api.del(`/reviews/${del.id}`)
      toast('Atsiliepimas ištrintas.'); setDel(null)
      if (data.data.length === 1 && page > 1) setPage(page - 1); else reload()
    } catch (e) { toast(e.message, 'err'); setDel(null) } finally { setBusy(false) }
  }

  return (
    <>
      <div className="page-head"><h1>Atsiliepimai</h1><p>Visi atsiliepimai, naujausi pirmi. Netinkamus galite pašalinti.</p></div>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.data.length === 0 ? <Empty>Atsiliepimų nėra.</Empty> : (
        <>
          <p className="result-count">Iš viso: {data.meta.total}</p>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Data</th><th>Knyga</th><th>Autorius</th><th>Įvertinimas</th><th>Komentaras</th><th><span className="sr-only">Veiksmai</span></th></tr></thead>
            <tbody>{data.data.map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.created_at).toLocaleDateString('lt-LT')}</td>
                <td>{r.book ? <Link to={`/genres/${r.book.genre_id}/books/${r.book.id}`}>{r.book.title}</Link> : '—'}</td>
                <td><Link to={`/users/${r.user_id}`}>{r.user?.name}</Link></td>
                <td><Stars value={r.rating} size={16} /></td>
                <td className="cell-wide">{r.comment}</td>
                <td className="cell-actions"><button className="icon-btn danger" aria-label={`Ištrinti ${r.user?.name} atsiliepimą`} onClick={() => setDel(r)}><Trash2 size={18} /></button></td>
              </tr>))}</tbody></table></div>
          <Pagination meta={data.meta} onPage={setPage} />
        </>
      )}
      <ConfirmModal open={!!del} title="Ištrinti atsiliepimą?" message={del ? `Naudotojo ${del.user?.name} atsiliepimas apie „${del.book?.title}“ bus ištrintas.` : ''} busy={busy} onClose={() => setDel(null)} onConfirm={remove} />
    </>
  )
}
