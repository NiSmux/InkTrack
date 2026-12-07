import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { BookOpen, Pencil, Plus, Tags, Trash2, Users } from 'lucide-react'
import { api, qs } from '../api'
import { useAuth } from '../auth'
import { ConfirmModal, ErrorBox, Field, Modal, Pagination, Spinner, useApi, useToast } from '../components/ui'

/* Bendras CRUD lentelės bloką naudoja žanrai ir knygos */
function useCrud(path, reload) {
  const toast = useToast()
  const [modal, setModal] = useState(null)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const close = () => { setModal(null); setErrors({}) }
  const run = async (fn, ok) => {
    setBusy(true); setErrors({})
    try { await fn(); toast(ok); close(); reload() }
    catch (e) { if (e.status === 422) setErrors(e.errors); else { toast(e.message, 'err'); close() } }
    finally { setBusy(false) }
  }
  return { modal, setModal, busy, errors, close, run, path }
}

function GenresTab() {
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useApi(() => api.get(`/genres${qs({ page, per_page: 8 })}`), [page])
  const c = useCrud('/genres', reload)
  const [f, setF] = useState({ name: '', description: '' })
  const open = (type, g) => { setF({ name: g?.name || '', description: g?.description || '' }); c.setModal({ type, item: g }) }
  const submit = (e) => {
    e.preventDefault()
    if (c.modal.type === 'create') c.run(() => api.post('/genres', f), 'Žanras sukurtas.')
    else c.run(() => api.put(`/genres/${c.modal.item.id}`, f), 'Žanras atnaujintas.')
  }
  if (loading) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  return (
    <>
      <div className="tab-actions"><button className="btn btn-primary" onClick={() => open('create')}><Plus size={18} /> Naujas žanras</button></div>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>ID</th><th>Pavadinimas</th><th>Aprašymas</th><th><span className="sr-only">Veiksmai</span></th></tr></thead>
        <tbody>{data.data.map((g) => (
          <tr key={g.id}><td>{g.id}</td><td>{g.name}</td><td className="cell-wide">{g.description}</td>
            <td className="cell-actions">
              <button className="icon-btn" aria-label={`Redaguoti ${g.name}`} onClick={() => open('edit', g)}><Pencil size={18} /></button>
              <button className="icon-btn danger" aria-label={`Ištrinti ${g.name}`} onClick={() => c.setModal({ type: 'delete', item: g })}><Trash2 size={18} /></button>
            </td></tr>))}</tbody></table></div>
      <Pagination meta={data.meta} onPage={setPage} />
      <Modal open={c.modal?.type === 'create' || c.modal?.type === 'edit'} title={c.modal?.type === 'edit' ? 'Redaguoti žanrą' : 'Naujas žanras'} onClose={c.close}>
        <form onSubmit={submit} noValidate>
          <Field label="Pavadinimas" name="name" error={c.errors.name}><input id="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Aprašymas" name="description" error={c.errors.description}><textarea id="description" rows="3" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={c.close}>Atšaukti</button><button className="btn btn-primary" disabled={c.busy}>Išsaugoti</button></div>
        </form>
      </Modal>
      <ConfirmModal open={c.modal?.type === 'delete'} title="Ištrinti žanrą?" message={`Žanras „${c.modal?.item?.name}“ ir visos jo knygos bus ištrintos.`} busy={c.busy} onClose={c.close}
        onConfirm={() => c.run(() => api.del(`/genres/${c.modal.item.id}`), 'Žanras ištrintas.')} />
    </>
  )
}

