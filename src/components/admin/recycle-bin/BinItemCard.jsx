import { motion } from 'framer-motion'
import {
  Trash2, RotateCcw, Building2, BookOpen,
  Clock, CheckSquare, Square,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/AuthContext'
import { PERMISSIONS } from '@/lib/rbac'
import { formatDeletedAt, daysUntilExpiry } from '@/lib/recycleBin'

const TYPE_CONFIG = {
  campus: {
    label: 'Kampus',
    icon: Building2,
    badge: 'bg-primary-soft text-primary border-border',
    iconBg: 'bg-primary-soft text-primary',
  },
  major: {
    label: 'Jurusan',
    icon: BookOpen,
    badge: 'bg-primary-soft text-primary border-border',
    iconBg: 'bg-primary-soft text-primary',
  },
}

export default function BinItemCard({ item, selected, onSelect, onRestore, onDelete }) {
  const { hasPermission } = useAuth()
  const canRestore = hasPermission(PERMISSIONS.RECYCLE_RESTORE)
  const canDelete  = hasPermission(PERMISSIONS.RECYCLE_DELETE)

  const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.campus
  const Icon = cfg.icon
  const days = daysUntilExpiry(item.deletedAt)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -20, scale: 0.95 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'group relative rounded-2xl border-2 p-4 transition-all duration-200',
        selected
          ? 'border-primary bg-primary-soft/60 shadow-soft'
          : 'border-border bg-card hover:border-primary/40 hover:shadow-soft'
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="absolute top-3.5 right-3.5 text-muted-foreground hover:text-primary transition-colors"
        aria-label={selected ? 'Batalkan pilihan' : 'Pilih item'}
      >
        {selected
          ? <CheckSquare className="w-4 h-4 text-primary" />
          : <Square className="w-4 h-4 opacity-50 group-hover:opacity-100" />
        }
      </button>

      <div className="flex items-start gap-3 pr-6">
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', cfg.iconBg)}>
          <Icon className="w-5 h-5" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            <h3 className="font-semibold text-sm text-foreground truncate max-w-[200px] sm:max-w-xs">
              {item.label}
            </h3>
            <Badge className={cn('text-[10px] border', cfg.badge)}>{cfg.label}</Badge>
          </div>
          {item.meta && (
            <p className="text-xs text-muted-foreground truncate mb-2">{item.meta}</p>
          )}
          <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Dihapus {formatDeletedAt(item.deletedAt)}
            </span>
            <span className={cn(
              'px-2 py-0.5 rounded-full text-[10px] font-medium',
              days <= 5 ? 'bg-red-500/10 text-red-500' : 'bg-primary-soft text-muted-foreground'
            )}>
              Sisa {days} hari
            </span>
          </div>
        </div>
      </div>

      {(canRestore || canDelete) && (
        <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-border">
          {canRestore && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 h-8 text-xs text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10"
              onClick={() => onRestore(item)}
            >
              <RotateCcw className="w-3 h-3" /> Pulihkan
            </Button>
          )}
          {canDelete && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 h-8 text-xs text-red-500 border-red-500/30 hover:bg-red-500/10"
              onClick={() => onDelete(item)}
            >
              <Trash2 className="w-3 h-3" /> Hapus Permanen
            </Button>
          )}
        </div>
      )}
    </motion.div>
  )
}
