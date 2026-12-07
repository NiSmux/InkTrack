import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { api, qs } from '../api'
import { BookCard } from '../components/cards'
import { Empty, ErrorBox, Field, Pagination, Spinner, useApi } from '../components/ui'
import { useSearchState } from './Genres'

export default function BooksPage() {
  const [sp, set] = useSearchState()
  const search = sp.get('search') || ''
  const genreId = sp.get('genre_id') || ''
  const page = Number(sp.get('page') || 1)
  const [text, setText] = useState(search)
  useEffect(() => setText(search), [search])

  const genres = useApi(() => api.get('/genres?per_page=100'), [])
  const { data, error, loading, reload } = useApi(() => api.get(`/books${qs({ search, genre_id: genreId, page, per_page: 8 })}`), [search, genreId, page])

  return (
    <>
      <div className="page-head"><h1>Knygos</h1><p>Ieškokite pagal pavadinimą ar autorių ir filtruokite pagal žanrą.</p></div>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); set({ search: text, page: '' }) }}>
        <Field label="Paieška" name="search">
          <div className="input-icon"><Search size={16} aria-hidden="true" />
            <input id="search" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Pavadinimas ar autorius" /></div>
        </Field>
        <Field label="Žanras" name="genre">
          <select id="genre" value={genreId} onChange={(e) => set({ genre_id: e.target.value, page: '' })}>
            <option value="">Visi žanrai</option>
            {genres.data?.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
        <button className="btn btn-primary" type="submit">Ieškoti</button>
      </form>
      {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.data.length === 0 ? <Empty>Pagal šiuos kriterijus knygų nerasta.</Empty> : (
        <>
          <p className="result-count">Rasta knygų: {data.meta.total}</p>
          <div className="grid grid-4">{data.data.map((b) => <BookCard key={b.id} book={b} />)}</div>
          <Pagination meta={data.meta} onPage={(p) => set({ page: p > 1 ? p : '' })} />
        </>
      )}
    </>
  )
}
