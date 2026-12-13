import { getCsrfToken } from './csrf'

let onAuthExpired = null
let refreshPromise = null

export function setOnAuthExpired(fn) {
  onAuthExpired = fn
}

export function triggerAuthExpired() {
  if (onAuthExpired) {
    onAuthExpired()
  }
}

export function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh/', {
      method: 'POST',
      headers: { 'X-CSRFToken': getCsrfToken() },
    }).finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

const REFRESH_MARGIN_SECONDS = 30

function accessTokenExpiresSoon() {
  const match = document.cookie.match(/(?:^|;\s*)access_expires=(\d+)/)
  if (!match) {
    return false
  }
  return Number(match[1]) - Date.now() / 1000 < REFRESH_MARGIN_SECONDS
}

export async function ensureFreshAccessToken() {
  if (!accessTokenExpiresSoon()) {
    return true
  }
  let refreshResponse
  try {
    refreshResponse = await refreshAccessToken()
  } catch {
    // intended: the server did not answer, we do not know if the session is gone, so do not log out yet
    return true
  }

  if (refreshResponse.status === 401) {
    triggerAuthExpired()
    return false
  }
  return true
}

export async function apiFetch(url, options) {
  const sessionAlive = await ensureFreshAccessToken()
  if (!sessionAlive) {
    return fetch(url, options)
  }

  const response = await fetch(url, options)
  if (response.status !== 401) {
    return response
  }

  const refreshResponse = await refreshAccessToken()
  if (!refreshResponse.ok) {
    triggerAuthExpired()
    return response
  }

  return fetch(url, options)
}
