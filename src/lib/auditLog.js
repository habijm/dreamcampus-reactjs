import { supabase } from './supabase'

const TABLE_NAME = 'audit_logs'

/**
 * Catatan: penulisan audit_logs untuk perubahan tabel (campuses, majors,
 * recommendation_weights, feature_flags, ads, notifications) ditangani
 * otomatis oleh trigger Postgres SECURITY DEFINER, bukan dari klien.
 */
export async function getAuditLogs({ limit = 50, offset = 0 } = {}) {
  const { data, error, count } = await supabase
    .from(TABLE_NAME)
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  return { data, error, count }
}

export async function getUserActivity(userId, { limit = 10 } = {}) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  return { data, error }
}
