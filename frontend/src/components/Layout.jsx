import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUp, BookOpen, Library, LogIn, LogOut, Menu, MessageSquareText, Search, Settings2, Tags, UserPlus, UserRound, X } from 'lucide-react'
import { useAuth } from '../auth'
import { useToast } from './ui'

export default function Layout() {
  const { isAuth, isAdmin, isModerator, user, role, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const loc = useLocation()
  const nav = useNavigate()
  const toast = useToast()

  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }) }, [loc.pathname])

  const search = (e) => { e.preventDefault(); nav(`/books${q ? `?search=${encodeURIComponent(q)}` : ''}`); setQ('') }
  const out = async () => { await logout(); toast('Atsijungta. Žetonai pašalinti.'); nav('/') }
  const cls = ({ isActive }) => (isActive ? 'active' : undefined)

  return (
    <>
      <a href="#main" className="skip">Pereiti prie turinio</a>
      <header className="site-header">
        <div className="container header-row">
          <Link to="/" className="brand" aria-label="InkTrack pagrindinis puslapis">
            <BookOpen size={26} /><span>InkTrack</span>
          </Link>
          <button className="menu-toggle" aria-expanded={open} aria-controls="main-nav" aria-label={open ? 'Uždaryti meniu' : 'Atidaryti meniu'} onClick={() => setOpen(!open)}>
            {open ? <X size={26} /> : <Menu size={26} />}
          </button>
          <nav id="main-nav" className={`main-nav ${open ? 'open' : ''}`} aria-label="Pagrindinis meniu">
            <NavLink to="/" end className={cls}><Library size={18} />Pradžia</NavLink>
            <NavLink to="/genres" className={cls}><Tags size={18} />Žanrai</NavLink>
            <NavLink to="/books" className={cls}><BookOpen size={18} />Knygos</NavLink>
            {isModerator && <NavLink to="/moderation" className={cls}><MessageSquareText size={18} />Atsiliepimai</NavLink>}
            {isAdmin && <NavLink to="/admin" className={cls}><Settings2 size={18} />Valdymas</NavLink>}
            <form className="header-search" onSubmit={search} role="search">
              <Search size={16} aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ieškoti knygų" aria-label="Ieškoti knygų" />
            </form>
            <div className="nav-user">
              {isAuth ? (
                <>
                  <NavLink to="/account" className="nav-chip"><UserRound size={18} />{user?.name}<em>{role}</em></NavLink>
                  <button className="nav-outline" onClick={out}><LogOut size={16} />Atsijungti</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="nav-outline"><LogIn size={16} />Prisijungti</Link>
                  <Link to="/register" className="nav-solid"><UserPlus size={16} />Registruotis</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main id="main" className="site-main">
        <div className="container page"><Outlet /></div>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <p className="footer-brand"><BookOpen size={20} /> InkTrack</p>
            <p className="footer-text">Knygų vertinimo platforma: raskite, įvertinkite ir aptarkite knygas.</p>
          </div>
          <div>
            <h3>Naršyti</h3>
            <ul>
              <li><Link to="/genres">Žanrai</Link></li>
              <li><Link to="/books">Visos knygos</Link></li>
              <li><Link to="/login">Prisijungimas</Link></li>
            </ul>
          </div>
          <div>
            <h3>Apie projektą</h3>
            <ul>
              <li>Saityno taikomųjų programų kursas</li>
              <li>React + Laravel REST API</li>
            </ul>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} InkTrack</span>
          <button className="footer-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={14} /> Į viršų</button>
        </div>
      </footer>
    </>
  )
}
