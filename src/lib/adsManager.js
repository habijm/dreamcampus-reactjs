/**
 * adsManager.js
 * ─────────────────────────────────────────────────────────────────
 * Manajemen Iklan & Notifikasi berbasis Supabase (tabel public.ads
 * dan public.notifications) dengan memory cache singkat.
 */

import { supabase } from './supabase'
import { getSafeErrorMessage } from './security'

const USE_SUPABASE = !!(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_URL !== 'your_supabase_project_url'
)

const ADS_TABLE    = 'ads'
const NOTIFS_TABLE = 'notifications'
const BC_CHANNEL   = 'dc_ads_config'
const CACHE_TTL    = 15_000 // 15 detik

// ─── In-memory cache ───────────────────────────────────────────────
let _adsCache        = null
let _notifsCache     = null
let _cacheTime       = 0
let _cacheIncludesAll = false

// ─── BroadcastChannel ─────────────────────────────────────────────
let _bc = null
function getBC() {
  if (!_bc && typeof BroadcastChannel !== 'undefined') {
    try { _bc = new BroadcastChannel(BC_CHANNEL) } catch { /* ignore */ }
  }
  return _bc
}

function mapNotifFromDb(row) {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    position: row.position,
    active: Boolean(row.active),
    dismissable: Boolean(row.dismissable),
    link: row.link || '',
    linkText: row.link_text || '',
  }
}

function mapNotifToDb(item) {
  return {
    id: item.id,
    title: item.title,
    message: item.message,
    type: item.type,
    position: item.position || 'all',
    active: Boolean(item.active),
    dismissable: item.dismissable !== false,
    link: item.link || '',
    link_text: item.linkText || '',
  }
}

function mapAdToDb(item) {
  return {
    id: item.id,
    title: item.title,
    description: item.description || '',
    url: item.url,
    cta: item.cta || 'Pelajari',
    type: item.type,
    position: item.position || 'all',
    color: item.color || 'blue',
    active: Boolean(item.active),
  }
}

async function fetchAdsFromSupabase(includeInactive = false) {
  let query = supabase.from(ADS_TABLE).select('*').order('created_at', { ascending: true })
  if (!includeInactive) query = query.eq('active', true)
  const { data, error } = await query
  return { data: data || [], error }
}

async function fetchNotifsFromSupabase(includeInactive = false) {
  let query = supabase.from(NOTIFS_TABLE).select('*').order('created_at', { ascending: true })
  if (!includeInactive) query = query.eq('active', true)
  const { data, error } = await query
  return { data: (data || []).map(mapNotifFromDb), error }
}

async function syncTable(table, rows) {
  const { data: existing, error: fetchErr } = await supabase.from(table).select('id')
  if (fetchErr) return { error: fetchErr }

  const nextIds = new Set(rows.map(r => r.id))
  const toDelete = (existing || []).map(r => r.id).filter(id => !nextIds.has(id))

  if (toDelete.length > 0) {
    const { error: delErr } = await supabase.from(table).delete().in('id', toDelete)
    if (delErr) return { error: delErr }
  }

  if (rows.length > 0) {
    const { error: upsertErr } = await supabase.from(table).upsert(rows, { onConflict: 'id' })
    if (upsertErr) return { error: upsertErr }
  }

  return { error: null }
}

export function isAdsGlobal() {
  return USE_SUPABASE
}

export function invalidateAdsCache() {
  _adsCache = null
  _notifsCache = null
  _cacheTime = 0
  _cacheIncludesAll = false
}

export async function getAds({ includeInactive = false } = {}) {
  const { ads } = await getAdsConfig({ includeInactive })
  return ads
}

export async function getNotifications({ includeInactive = false } = {}) {
  const { notifs } = await getAdsConfig({ includeInactive })
  return notifs
}

export async function getAdsConfig({ includeInactive = false } = {}) {
  const cacheValid =
    _adsCache &&
    _notifsCache &&
    Date.now() - _cacheTime < CACHE_TTL &&
    (!includeInactive || _cacheIncludesAll)

  if (cacheValid) {
    return {
      ads: includeInactive ? [..._adsCache] : _adsCache.filter(a => a.active),
      notifs: includeInactive ? [..._notifsCache] : _notifsCache.filter(n => n.active),
    }
  }

  if (!USE_SUPABASE) {
    return { ads: [], notifs: [] }
  }

  const [adsRes, notifsRes] = await Promise.all([
    fetchAdsFromSupabase(includeInactive),
    fetchNotifsFromSupabase(includeInactive),
  ])

  if (adsRes.error || notifsRes.error) {
    getSafeErrorMessage(adsRes.error || notifsRes.error, 'Gagal memuat iklan/notifikasi')
    return { ads: _adsCache || [], notifs: _notifsCache || [] }
  }

  _adsCache = adsRes.data
  _notifsCache = notifsRes.data
  _cacheTime = Date.now()
  _cacheIncludesAll = includeInactive

  return { ads: [..._adsCache], notifs: [..._notifsCache] }
}

export async function setAds(ads) {
  const currentNotifs = await getNotifications({ includeInactive: true })
  return setAdsConfig(ads, currentNotifs)
}

export async function setNotifications(notifs) {
  const currentAds = await getAds({ includeInactive: true })
  return setAdsConfig(currentAds, notifs)
}

export async function setAdsConfig(ads, notifs) {
  if (!USE_SUPABASE) {
    return {
      success: false,
      error: 'Supabase belum dikonfigurasi. Iklan & notifikasi tidak dapat disimpan.',
    }
  }

  const [adsSync, notifsSync] = await Promise.all([
    syncTable(ADS_TABLE, (ads || []).map(mapAdToDb)),
    syncTable(NOTIFS_TABLE, (notifs || []).map(mapNotifToDb)),
  ])

  const syncError = adsSync.error || notifsSync.error
  if (syncError) {
    invalidateAdsCache()
    return {
      success: false,
      error: getSafeErrorMessage(syncError, 'Gagal menyimpan iklan & notifikasi ke server.'),
    }
  }

  _adsCache = [...(ads || [])]
  _notifsCache = [...(notifs || [])]
  _cacheTime = Date.now()
  _cacheIncludesAll = true

  getBC()?.postMessage({ type: 'ads_updated', ads: _adsCache, notifs: _notifsCache })
  return { success: true }
}

export function subscribeAdsConfig(callback, { includeInactive = false } = {}) {
  const unsubscribers = []

  if (USE_SUPABASE) {
    const channelName = `${BC_CHANNEL}_rt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const refresh = async () => {
      invalidateAdsCache()
      const fresh = await getAdsConfig({ includeInactive })
      callback(fresh)
    }
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: ADS_TABLE }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: NOTIFS_TABLE }, refresh)
      .subscribe()

    unsubscribers.push(() => supabase.removeChannel(channel))
  }

  const bc = getBC()
  if (bc) {
    const handler = (event) => {
      if (event.data?.type === 'ads_updated') {
        const nextAds = event.data.ads || []
        const nextNotifs = event.data.notifs || []
        _adsCache = nextAds
        _notifsCache = nextNotifs
        _cacheTime = Date.now()
        _cacheIncludesAll = true
        callback({
          ads: includeInactive ? [...nextAds] : nextAds.filter(a => a.active),
          notifs: includeInactive ? [...nextNotifs] : nextNotifs.filter(n => n.active),
        })
      }
    }
    bc.addEventListener('message', handler)
    unsubscribers.push(() => bc.removeEventListener('message', handler))
  }

  return () => unsubscribers.forEach(fn => fn())
}
