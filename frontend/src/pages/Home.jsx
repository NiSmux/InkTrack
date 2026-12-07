import { Link } from 'react-router-dom'
import { ArrowRight, MessageSquareText, Search, Star } from 'lucide-react'
import { api } from '../api'
import { useAuth } from '../auth'
import { BookCard, GenreCard } from '../components/cards'
import { Empty, ErrorBox, Spinner, Stars, useApi } from '../components/ui'

export default function Home() {
  const { isAuth } = useAuth()
  const genres = useApi(() => api.get('/genres?per_page=3'), [])
  const books = useApi(() => api.get('/books?per_page=4'), [])
  const latest = useApi(() => api.get('/reviews?per_page=3&sort=latest'), [])

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Knygų vertinimo platforma</p>
          <h1>Ką skaitysite šį vakarą?</h1>
          <p className="lead">Naršykite žanrus, skaitykite kitų skaitytojų nuomones ir palikite savo įvertinimą kiekvienai perskaitytai knygai.</p>
          <div className="hero-actions">
            <Link to="/books" className="btn btn-primary">Naršyti knygas <ArrowRight size={18} /></Link>
            {!isAuth && <Link to="/register" className="btn btn-ghost">Sukurti paskyrą</Link>}
          </div>
        </div>
        <img className="hero-img" src="/hero.svg" alt="Knygų krūva, arbatos puodelis ir žvaigždutė" />
      </section>

      <section className="steps" aria-label="Kaip tai veikia">
        <div><Search size={22} /><h3>Raskite</h3><p>Ieškokite pagal pavadinimą, autorių ar žanrą.</p></div>
        <div><Star size={22} /><h3>Įvertinkite</h3><p>Skirkite nuo 1 iki 5 žvaigždučių kas pusę balo.</p></div>
        <div><MessageSquareText size={22} /><h3>Aptarkite</h3><p>Parašykite komentarą ir perskaitykite kitų.</p></div>
      </section>

      <section>
        <div className="section-head"><h2>Žanrai</h2><Link to="/genres" className="more">Visi žanrai <ArrowRight size={16} /></Link></div>
        {genres.loading ? <Spinner /> : genres.error ? <ErrorBox error={genres.error} onRetry={genres.reload} /> :
          <div className="grid grid-3">{genres.data.data.map((g) => <GenreCard key={g.id} genre={g} />)}</div>}
      </section>

      <section>
        <div className="section-head"><h2>Knygos</h2><Link to="/books" className="more">Visos knygos <ArrowRight size={16} /></Link></div>
        {books.loading ? <Spinner /> : books.error ? <ErrorBox error={books.error} onRetry={books.reload} /> :
          <div className="grid grid-4">{books.data.data.map((b) => <BookCard key={b.id} book={b} />)}</div>}
      </section>

      <section>
        <div className="section-head"><h2>Naujausi atsiliepimai</h2></div>
        {latest.loading ? <Spinner /> : latest.error ? <ErrorBox error={latest.error} onRetry={latest.reload} /> : latest.data.data.length === 0 ? <Empty>Atsiliepimų dar nėra.</Empty> : (
          <ul className="latest-reviews">
            {latest.data.data.map((r) => (
              <li key={r.id} className="review">
                <div className="review-head">
                  <Link to={`/users/${r.user_id}`} className="review-author">{r.user?.name}</Link>
                  <Stars value={r.rating} />
                </div>
                {r.book && <p className="review-book">apie <Link to={`/genres/${r.book.genre_id}/books/${r.book.id}`}>{r.book.title}</Link></p>}
                {r.comment && <p className="clamp">{r.comment}</p>}
                <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString('lt-LT')}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
