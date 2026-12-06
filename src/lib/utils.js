import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatNumber(num) {
  return new Intl.NumberFormat('id-ID').format(num)
}

export function getAccreditationColor(accreditation) {
  const colors = {
    'Unggul': 'bg-primary text-primary-foreground border-primary',
    'A': 'bg-primary-soft text-primary border-border',
    'Baik Sekali': 'bg-primary-soft text-primary border-border',
    'B': 'bg-sky-500/15 text-sky-500 border-sky-500/30',
    'Baik': 'bg-sky-500/15 text-sky-500 border-sky-500/30',
    'C': 'bg-muted text-muted-foreground border-border',
  }
  return colors[accreditation] || 'bg-muted text-muted-foreground border-border'
}

export function getScoreColor(score) {
  if (score >= 80) return 'text-emerald-600'
  if (score >= 60) return 'text-blue-600'
  if (score >= 40) return 'text-amber-600'
  return 'text-red-500'
}

export function getScoreBg(score) {
  if (score >= 80) return 'bg-emerald-500'
  if (score >= 60) return 'bg-blue-500'
  if (score >= 40) return 'bg-amber-500'
  return 'bg-red-500'
}

export function truncate(str, n) {
  return str?.length > n ? str.substr(0, n - 1) + '...' : str
}
