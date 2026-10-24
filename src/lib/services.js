import { supabase } from './supabase'
import { MOCK_CAMPUSES, MOCK_MAJORS, MOCK_STATS } from './mockData'
// Di mode mock, data disimpan di variabel ini (bukan konstanta impor)
// sehingga operasi delete/create bisa benar-benar mengubah state.
let _mockCampuses = [...MOCK_CAMPUSES]
let _mockMajors   = [...MOCK_MAJORS]

/** Reset mock data ke kondisi awal (untuk keperluan dev) */
export function resetMockData() {
  _mockCampuses = [...MOCK_CAMPUSES]
  _mockMajors   = [...MOCK_MAJORS]
}

// ─── Campus ────────────────────────────────────────────────────────
export async function getCampuses() {
  const { data, error } = await supabase.from('campuses').select('*').order('name')
  return { data, error }
}

export async function getFeaturedCampuses() {
  const { data, error } = await supabase.from('campuses').select('*').eq('featured', true).limit(6)
  return { data, error }
}

export async function getCampusById(id) {
  const { data, error } = await supabase.from('campuses').select('*').eq('id', id).single()
  return { data, error }
}

export async function createCampus(campusData) {
  const { data, error } = await supabase.from('campuses').insert(campusData).select().single()
  return { data, error }
}

export async function updateCampus(id, campusData) {
  const { data, error } = await supabase.from('campuses').update(campusData).eq('id', id).select().single()
  return { data, error }
}

export async function deleteCampus(id) {
  const { error } = await supabase.from('campuses').delete().eq('id', id)
  return { error }
}

/**
 * Hapus SEMUA kampus beserta semua jurusan terkait.
 * Mode mock: mengosongkan array runtime (tidak permanen, reset saat refresh).
 * Mode Supabase: hapus semua baris via filter `id IS NOT NULL`.
 */
export async function deleteAllCampuses() {
  try {
    const { error: majorErr } = await supabase
      .from('majors')
      .delete()
      .not('id', 'is', null)
    if (majorErr) return { error: majorErr }

    const { error: campusErr } = await supabase
      .from('campuses')
      .delete()
      .not('id', 'is', null)
    return { error: campusErr }
  } catch (err) {
    return { error: { message: err.message || 'Terjadi kesalahan tidak dikenal' } }
  }
}

// ─── Majors ────────────────────────────────────────────────────────
export async function getMajors(campusId = null) {
  let query = supabase.from('majors').select('*, campuses(name, short_name)')
  if (campusId) query = query.eq('campus_id', campusId)
  const { data, error } = await query.order('name')
  return { data, error }
}

export async function createMajor(majorData) {
  const { data, error } = await supabase.from('majors').insert(majorData).select().single()
  return { data, error }
}

export async function updateMajor(id, majorData) {
  const { data, error } = await supabase.from('majors').update(majorData).eq('id', id).select().single()
  return { data, error }
}

export async function deleteMajor(id) {
  const { error } = await supabase.from('majors').delete().eq('id', id)
  return { error }
}

/**
 * Hapus SEMUA jurusan dari semua kampus.
 * Mode mock: mengosongkan array runtime jurusan.
 * Mode Supabase: hapus semua baris via filter `id IS NOT NULL`.
 */
export async function deleteAllMajors() {
  try {
    const { error } = await supabase
      .from('majors')
      .delete()
      .not('id', 'is', null)
    return { error }
  } catch (err) {
    return { error: { message: err.message || 'Terjadi kesalahan tidak dikenal' } }
  }
}

