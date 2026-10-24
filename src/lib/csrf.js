const CSRF_TOKEN_KEY = 'dc_csrf_token'

export function getCsrfToken() {
  let token = sessionStorage.getItem(CSRF_TOKEN_KEY)
  if (!token) {
    token = generateNonce()
    sessionStorage.setItem(CSRF_TOKEN_KEY, token)
  }
  return token
}

export function validateCsrfToken(token) {
  const storedToken = sessionStorage.getItem(CSRF_TOKEN_KEY)
  return storedToken && storedToken === token
}

export function clearCsrfToken() {
  sessionStorage.removeItem(CSRF_TOKEN_KEY)
}

function generateNonce() {
  const arr = new Uint8Array(32)
  crypto.getRandomValues(arr)
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('')
}

export function withCsrfToken(data = {}) {
  return {
    ...data,
    _csrf: getCsrfToken()
  }
}
