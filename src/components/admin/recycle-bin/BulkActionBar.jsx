import { motion } from 'framer-motion'
import { RotateCcw, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/AuthContext'
import { PERMISSIONS } from '@/lib/rbac'

export default function BulkActionBar({ selected, onRestore, onDelete, onClear }) {
  const { hasPermission } = useAuth()
  const canRestore = hasPermission(PERMISSIONS.RECYCLE_RESTORE)
  const canDelete  = hasPermission(PERMISSIONS.RECYCLE_DELETE)

  if (selected.length === 0 || (!canRestore && !canDelete)) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      className="sticky bottom-4 z-30 mx-auto max-w-xl"
    >
      <div className="bg-slate-900 text-white rounded-2xl px-5 py-3 flex items-center gap-3 shadow-2xl">
        <span className="text-sm font-semibold flex-1">
          {selected.length} item dipilih
        </span>
        {canRestore && (
          <Button
            size="sm"
            variant="ghost"
            className="gap-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-900/30 h-8"
            onClick={onRestore}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Pulihkan
          </Button>
        )}
        {canDelete && (
          <Button
            size="sm"
            variant="ghost"
            className="gap-1.5 text-red-400 hover:text-red-300 hover:bg-red-900/30 h-8"
            onClick={onDelete}
          >
            <Trash2 className="w-3.5 h-3.5" /> Hapus
          </Button>
        )}
        <button onClick={onClear} className="text-slate-400 hover:text-white ml-1" aria-label="Batalkan pilihan">
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  )
}
