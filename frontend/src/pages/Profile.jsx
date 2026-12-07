import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Save, ShieldCheck } from 'lucide-react'
import { api } from '../api'
import { useAuth } from '../auth'
import { Empty, ErrorBox, Field, Spinner, Stars, useApi, useToast } from '../components/ui'

// Viešas profilis: sudaromas iš naudotojo, jo atsiliepimų ir knygų
export function ProfilePage() {
  const { id } = useParams()
  const { data, error, loading, reload } = useApi(() => api.get(`/users/${id}`), [id])
  if (loading) return <Spinner />
  if (error) return <ErrorBox error={error.status === 404 ? { message: 'Naudotojas nerastas.' } : error} onRetry={reload} />
  return (
    <>
      <div className="profile-head">
        <span className="avatar" aria-hidden="true">{data.name.slice(0, 1).toUpperCase()}</span>
        <div><h1>{data.name}</h1><span className="tag"><ShieldCheck size={14} /> {data.role}</span>
          <p className="muted">Narys nuo {new Date(data.created_at).toLocaleDateString('lt-LT')}</p></div>
      </div>
      <div className="section-head"><h2>Atsiliepimai ({data.reviews.length})</h2></div>
      {data.reviews.length === 0 ? <Empty>Šis naudotojas atsiliepimų dar nerašė.</Empty> : (
        <ul className="reviews">
          {data.reviews.map((r) => (
            <li key={r.id} className="review">
              <div className="review-head">
                {r.book ? <Link to={`/genres/${r.book.genre_id}/books/${r.book.id}`} className="review-author">{r.book.title}</Link> : <span>Knyga pašalinta</span>}
                <Stars value={r.rating} />
              </div>
              {r.book && <p className="muted">{r.book.author}</p>}
              {r.comment && <p>{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// Savo profilio redagavimas
export function AccountPage() {
  const { user, role, updateUser, isAuth } = useAuth()
  const toast = useToast()
  const [v, setV] = useState({ name: user?.name || '', email: user?.email || '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  if (!isAuth) return <Navigate to="/login" state={{ from: '/account' }} replace />

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({})
    const body = { name: v.name, email: v.email }
    if (v.password) body.password = v.password
    try {
      const u = await api.put(`/users/${user.id}`, body)
      updateUser({ ...user, ...u }); setV({ ...v, password: '' }); toast('Profilis atnaujintas.')
    } catch (err) { if (err.status === 422) setErrors(err.errors); else toast(err.message, 'err') }
    finally { setBusy(false) }
  }
  return (
    <div className="auth-card wide">
      <h1>Mano paskyra</h1>
      <p className="muted">Rolė: <strong>{role}</strong> · <Link to={`/users/${user.id}`}>Mano viešas profilis</Link></p>
      <form onSubmit={submit} noValidate>
        <Field label="Vardas" name="name" error={errors.name}><input id="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <Field label="El. paštas" name="email" error={errors.email}><input id="email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field>
        <Field label="Naujas slaptažodis" name="password" error={errors.password} hint="Palikite tuščią, jei nekeičiate"><input id="password" type="password" autoComplete="new-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /></Field>
        <button className="btn btn-primary" disabled={busy}><Save size={18} /> {busy ? 'Saugoma…' : 'Išsaugoti'}</button>
      </form>
    </div>
  )
}

export function NotFoundPage() {
  return <div className="state-box"><h1>404</h1><p>Tokio puslapio nėra.</p><Link className="btn btn-primary" to="/">Į pradžią</Link></div>
}
