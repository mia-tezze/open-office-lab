const BASE = '/api/movies'

async function request(url, options) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Errore ${res.status}`)
  }
  return res.status === 204 ? null : res.json()
}

export const listMovies = (q = '') => request(`${BASE}?q=${encodeURIComponent(q)}`)
export const getMovie = (id) => request(`${BASE}/${id}`)
export const createMovie = (data) => request(BASE, { method: 'POST', body: JSON.stringify(data) })
export const editMovie = (id, data) => request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const fetchPoster = (id) => request(`${BASE}/${id}/poster`, { method: 'POST' })
export const deleteMovie = (id) => request(`${BASE}/${id}`, { method: 'DELETE' })
