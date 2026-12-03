import { useEffect, useState, useCallback } from 'react'
import { listMovies, getMovie, createMovie, editMovie, deleteMovie, fetchPoster } from './api.js'

const EMPTY = { title: '', director: '', year: new Date().getFullYear(), genre: '', rating: 7, description: '' }

function MovieForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); onSave(form) }}>
      <label>Titolo<input required value={form.title} onChange={set('title')} /></label>
      <label>Regista<input value={form.director} onChange={set('director')} /></label>
      <div className="row">
        <label>Anno<input type="number" value={form.year} onChange={set('year')} /></label>
        <label>Genere<input value={form.genre} onChange={set('genre')} /></label>
        <label>Voto<input type="number" step="0.1" min="0" max="10" value={form.rating} onChange={set('rating')} /></label>
      </div>
      <label>Descrizione<textarea rows="3" value={form.description} onChange={set('description')} /></label>
      <div className="actions">
        <button type="button" className="ghost" onClick={onCancel}>Annulla</button>
        <button type="submit">Salva</button>
      </div>
    </form>
  )
}

function Modal({ children, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  )
}

export default function App() {
  const [movies, setMovies] = useState([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)   // dettaglio
  const [editing, setEditing] = useState(null)     // film in modifica o EMPTY per nuovo
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try { setMovies(await listMovies(query)); setError('') }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, [query])

  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load])

  const run = async (fn) => {
    try { await fn(); setError(''); await load() } catch (e) { setError(e.message) }
  }

  const openDetail = (id) => run(async () => setSelected(await getMovie(id)))
  const save = (data) => run(async () => {
    data.id ? await editMovie(data.id, data) : await createMovie(data)
    setEditing(null)
  })
  const downloadPoster = (id) => run(async () => setSelected(await fetchPoster(id)))
  const remove = (m) => {
    if (!confirm(`Eliminare "${m.title}"?`)) return
    run(async () => { await deleteMovie(m.id); setSelected(null) })
  }

  return (
    <div className="app">
      <header>
        <h1>🎬 Movies</h1>
        <input className="search" placeholder="Cerca per titolo…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button onClick={() => setEditing(EMPTY)}>+ Nuovo film</button>
      </header>

      {error && <div className="error">{error}</div>}
      {loading && !movies.length ? <p className="muted">Caricamento…</p> : null}
      {!loading && !movies.length && <p className="muted">Nessun film trovato.</p>}

      <ul className="grid">
        {movies.map((m) => (
          <li key={m.id} className="card" onClick={() => openDetail(m.id)}>
            {m.poster && <img className="poster" src={m.poster} alt={`Locandina di ${m.title}`} loading="lazy" referrerPolicy="no-referrer" />}
            <div className="rating">★ {m.rating}</div>
            <h3>{m.title}</h3>
            <p className="muted">{m.director} · {m.year}</p>
            <span className="tag">{m.genre}</span>
            <div className="actions" onClick={(e) => e.stopPropagation()}>
              <button className="ghost" onClick={() => setEditing(m)}>Modifica</button>
              <button className="danger" onClick={() => remove(m)}>Elimina</button>
            </div>
          </li>
        ))}
      </ul>

      {selected && !editing && (
        <Modal onClose={() => setSelected(null)}>
          {selected.poster && <img className="poster detail" src={selected.poster} alt={`Locandina di ${selected.title}`} referrerPolicy="no-referrer" />}
          <h2>{selected.title}</h2>
          <p className="muted">{selected.director} · {selected.year} · {selected.genre} · ★ {selected.rating}</p>
          <p>{selected.description}</p>
          <div className="actions">
            <button className="ghost" onClick={() => setSelected(null)}>Chiudi</button>
            <button className="ghost" onClick={() => downloadPoster(selected.id)}>
              {selected.poster ? 'Aggiorna locandina' : 'Scarica locandina'}
            </button>
            <button onClick={() => setEditing(selected)}>Modifica</button>
          </div>
        </Modal>
      )}

      {editing && (
        <Modal onClose={() => setEditing(null)}>
          <h2>{editing.id ? 'Modifica film' : 'Nuovo film'}</h2>
          <MovieForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  )
}
