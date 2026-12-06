import { supabase } from './supabase'
import { MOCK_STATS } from './mockData'
import { invalidateCampusAndMajorQueries } from './queryClient'

const CAMPUS_LIST_COLUMNS =
  'id, name, short_name, location, province, type, accreditation, min_tuition, max_tuition, it_focus, featured, logo_url'
const CAMPUS_DETAIL_COLUMNS =
  'id, name, short_name, location, province, type, accreditation, min_tuition, max_tuition, established_year, student_count, website, description, it_focus, featured, logo_url'
const MAJOR_LIST_COLUMNS =
  'id, campus_id, name, degree, accreditation, tuition_per_semester, it_fields, campuses(name, short_name)'

// ─── Campus ────────────────────────────────────────────────────────
export async function getCampuses({ page, perPage, search, province, accreditation, type, itField } = {}) {
  const isPaginated = Number.isInteger(page) && Number.isInteger(perPage)
  let query = supabase
    .from('campuses')
    .select(CAMPUS_LIST_COLUMNS, isPaginated ? { count: 'exact' } : undefined)
    .is('deleted_at', null)

  if (search) {
    const q = search.trim()
    if (q) query = query.or(`name.ilike.%${q}%,short_name.ilike.%${q}%,location.ilike.%${q}%`)
  }
  if (province && province !== 'Semua Provinsi') query = query.eq('province', province)
  if (accreditation && accreditation !== 'any')  query = query.eq('accreditation', accreditation)
  if (type && type !== 'all')                    query = query.eq('type', type)
  if (itField && itField !== 'all')              query = query.contains('it_focus', [itField])

  query = query.order('name')

  if (isPaginated) {
    const from = (page - 1) * perPage
    const to   = from + perPage - 1
    query = query.range(from, to)
  }

  const { data, error, count } = await query
  return { data, error, count }
}

export async function getFeaturedCampuses() {
  const { data, error } = await supabase
    .from('campuses')
    .select(CAMPUS_LIST_COLUMNS)
    .is('deleted_at', null)
    .eq('featured', true)
    .limit(6)
  return { data, error }
}

export async function getCampusById(id) {
  const { data, error } = await supabase
    .from('campuses')
    .select(CAMPUS_DETAIL_COLUMNS)
    .is('deleted_at', null)
    .eq('id', id)
    .single()
  return { data, error }
}

export async function createCampus(campusData) {
  const { data, error } = await supabase.from('campuses').insert(campusData).select(CAMPUS_DETAIL_COLUMNS).single()
  if (!error) invalidateCampusAndMajorQueries()
  return { data, error }
}

export async function updateCampus(id, campusData) {
  const { data, error } = await supabase.from('campuses').update(campusData).eq('id', id).select(CAMPUS_DETAIL_COLUMNS).single()
  if (!error) invalidateCampusAndMajorQueries()
  return { data, error }
}

export async function deleteCampus(id) {
  const { data: { user } } = await supabase.auth.getUser()
  const { error } = await supabase
    .from('campuses')
    .update({ deleted_at: new Date().toISOString(), deleted_by: user?.id || null })
    .eq('id', id)
  if (!error) {
    invalidateCampusAndMajorQueries()
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dc-recycle-bin-changed'))
  }
  return { error }
}

/**
 * Soft-delete SEMUA kampus beserta semua jurusan terkait ke Recycle Bin.
 */
export async function deleteAllCampuses() {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    const deletedPayload = { deleted_at: new Date().toISOString(), deleted_by: user?.id || null }

    const { error: majorErr } = await supabase
      .from('majors')
      .update(deletedPayload)
      .is('deleted_at', null)
    if (majorErr) return { error: majorErr }

    const { error: campusErr } = await supabase
      .from('campuses')
      .update(deletedPayload)
      .is('deleted_at', null)
    if (!campusErr) {
      invalidateCampusAndMajorQueries()
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('dc-recycle-bin-changed'))
    }
    return { error: campusErr }
  } catch (err) {
    if (import.meta.env.DEV) console.error('deleteAllCampuses error:', err)
    return { error: { message: 'Terjadi kesalahan saat menghapus semua kampus' } }
  }
}

export async function restoreCampus(id) {
  const { error } = await supabase
    .from('campuses')
    .update({ deleted_at: null, deleted_by: null })
    .eq('id', id)
  if (!error) {
    invalidateCampusAndMajorQueries()
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dc-recycle-bin-changed'))
  }
  return { error }
}

export async function permanentDeleteCampus(id) {
  const { error } = await supabase.from('campuses').delete().eq('id', id)
  if (!error) {
    invalidateCampusAndMajorQueries()
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dc-recycle-bin-changed'))
  }
  return { error }
}

