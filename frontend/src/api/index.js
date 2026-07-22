import { client } from './client'

export const authApi = {
  register: (username, email, password) =>
    client.post('/auth/register/', { username, email, password }),
  login: (username, password) => client.post('/auth/token/', { username, password }),
}

export const decksApi = {
  listMine: () => client.get('/decks/'),
  listPublic: () => client.get('/decks/public/'),
  get: (id) => client.get(`/decks/${id}/`),
  create: (data) => client.post('/decks/', data),
  update: (id, data) => client.patch(`/decks/${id}/`, data),
  remove: (id) => client.delete(`/decks/${id}/`),
  export: (id, format) =>
    client.get(`/decks/${id}/export/`, { params: { format }, responseType: 'blob' }),
  import: (file, title) => {
    const formData = new FormData()
    formData.append('file', file)
    if (title) formData.append('title', title)
    return client.post('/decks/import/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

export const cardsApi = {
  list: (deckId) => client.get(`/decks/${deckId}/cards/`),
  create: (deckId, data) => client.post(`/decks/${deckId}/cards/`, { deck: deckId, ...data }),
  bulkCreate: (deckId, text) => client.post(`/decks/${deckId}/cards/bulk/`, { text }),
  update: (cardId, data) => client.patch(`/cards/${cardId}/`, data),
  remove: (cardId) => client.delete(`/cards/${cardId}/`),
}

export const studyApi = {
  due: (deckId) => client.get('/study/due/', { params: deckId ? { deck_id: deckId } : {} }),
  review: (cardId, rating) => client.post(`/study/review/${cardId}/`, { rating }),
}

export const statsApi = {
  get: () => client.get('/stats/'),
}
