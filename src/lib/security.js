/**
 * Security utilities untuk DreamCampus
 * - Normalisasi input teks
 * - Validasi URL aman (https:, http: hanya dev, atau path relatif /...)
 * - Rate limiting (client-side UX guard)
 * - Helper pesan error aman
 */

// ─── Normalisasi teks: hapus karakter kontrol, trim, batasi panjang ──────────
export function sanitizeText(input, max = 500) {
  if (typeof input !== 'string') return ''
  const limit = Number.isFinite(max) && max > 0 ? Math.floor(max) : 500
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, limit)
}

// ─── Validasi URL — https: di produksi, http: hanya saat dev, opsional path relatif ──
export function isSafeUrl(url, options = {}) {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false

  const {
    allowRelative = false,
    allowHttp = Boolean(globalThis.__DC_IS_DEV__),
  } = options

  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:') return true
    if (allowHttp && parsed.protocol === 'http:') return true
    return false
  } catch {
    return false
  }
}

// ─── Sanitasi URL untuk atribut href ─────────────────────────────────────────
export function sanitizeUrl(url, options = {}) {
  if (!isSafeUrl(url, options)) return '#'
  return url.trim()
}

// ─── Validasi angka ──────────────────────────────────────────────────────────
export function sanitizeNumber(val, min = 0, max = 100) {
  const n = parseFloat(val)
  if (isNaN(n)) return null
  return Math.min(max, Math.max(min, n))
}

// ─── Client-side rate limiter (UX guard, bukan batas keamanan server) ───────
const rateLimitMap = new Map()

/**
 * @param {string} key  Unique action key (e.g. 'search', 'prediction')
 * @param {number} maxCalls  Max calls allowed in window
 * @param {number} windowMs  Time window in ms
 * @returns {boolean} true = allowed, false = rate limited
 */
export function checkRateLimit(key, maxCalls = 10, windowMs = 60000) {
  const now = Date.now()
  const entry = rateLimitMap.get(key) || { calls: [], blocked: false }

  entry.calls = entry.calls.filter(t => now - t < windowMs)

  if (entry.calls.length >= maxCalls) {
    entry.blocked = true
    rateLimitMap.set(key, entry)
    return false
  }

  entry.calls.push(now)
  entry.blocked = false
  rateLimitMap.set(key, entry)
  return true
}

export function getRateLimitRemaining(key, maxCalls = 10, windowMs = 60000) {
  const now = Date.now()
  const entry = rateLimitMap.get(key)
  if (!entry) return maxCalls
  const active = entry.calls.filter(t => now - t < windowMs)
  return Math.max(0, maxCalls - active.length)
}

// ─── Helper pesan error aman (detail hanya di console saat DEV) ──────────────
export function getSafeErrorMessage(err, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
  if (globalThis.__DC_IS_DEV__ && err) {
    console.error('[Dev Error Detail]', err)
  }
  return fallback
}

// ─── Sanitasi preferensi rekomendasi ─────────────────────────────────────────
export function sanitizePreferences(prefs = {}) {
  return {
    majorInterest: sanitizeText(prefs.majorInterest || ''),
    itInterests: (prefs.itInterests || []).filter(f => typeof f === 'string').map(f => sanitizeText(f, 100)).slice(0, 10),
    location: sanitizeText(prefs.location || '', 100),
    accreditation: sanitizeText(prefs.accreditation || '', 50),
    tuitionRange: sanitizeText(prefs.tuitionRange || '', 50),
  }
}
