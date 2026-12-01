import { apiFetch } from './api'

export async function fetchTopPlayers(count) {
  const response = await apiFetch(
    '/api/games/tic_tac_toe_ultimate/ranking/?page_size=' + count
  )
  if (!response.ok) {
    return []
  }
  const data = await response.json()
  return data.results
}

export async function fetchPlayerStats(username) {
  let page = 1
  let position = 0

  while (true) {
    const response = await apiFetch(
      '/api/games/tic_tac_toe_ultimate/ranking/?page_size=100&page=' + page
    )
    if (!response.ok) {
      return null
    }
    const data = await response.json()

    const index = data.results.findIndex((entry) => entry.username === username)
    if (index !== -1) {
      return { wins: data.results[index].wins, rank: position + index + 1 }
    }

    if (!data.next) {
      return { wins: 0, rank: null }
    }
    position += data.results.length
    page += 1
  }
}
