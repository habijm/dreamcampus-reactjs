import { Info, AlertTriangle, CheckCircle2, Zap } from 'lucide-react'

export const PAGE_OPTIONS = [
  { value: 'all', label: 'Semua Halaman' },
  { value: 'rekomendasi', label: 'Rekomendasi' },
  { value: 'kampus', label: 'Kampus' },
  { value: 'prediksi', label: 'Prediksi Peluang' },
  { value: 'bandingkan', label: 'Bandingkan' },
]

export const AD_TYPE_OPTIONS = [
  { value: 'banner', label: 'Banner (atas halaman, bisa ditutup)' },
  { value: 'card', label: 'Card (dalam konten, sidebar)' },
  { value: 'inline', label: 'Inline (antar konten)' },
]

export const COLOR_OPTIONS = ['blue', 'purple', 'emerald', 'amber']
export const NOTIF_TYPES = ['info', 'warning', 'success', 'urgent']

export const NOTIF_STYLE = {
  info: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  warning: { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  success: { icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  urgent: { icon: Zap, color: 'text-red-500', bg: 'bg-red-500/10' },
}

export const AD_COLORS_CSS = {
  blue: 'bg-blue-500/10 border-blue-500/25 text-foreground',
  purple: 'bg-purple-500/10 border-purple-500/25 text-foreground',
  emerald: 'bg-emerald-500/10 border-emerald-500/25 text-foreground',
  amber: 'bg-amber-500/10 border-amber-500/25 text-foreground',
}

export function genId(prefix) {
  return `${prefix}-${Date.now()}`
}