// ─── Majors ────────────────────────────────────────────────────────
export async function getMajors(campusId = null, { page, perPage, search, degree } = {}) {
  const isPaginated = Number.isInteger(page) && Number.isInteger(perPage)
  let query = supabase
    .from('majors')
    .select(MAJOR_LIST_COLUMNS, isPaginated ? { count: 'exact' } : undefined)
    .is('deleted_at', null)
  if (campusId && campusId !== 'all') query = query.eq('campus_id', campusId)
  if (degree && degree !== 'all')     query = query.eq('degree', degree)
  if (search) {
    const q = search.trim()
    if (q) query = query.ilike('name', `%${q}%`)
  }
  query = query.order('name')
  if (isPaginated) {
    const from = (page - 1) * perPage
    const to   = from + perPage - 1
    query = query.range(from, to)
  }
  const { data, error, count } = await query
  return { data, error, count }
}

export async function createMajor(majorData) {
  const { data, error } = await supabase.from('majors').insert(majorData).select(MAJOR_LIST_COLUMNS).single()
  if (!error) invalidateCampusAndMajorQueries()
  return { data, error }
}

export async function updateMajor(id, majorData) {
  const { data, error } = await supabase.from('majors').update(majorData).eq('id', id).select(MAJOR_LIST_COLUMNS).single()
  if (!error) invalidateCampusAndMajorQueries()
  return { data, error }
}

export async function deleteMajor(id) {
  const { data: { user } } = await supabase.auth.getUser()
  const { error } = await supabase
    .from('majors')
    .update({ deleted_at: new Date().toISOString(), deleted_by: user?.id || null })
    .eq('id', id)
  if (!error) {
    invalidateCampusAndMajorQueries()
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dc-recycle-bin-changed'))
  }
  return { error }
}

/**
 * Soft-delete SEMUA jurusan ke Recycle Bin.
 */
export async function deleteAllMajors() {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase
      .from('majors')
      .update({ deleted_at: new Date().toISOString(), deleted_by: user?.id || null })
      .is('deleted_at', null)
    if (!error) {
      invalidateCampusAndMajorQueries()
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('dc-recycle-bin-changed'))
    }
    return { error }
  } catch (err) {
    if (import.meta.env.DEV) console.error('deleteAllMajors error:', err)
    return { error: { message: 'Terjadi kesalahan saat menghapus semua jurusan' } }
  }
}

export async function restoreMajor(id) {
  const { error } = await supabase
    .from('majors')
    .update({ deleted_at: null, deleted_by: null })
    .eq('id', id)
  if (!error) {
    invalidateCampusAndMajorQueries()
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dc-recycle-bin-changed'))
  }
  return { error }
}

export async function permanentDeleteMajor(id) {
  const { error } = await supabase.from('majors').delete().eq('id', id)
  if (!error) {
    invalidateCampusAndMajorQueries()
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dc-recycle-bin-changed'))
  }
  return { error }
}

// ─── Stats (via aggregate RPC get_dashboard_stats) ─────────────────
export async function getDashboardStats() {
  const { data, error } = await supabase.rpc('get_dashboard_stats')

  if (error || !data) {
    if (import.meta.env.DEV && error) console.error('getDashboardStats RPC error:', error)
    return { data: MOCK_STATS, error }
  }

  return {
    data: {
      total_campuses: data.total_campuses || 0,
      total_majors:   data.total_majors   || 0,
      total_searches: data.total_searches || 0,
      monthly_searches: data.monthly_searches?.length ? data.monthly_searches : MOCK_STATS.monthly_searches,
      top_recommended:  data.top_recommended?.length  ? data.top_recommended  : MOCK_STATS.top_recommended,
      it_interests:     data.it_interests?.length     ? data.it_interests     : MOCK_STATS.it_interests,
    },
    error: null,
  }
}

// ─── Log recommendation ────────────────────────────────────────────
export async function logRecommendation(preferences, results) {
  const { error } = await supabase.from('recommendations_log').insert({
    it_interests: preferences.itInterests || [],
    location: preferences.location || null,
    accreditation: preferences.accreditation || null,
    tuition_range: preferences.tuitionRange || null,
    result_count: results.length,
    top_campus_id: results[0]?.id || null,
  })
  return { error }
}

// ─── Auth ──────────────────────────────────────────────────────────
export async function adminLogin(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  return { data, error }
}
export async function adminLogout() {
  const { error } = await supabase.auth.signOut()
  return { error }
}
export async function getAdminSession() {
  const { data: { session }, error } = await supabase.auth.getSession()
  return { session, error }
}

// ─── File upload (logo kampus) ─────────────────────────────────────
const ALLOWED_LOGO_MIME = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}
const MAX_LOGO_SIZE_BYTES = 1 * 1024 * 1024 // 1 MB

