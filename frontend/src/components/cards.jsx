import { Link } from 'react-router-dom'
import { Cover } from './ui'
import { Tags } from 'lucide-react'

export function BookCard({ book }) {
  return (
    <Link to={`/genres/${book.genre_id}/books/${book.id}`} className="book-card">
      <div className="cover-box"><Cover book={book} /></div>
      <div className="book-card-body">
        <h3>{book.title}</h3>
        <p>{book.author}</p>
        {book.genre && <span className="tag">{book.genre.name}</span>}
      </div>
    </Link>
  )
}

export function GenreCard({ genre }) {
  return (
    <Link to={`/genres/${genre.id}`} className="genre-card">
      <span className="genre-icon"><Tags size={22} /></span>
      <h3>{genre.name}</h3>
      <p>{genre.description || 'Aprašymo nėra.'}</p>
    </Link>
  )
}
