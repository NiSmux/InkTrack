import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, UserPlus } from 'lucide-react'
import { useAuth } from '../auth'
import { Field, useToast } from '../components/ui'

function useForm(initial, submit, after) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const set = (k) => (e) => setValues({ ...values, [k]: e.target.value })
  const onSubmit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({}); setFormError('')
    try { await submit(values); after() }
    catch (err) { if (err.status === 422) setErrors(err.errors); else setFormError(err.message) }
    finally { setBusy(false) }
  }
  return { values, set, errors, busy, formError, onSubmit }
}

export function LoginPage() {
  const { login } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const from = useLocation().state?.from || '/'
  const f = useForm({ email: '', password: '' }, (v) => login(v.email, v.password), () => { toast('Sėkmingai prisijungta.'); nav(from) })
  return (
    <div className="auth-card">
      <h1>Prisijungimas</h1>
      <form onSubmit={f.onSubmit} noValidate>
        <Field label="El. paštas" name="email" error={f.errors.email}><input id="email" type="email" autoComplete="email" value={f.values.email} onChange={f.set('email')} /></Field>
        <Field label="Slaptažodis" name="password" error={f.errors.password}><input id="password" type="password" autoComplete="current-password" value={f.values.password} onChange={f.set('password')} /></Field>
        {f.formError && <p className="form-error" role="alert">{f.formError.includes('credentials') ? 'Neteisingas el. paštas arba slaptažodis.' : f.formError}</p>}
        <button className="btn btn-primary btn-block" disabled={f.busy}><LogIn size={18} /> {f.busy ? 'Jungiamasi…' : 'Prisijungti'}</button>
      </form>
      <p className="auth-alt">Neturite paskyros? <Link to="/register">Registruokitės</Link></p>
      <p className="demo-hint">Demo: <code>test@example.com</code> / <code>password123</code></p>
    </div>
  )
}

export function RegisterPage() {
  const { register } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const f = useForm({ name: '', email: '', password: '' }, register, () => { toast('Paskyra sukurta.'); nav('/') })
  return (
    <div className="auth-card">
      <h1>Registracija</h1>
      <form onSubmit={f.onSubmit} noValidate>
        <Field label="Vardas" name="name" error={f.errors.name}><input id="name" autoComplete="name" value={f.values.name} onChange={f.set('name')} /></Field>
        <Field label="El. paštas" name="email" error={f.errors.email}><input id="email" type="email" autoComplete="email" value={f.values.email} onChange={f.set('email')} /></Field>
        <Field label="Slaptažodis" name="password" error={f.errors.password} hint="Bent 8 simboliai"><input id="password" type="password" autoComplete="new-password" value={f.values.password} onChange={f.set('password')} /></Field>
        {f.formError && <p className="form-error" role="alert">{f.formError}</p>}
        <button className="btn btn-primary btn-block" disabled={f.busy}><UserPlus size={18} /> {f.busy ? 'Kuriama…' : 'Sukurti paskyrą'}</button>
      </form>
      <p className="auth-alt">Jau turite paskyrą? <Link to="/login">Prisijunkite</Link></p>
    </div>
  )
}