export async function validateLogoFile(file) {
  if (!file) return { valid: false, error: 'File logo tidak ditemukan.' }

  const ext = ALLOWED_LOGO_MIME[file.type]
  if (!ext) {
    return { valid: false, error: 'Format logo harus PNG, JPG, atau WEBP (SVG tidak diizinkan).' }
  }

  if (file.size > MAX_LOGO_SIZE_BYTES) {
    return { valid: false, error: 'Ukuran logo maksimal 1 MB.' }
  }

  try {
    const headerBuffer = await file.slice(0, 12).arrayBuffer()
    const bytes = new Uint8Array(headerBuffer)

    const isPng =
      bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
    const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    const isWebp =
      bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50

    if ((ext === 'png' && !isPng) || (ext === 'jpg' && !isJpeg) || (ext === 'webp' && !isWebp)) {
      return { valid: false, error: 'Isi file tidak sesuai dengan format gambar yang dipilih.' }
    }
  } catch (err) {
    if (import.meta.env.DEV) console.error('Magic bytes check failed:', err)
    return { valid: false, error: 'Gagal memvalidasi file gambar.' }
  }

  return { valid: true, ext }
}

function extractStoragePath(publicUrl, bucketName) {
  if (!publicUrl || typeof publicUrl !== 'string') return null
  const marker = `/storage/v1/object/public/${bucketName}/`
  const idx = publicUrl.indexOf(marker)
  if (idx === -1) return null
  return decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0])
}

async function resizeImageMax256(file) {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    return file
  }
  try {
    const bitmap = await createImageBitmap(file)
    const maxDim = 256
    if (bitmap.width <= maxDim && bitmap.height <= maxDim) {
      bitmap.close?.()
      return file
    }
    const scale = Math.min(maxDim / bitmap.width, maxDim / bitmap.height)
    const targetW = Math.max(1, Math.round(bitmap.width * scale))
    const targetH = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      bitmap.close?.()
      return file
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH)
    bitmap.close?.()

    const blob = await new Promise(resolve => canvas.toBlob(resolve, file.type, 0.9))
    if (!blob) return file
    return new File([blob], file.name, { type: file.type })
  } catch {
    return file
  }
}

export async function uploadLogo(file, campusId, oldLogoUrl = '') {
  const check = await validateLogoFile(file)
  if (!check.valid) {
    return { url: null, error: { message: check.error } }
  }

  const processedFile = await resizeImageMax256(file)
  const randomId = crypto.randomUUID()
  const fileName = `${campusId}/${randomId}.${check.ext}`

  const { error: uploadError } = await supabase.storage
    .from('campus-logos')
    .upload(fileName, processedFile, { contentType: processedFile.type, upsert: false })

  if (uploadError) {
    if (import.meta.env.DEV) console.error('uploadLogo error:', uploadError)
    return { url: null, error: { message: 'Gagal mengunggah logo kampus.' } }
  }

  const oldPath = extractStoragePath(oldLogoUrl, 'campus-logos')
  if (oldPath && oldPath !== fileName) {
    const { error: removeError } = await supabase.storage.from('campus-logos').remove([oldPath])
    if (removeError && import.meta.env.DEV) {
      console.warn('Failed to remove old campus logo:', removeError)
    }
  }

  const { data } = supabase.storage.from('campus-logos').getPublicUrl(fileName)
  return { url: data.publicUrl, error: null }
}

// ─── Recommendation Weights ────────────────────────────────────────
export async function getRecommendationWeights() {
  const { data, error } = await supabase
    .from('recommendation_weights')
    .select('*')
    .eq('id', 1)
    .single()
  
  if (error || !data) {
    return {
      it_field: 0.35,
      major: 0.25,
      location: 0.15,
      accreditation: 0.15,
      tuition: 0.10,
    }
  }
  
  return {
    it_field: parseFloat(data.it_field) || 0.35,
    major: parseFloat(data.major) || 0.25,
    location: parseFloat(data.location) || 0.15,
    accreditation: parseFloat(data.accreditation) || 0.15,
    tuition: parseFloat(data.tuition) || 0.10,
  }
}

export async function updateRecommendationWeights(weights) {
  const { it_field, major, location, accreditation, tuition } = weights
  
  const { data, error } = await supabase
    .from('recommendation_weights')
    .update({
      it_field: parseFloat(it_field),
      major: parseFloat(major),
      location: parseFloat(location),
      accreditation: parseFloat(accreditation),
      tuition: parseFloat(tuition),
    })
    .eq('id', 1)
    .select()
    .single()
  
  return { data, error }
}

// ─── Dismissed notifications (preferensi lokal pengunjung) ─────────
const DISMISSED_KEY = 'dc_dismissed_notifs'

export function getDismissed() {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(item => typeof item === 'string')
  } catch {
    return []
  }
}

export function dismissNotification(id) {
  if (typeof id !== 'string' || !id) return
  try {
    const list = getDismissed()
    if (!list.includes(id)) {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify([...list, id]))
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}
