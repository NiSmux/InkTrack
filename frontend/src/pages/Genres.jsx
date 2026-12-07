import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { api, qs } from '../api'
import { BookCard, GenreCard } from '../components/cards'
import { Empty, ErrorBox, Pagination, Spinner, useApi } from '../components/ui'

export function GenresPage() {
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useApi(() => api.get(`/genres${qs({ page, per_page: 9 })}`), [page])
  return (
    <>
      <div className="page-head"><h1>Žanrai</h1><p>Pasirinkite žanrą ir peržiūrėkite jo knygas.</p></div>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <>
          <div className="grid grid-3">{data.data.map((g) => <GenreCard key={g.id} genre={g} />)}</div>
          <Pagination meta={data.meta} onPage={setPage} />
        </>
      )}
    </>
  )
}

export function GenreBooksPage() {
  const { genreId } = useParams()
  const [page, setPage] = useState(1)
  const genre = useApi(() => api.get(`/genres/${genreId}`), [genreId])
  // Hierarchinis URL: /genres/{id}/books
  const books = useApi(() => api.get(`/genres/${genreId}/books${qs({ page, per_page: 8 })}`), [genreId, page])

  if (genre.error) return <ErrorBox error={genre.error.status === 404 ? { message: 'Žanras nerastas.' } : genre.error} />
  return (
    <>
      <Link to="/genres" className="back"><ChevronLeft size={16} /> Visi žanrai</Link>
      {genre.loading ? <Spinner /> : (
        <div className="page-head"><h1>{genre.data.name}</h1><p>{genre.data.description}</p></div>
      )}
      {books.loading ? <Spinner /> : books.error ? <ErrorBox error={books.error} onRetry={books.reload} /> : books.data.data.length === 0 ? <Empty>Šiame žanre knygų dar nėra.</Empty> : (
        <>
          <div className="grid grid-4">{books.data.data.map((b) => <BookCard key={b.id} book={{ ...b, genre: undefined }} />)}</div>
          <Pagination meta={books.data.meta} onPage={setPage} />
        </>
      )}
    </>
  )
}

export function useSearchState() {
  const [sp, setSp] = useSearchParams()
  return [sp, (patch) => { const n = new URLSearchParams(sp); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setSp(n) }]
}
