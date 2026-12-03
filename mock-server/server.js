import express from 'express'

const app = express()
app.use(express.json())

let nextId = 7
let movies = [
  { id: 1, title: 'Inception', director: 'Christopher Nolan', year: 2010, genre: 'Sci-Fi', rating: 8.8, description: 'Un ladro entra nei sogni delle persone per rubare segreti.' },
  { id: 2, title: 'Il Padrino', director: 'Francis Ford Coppola', year: 1972, genre: 'Crime', rating: 9.2, description: 'La saga della famiglia mafiosa Corleone.' },
  { id: 3, title: 'Pulp Fiction', director: 'Quentin Tarantino', year: 1994, genre: 'Crime', rating: 8.9, description: 'Storie intrecciate di criminali a Los Angeles.' },
  { id: 4, title: 'La vita è bella', director: 'Roberto Benigni', year: 1997, genre: 'Drammatico', rating: 8.6, description: 'Un padre protegge il figlio dagli orrori di un campo di concentramento.' },
  { id: 5, title: 'Matrix', director: 'Lana e Lilly Wachowski', year: 1999, genre: 'Sci-Fi', rating: 8.7, description: 'Un hacker scopre la vera natura della realtà.' },
  { id: 6, title: 'Interstellar', director: 'Christopher Nolan', year: 2014, genre: 'Sci-Fi', rating: 8.7, description: 'Esploratori viaggiano attraverso un wormhole per salvare l\'umanità.' }
]

const pick = (b) => ({
  title: b.title, director: b.director, year: Number(b.year),
  genre: b.genre, rating: Number(b.rating), description: b.description,
  poster: b.poster || null, imdbId: b.imdbId || null
})

const UA = { 'User-Agent': 'open-office-lab/1.0' }

async function findImdb(title, year) {
  const q = encodeURIComponent(title.toLowerCase())
  const res = await fetch(`https://v2.sg.media-imdb.com/suggestion/i/${q}.json`, { headers: UA })
  if (!res.ok) throw new Error(`IMDb ${res.status}`)
  const feats = ((await res.json()).d || []).filter(r => r.q === 'feature' && r.i?.imageUrl)
  const hit = feats.find(r => r.y === year) || feats[0]
  return hit ? { poster: hit.i.imageUrl, imdbId: hit.id } : null
}

async function findWikipedia(title) {
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers: UA })
  if (!res.ok) return null
  const src = (await res.json()).thumbnail?.source
  return src ? { poster: src, imdbId: null } : null
}

app.get('/api/movies', (req, res) => {
  const q = (req.query.q || '').toString().toLowerCase()
  res.json(q ? movies.filter(m => m.title.toLowerCase().includes(q)) : movies)
})

app.get('/api/movies/:id', (req, res) => {
  const m = movies.find(m => m.id === Number(req.params.id))
  m ? res.json(m) : res.status(404).json({ error: 'Film non trovato' })
})

app.post('/api/movies', (req, res) => {
  if (!req.body.title) return res.status(400).json({ error: 'title obbligatorio' })
  const m = { id: nextId++, ...pick(req.body) }
  movies.push(m)
  res.status(201).json(m)
})

app.put('/api/movies/:id', (req, res) => {
  const i = movies.findIndex(m => m.id === Number(req.params.id))
  if (i < 0) return res.status(404).json({ error: 'Film non trovato' })
  movies[i] = { ...movies[i], ...pick({ ...movies[i], ...req.body }) }
  res.json(movies[i])
})

app.post('/api/movies/:id/poster', async (req, res) => {
  const i = movies.findIndex(m => m.id === Number(req.params.id))
  if (i < 0) return res.status(404).json({ error: 'Film non trovato' })
  const { title, year } = movies[i]
  try {
    let found = null
    try { found = await findImdb(title, year) } catch { /* fallback */ }
    found = found || await findWikipedia(title)
    if (!found) return res.status(404).json({ error: 'Locandina non trovata' })
    movies[i] = { ...movies[i], ...found }
    res.json(movies[i])
  } catch {
    res.status(502).json({ error: 'Servizio locandine non raggiungibile' })
  }
})

app.delete('/api/movies/:id', (req, res) => {
  const before = movies.length
  movies = movies.filter(m => m.id !== Number(req.params.id))
  before === movies.length ? res.status(404).json({ error: 'Film non trovato' }) : res.status(204).end()
})

app.listen(3001, () => console.log('Mock server su http://localhost:3001/api/movies'))