function BooksTab() {
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useApi(() => api.get(`/books${qs({ page, per_page: 8 })}`), [page])
  const genres = useApi(() => api.get('/genres?per_page=100'), [])
  const c = useCrud('/books', reload)
  const empty = { genre_id: '', title: '', author: '', description: '' }
  const [f, setF] = useState(empty)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [fileErr, setFileErr] = useState('')
  const open = (type, b) => {
    setF(b ? { genre_id: b.genre_id, title: b.title, author: b.author, description: b.description || '' } : empty)
    setFile(null); setFileErr(''); setPreview(b?.cover_image || null); c.setModal({ type, item: b })
  }
  useEffect(() => { // peržiūra pasirinktam failui
    if (!file) return
    const url = URL.createObjectURL(file); setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const submit = (e) => {
    e.preventDefault()
    if (file && file.size > 2 * 1024 * 1024) { setFileErr('Failas per didelis (daugiausia 2 MB).'); return }
    setFileErr('')
    const body = { ...f, genre_id: f.genre_id ? Number(f.genre_id) : null, description: f.description || null }
    // 1) išsaugome knygą, 2) jei pasirinktas failas – įkeliame viršelį (multipart)
    const save = async () => {
      const book = c.modal.type === 'create' ? await api.post('/books', body) : await api.put(`/books/${c.modal.item.id}`, body)
      if (file) { const fd = new FormData(); fd.append('cover', file); await api.post(`/books/${book.id}/cover`, fd) }
    }
    c.run(save, c.modal.type === 'create' ? 'Knyga sukurta.' : 'Knyga atnaujinta.')
  }
  if (loading) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <>
      <div className="tab-actions"><button className="btn btn-primary" onClick={() => open('create')}><Plus size={18} /> Nauja knyga</button></div>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>ID</th><th>Pavadinimas</th><th>Autorius</th><th>Žanras</th><th><span className="sr-only">Veiksmai</span></th></tr></thead>
        <tbody>{data.data.map((b) => (
          <tr key={b.id}><td>{b.id}</td><td>{b.title}</td><td>{b.author}</td><td>{b.genre?.name}</td>
            <td className="cell-actions">
              <button className="icon-btn" aria-label={`Redaguoti ${b.title}`} onClick={() => open('edit', b)}><Pencil size={18} /></button>
              <button className="icon-btn danger" aria-label={`Ištrinti ${b.title}`} onClick={() => c.setModal({ type: 'delete', item: b })}><Trash2 size={18} /></button>
            </td></tr>))}</tbody></table></div>
      <Pagination meta={data.meta} onPage={setPage} />
      <Modal open={c.modal?.type === 'create' || c.modal?.type === 'edit'} title={c.modal?.type === 'edit' ? 'Redaguoti knygą' : 'Nauja knyga'} onClose={c.close}>
        <form onSubmit={submit} noValidate>
          <Field label="Žanras" name="genre_id" error={c.errors.genre_id}>
            <select id="genre_id" value={f.genre_id} onChange={set('genre_id')}><option value="">Pasirinkite…</option>{genres.data?.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          </Field>
          <Field label="Pavadinimas" name="title" error={c.errors.title}><input id="title" value={f.title} onChange={set('title')} /></Field>
          <Field label="Autorius" name="author" error={c.errors.author}><input id="author" value={f.author} onChange={set('author')} /></Field>
          <Field label="Aprašymas" name="description" error={c.errors.description}><textarea id="description" rows="3" value={f.description} onChange={set('description')} /></Field>
          <Field label="Viršelis (nuotrauka)" name="cover" error={c.errors.cover || fileErr} hint="JPG, PNG, WebP ar GIF iki 2 MB. Neįkėlus viršelis sugeneruojamas.">
            <input id="cover" className="file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setFile(e.target.files[0] || null)} />
            {preview && <div className="cover-preview"><img src={preview} alt="Viršelio peržiūra" /></div>}
          </Field>
          <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={c.close}>Atšaukti</button><button className="btn btn-primary" disabled={c.busy}>Išsaugoti</button></div>
        </form>
      </Modal>
      <ConfirmModal open={c.modal?.type === 'delete'} title="Ištrinti knygą?" message={`Knyga „${c.modal?.item?.title}“ ir jos atsiliepimai bus ištrinti.`} busy={c.busy} onClose={c.close}
        onConfirm={() => c.run(() => api.del(`/books/${c.modal.item.id}`), 'Knyga ištrinta.')} />
    </>
  )
}

function UsersTab() {
  const { user: me } = useAuth()
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useApi(() => api.get(`/users${qs({ page, per_page: 8 })}`), [page])
  const toast = useToast()
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const setRole = async (u, role) => {
    try { await api.put(`/users/${u.id}/role`, { role }); toast(`Naudotojo ${u.name} rolė: ${role}. Įsigalios po jo kito prisijungimo ar žetono atnaujinimo.`); reload() }
    catch (e) { toast(e.message, 'err') }
  }
  const remove = async () => {
    setBusy(true)
    try { await api.del(`/users/${del.id}`); toast('Naudotojas ištrintas.'); setDel(null); reload() }
    catch (e) { toast(e.message, 'err'); setDel(null) } finally { setBusy(false) }
  }
  if (loading) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  return (
    <>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>ID</th><th>Vardas</th><th>El. paštas</th><th>Rolė</th><th><span className="sr-only">Veiksmai</span></th></tr></thead>
        <tbody>{data.data.map((u) => (
          <tr key={u.id}><td>{u.id}</td><td>{u.name}</td><td>{u.email}</td>
            <td>
              <select aria-label={`Rolė: ${u.name}`} value={u.role} disabled={u.id === me.id} onChange={(e) => setRole(u, e.target.value)}>
                <option value="user">user</option><option value="moderator">moderator</option><option value="admin">admin</option>
              </select>
            </td>
            <td className="cell-actions"><button className="icon-btn danger" disabled={u.id === me.id} aria-label={`Ištrinti ${u.name}`} onClick={() => setDel(u)}><Trash2 size={18} /></button></td></tr>))}</tbody></table></div>
      <Pagination meta={data.meta} onPage={setPage} />
      <ConfirmModal open={!!del} title="Ištrinti naudotoją?" message={`Paskyra ${del?.email} ir jos atsiliepimai bus ištrinti.`} busy={busy} onClose={() => setDel(null)} onConfirm={remove} />
    </>
  )
}

export default function AdminPage() {
  const { isAdmin, isAuth } = useAuth()
  const [tab, setTab] = useState('genres')
  if (!isAuth) return <Navigate to="/login" state={{ from: '/admin' }} replace />
  if (!isAdmin) return <ErrorBox error={{ message: 'Šis skyrius skirtas tik administratoriams (403).' }} />
  const tabs = [['genres', 'Žanrai', Tags], ['books', 'Knygos', BookOpen], ['users', 'Naudotojai', Users]]
  return (
    <>
      <div className="page-head"><h1>Valdymas</h1><p>Žanrų, knygų ir naudotojų administravimas.</p></div>
      <div className="tabs" role="tablist">
        {tabs.map(([k, label, Icon]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}><Icon size={18} />{label}</button>
        ))}
      </div>
      {tab === 'genres' && <GenresTab />}{tab === 'books' && <BooksTab />}{tab === 'users' && <UsersTab />}
    </>
  )
}
