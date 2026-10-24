import { supabase } from './supabase'

const TABLE_NAME = 'audit_logs'

export async function logAction({ action, tableName, recordId, oldValue, newValue }) {
  const { data: { user } } = await supabase.auth.getUser()
  
  const logData = {
    action,
    table_name: tableName,
    record_id: recordId || null,
    old_data: oldValue || null,
    new_data: newValue || null,
    user_id: user?.id || null,
  }

  const { error } = await supabase.from(TABLE_NAME).insert(logData)
  return { error }
}

export async function getAuditLogs({ limit = 50, offset = 0 } = {}) {
  const query = supabase
    .from(TABLE_NAME)
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  const { data, error, count } = await query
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
