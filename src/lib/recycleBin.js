/**
 * recycleBin.js
 * ─────────────────────────────────────────────────────────────────
 * Recycle Bin berbasis soft delete di Supabase (kolom `deleted_at`
 * dan `deleted_by` pada tabel `campuses` dan `majors`).
 */

import { supabase } from './supabase'
import {
  restoreCampus,
  restoreMajor,
  permanentDeleteCampus,
  permanentDeleteMajor,
} from './services'

const EXPIRE_DAYS = 30
export const EXPIRE_DAYS_CONST = EXPIRE_DAYS

function mapCampusToBinItem(campus) {
  return {
    id: campus.id,
    type: 'campus',
    data: campus,
    deletedAt: campus.deleted_at,
    deletedBy: campus.deleted_by || null,
    label: campus.name,
    meta: `${campus.location}, ${campus.province} · ${campus.type}`,
  }
}

function mapMajorToBinItem(major) {
  const campusName = major.campuses?.name || 'Kampus'
  return {
    id: major.id,
    type: 'major',
    data: major,
    deletedAt: major.deleted_at,
    deletedBy: major.deleted_by || null,
    label: major.name,
    meta: `${campusName} · ${major.degree}`,
  }
}

/** Ambil semua item soft-deleted dari Supabase */
export async function getBinItems() {
  const [campusRes, majorRes] = await Promise.all([
    supabase
      .from('campuses')
      .select('*')
      .not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false }),
    supabase
      .from('majors')
      .select('*, campuses(name, short_name)')
      .not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false }),
  ])

  const campuses = (campusRes.data || []).map(mapCampusToBinItem)
  const majors   = (majorRes.data || []).map(mapMajorToBinItem)

  return [...campuses, ...majors].sort(
    (a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
  )
}

/** Ambil jumlah item soft-deleted di recycle bin */
export async function getBinCount() {
  const [campusRes, majorRes] = await Promise.all([
    supabase.from('campuses').select('id', { count: 'exact', head: true }).not('deleted_at', 'is', null),
    supabase.from('majors').select('id', { count: 'exact', head: true }).not('deleted_at', 'is', null),
  ])
  return (campusRes.count || 0) + (majorRes.count || 0)
}

/** Pulihkan item dari recycle bin (set deleted_at = null) */
export async function restoreFromBin(id, type) {
  if (type === 'campus') return restoreCampus(id)
  return restoreMajor(id)
}

/** Hapus permanen satu item dari database (khusus admin) */
export async function permanentDeleteFromBin(id, type) {
  if (type === 'campus') return permanentDeleteCampus(id)
  return permanentDeleteMajor(id)
}

/** Kosongkan semua item soft-deleted di database (khusus admin) */
export async function emptyRecycleBin() {
  const { error: majorErr } = await supabase
    .from('majors')
    .delete()
    .not('deleted_at', 'is', null)
  if (majorErr) return { error: majorErr }

  const { error: campusErr } = await supabase
    .from('campuses')
    .delete()
    .not('deleted_at', 'is', null)

  if (!campusErr && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('dc-recycle-bin-changed'))
  }
  return { error: campusErr }
}

/** Kosongkan item soft-deleted berdasarkan tipe ('campus' | 'major') */
export async function emptyBinByType(type) {
  const table = type === 'campus' ? 'campuses' : 'majors'
  const { error } = await supabase
    .from(table)
    .delete()
    .not('deleted_at', 'is', null)

  if (!error && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('dc-recycle-bin-changed'))
  }
  return { error }
}

export function formatDeletedAt(isoString) {
  if (!isoString) return '-'
  const diff = Date.now() - new Date(isoString).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)

  if (mins  < 1)  return 'Baru saja'
  if (mins  < 60) return `${mins} menit lalu`
  if (hours < 24) return `${hours} jam lalu`
  if (days  < 30) return `${days} hari lalu`
  return `${Math.floor(days / 30)} bulan lalu`
}

export function daysUntilExpiry(isoString) {
  if (!isoString) return EXPIRE_DAYS
  const deleted = new Date(isoString).getTime()
  const expiry  = deleted + EXPIRE_DAYS * 24 * 60 * 60 * 1000
  return Math.max(0, Math.ceil((expiry - Date.now()) / 86400000))
}