// ─── Stats ─────────────────────────────────────────────────────────
export async function getDashboardStats() {
  const [campusRes, majorRes, logRes, campuses] = await Promise.all([
    supabase.from('campuses').select('id', { count: 'exact', head: true }),
    supabase.from('majors').select('id',   { count: 'exact', head: true }),
    supabase.from('recommendations_log').select('id', { count: 'exact', head: true }),
    supabase.from('campuses').select('short_name, id'),
  ])

  const { data: topData } = await supabase
    .from('recommendations_log')
    .select('top_campus_id')
    .not('top_campus_id', 'is', null)
    .limit(500)

  const topCount = {}
  ;(topData || []).forEach(r => { topCount[r.top_campus_id] = (topCount[r.top_campus_id] || 0) + 1 })
  const campusMap = Object.fromEntries((campuses.data || []).map(c => [c.id, c.short_name]))
  const top_recommended = Object.entries(topCount)
    .map(([id, count]) => ({ name: campusMap[id] || id, count }))
    .sort((a, b) => b.count - a.count).slice(0, 5)

  const { data: logDetail } = await supabase
    .from('recommendations_log').select('it_interests').limit(500)
  const itCount = {}
  ;(logDetail || []).forEach(r => (r.it_interests || []).forEach(f => { itCount[f] = (itCount[f] || 0) + 1 }))
  const it_interests = Object.entries(itCount)
    .map(([field, count]) => ({ field: field.replace(' Development', ' Dev'), count }))
    .sort((a, b) => b.count - a.count).slice(0, 7)

  const { data: monthly } = await supabase
    .from('recommendations_log').select('created_at').order('created_at')
  const monthMap = {}
  ;(monthly || []).forEach(r => {
    const m = new Date(r.created_at).toLocaleDateString('id-ID', { month: 'short' })
    monthMap[m] = (monthMap[m] || 0) + 1
  })
  const monthly_searches = Object.entries(monthMap).map(([month, searches]) => ({ month, searches }))

  return {
    data: {
      total_campuses: campusRes.count || 0,
      total_majors:   majorRes.count  || 0,
      total_searches: logRes.count    || 0,
      monthly_searches: monthly_searches.length ? monthly_searches : MOCK_STATS.monthly_searches,
      top_recommended:  top_recommended.length  ? top_recommended  : MOCK_STATS.top_recommended,
      it_interests:     it_interests.length     ? it_interests     : MOCK_STATS.it_interests,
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

// ─── File upload ───────────────────────────────────────────────────
export async function uploadLogo(file, campusId) {
  const fileExt = file.name.split('.').pop()
  const fileName = `${campusId}-logo.${fileExt}`
  const { error: uploadError } = await supabase.storage.from('campus-logos').upload(fileName, file, { upsert: true })
  if (uploadError) return { url: null, error: uploadError }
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

// ─── Feature flags ─────────────────────────────────────────────────
const FLAG_KEY = 'dc_feature_flags'

export function getFeatureFlags() {
  try {
    const stored = localStorage.getItem(FLAG_KEY)
    if (stored) return JSON.parse(stored)
  } catch {}
  return { rekomendasi: true, bandingkan: true, prediksi: true }
}

export function setFeatureFlags(flags) {
  localStorage.setItem(FLAG_KEY, JSON.stringify(flags))
}

// ─── Ads & Notifications ───────────────────────────────────────────
const ADS_KEY       = 'dc_ads'
const NOTIF_KEY     = 'dc_notifications'
const DISMISSED_KEY = 'dc_dismissed_notifs'

export const DEFAULT_ADS = [
  {
    id: 'ad-1',
    title: 'Tryout SNBT Online Gratis',
    description: 'Latihan soal UTBK lengkap dengan pembahasan. Persiapkan dirimu!',
    url: 'https://example.com',
    cta: 'Daftar Sekarang',
    type: 'banner',
    position: 'all',
    active: true,
    color: 'blue',
  },
  {
    id: 'ad-2',
    title: 'Beasiswa S1 Penuh 2025',
    description: 'Program beasiswa IT senilai Rp 50 juta/tahun. Daftar sekarang!',
    url: 'https://example.com',
    cta: 'Pelajari',
    type: 'card',
    position: 'all',
    active: true,
    color: 'emerald',
  },
  {
    id: 'ad-3',
    title: 'Kursus Pemrograman Python',
    description: 'Belajar coding dari nol dengan mentor berpengalaman.',
    url: 'https://example.com',
    cta: 'Mulai Belajar',
    type: 'inline',
    position: 'all',
    active: true,
    color: 'purple',
  },
]

export const DEFAULT_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: '\u{1F4C5} Pendaftaran SNBT 2025 Dibuka',
    message: 'Pendaftaran SNBT gelombang 1 dibuka mulai 1 Maret \u2013 15 Maret 2025. Persiapkan dokumenmu!',
    type: 'info',
    position: 'all',
    active: true,
    dismissable: true,
    link: '',
    linkText: '',
  },
  {
    id: 'notif-2',
    title: '\u{1F389} Database Kampus Diperbarui',
    message: 'Kami baru menambahkan 3 kampus baru dengan program IT terkini.',
    type: 'success',
    position: 'kampus',
    active: true,
    dismissable: true,
    link: '/kampus',
    linkText: 'Lihat Kampus Baru',
  },
  {
    id: 'notif-3',
    title: '\u26A0\uFE0F Perhatian: Data Prediksi',
    message: 'Data prediksi peluang bersifat estimasi. Selalu cek pengumuman resmi kampus.',
    type: 'warning',
    position: 'prediksi',
    active: true,
    dismissable: false,
    link: '',
    linkText: '',
  },
]

const ADS_VERSION = 'v3'
const ADS_VER_KEY = 'dc_ads_version'

export function getAds() {
  try {
    const storedVer = localStorage.getItem(ADS_VER_KEY)
    if (storedVer !== ADS_VERSION) {
      localStorage.removeItem(ADS_KEY)
      localStorage.setItem(ADS_VER_KEY, ADS_VERSION)
      return DEFAULT_ADS
    }
    const stored = localStorage.getItem(ADS_KEY)
    if (stored) return JSON.parse(stored)
  } catch {}
  return DEFAULT_ADS
}

export function setAds(ads) {
  localStorage.setItem(ADS_KEY, JSON.stringify(ads))
  window.dispatchEvent(new Event('dc-ads-changed'))
}

const NOTIF_VERSION = 'v3'
const NOTIF_VER_KEY = 'dc_notif_version'

export function getNotifications() {
  try {
    const storedVer = localStorage.getItem(NOTIF_VER_KEY)
    if (storedVer !== NOTIF_VERSION) {
      localStorage.removeItem(NOTIF_KEY)
      localStorage.removeItem('dc_dismissed_notifs')
      localStorage.setItem(NOTIF_VER_KEY, NOTIF_VERSION)
      return DEFAULT_NOTIFICATIONS
    }
    const stored = localStorage.getItem(NOTIF_KEY)
    if (stored) return JSON.parse(stored)
  } catch {}
  return DEFAULT_NOTIFICATIONS
}

export function setNotifications(notifs) {
  localStorage.setItem(NOTIF_KEY, JSON.stringify(notifs))
  window.dispatchEvent(new Event('dc-notif-changed'))
}

export function getDismissed() {
  try { return JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]') } catch { return [] }
}

export function dismissNotification(id) {
  const list = getDismissed()
  if (!list.includes(id)) localStorage.setItem(DISMISSED_KEY, JSON.stringify([...list, id]))
}
