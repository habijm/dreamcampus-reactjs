import { Inbox, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function EmptyBinState({ type }) {
  const label = type === 'campus' ? 'Kampus' : type === 'major' ? 'Jurusan' : null
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <div className="w-16 h-16 bg-primary-soft rounded-2xl flex items-center justify-center mb-4">
        <Inbox className="w-8 h-8 text-primary/60" />
      </div>
      <h3 className="font-display font-bold text-lg text-foreground mb-1">
        {label ? `Tidak ada ${label.toLowerCase()} di Recycle Bin` : 'Recycle Bin Kosong'}
      </h3>
      <p className="text-sm text-muted-foreground max-w-sm">
        {label
          ? `Semua ${label.toLowerCase()} yang dihapus akan muncul di sini dan bisa dipulihkan.`
          : 'Data kampus atau jurusan yang kamu hapus akan muncul di sini sebelum dihapus permanen.'}
      </p>
    </div>
  )
}

export function EmptySearchState({ onReset }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Search className="w-10 h-10 text-muted-foreground/30 mb-3" />
      <p className="font-medium text-foreground mb-1">Tidak ditemukan</p>
      <p className="text-sm text-muted-foreground mb-4">Coba kata kunci pencarian lain</p>
      <Button variant="outline" size="sm" onClick={onReset} className="gap-1.5">
        <X className="w-3.5 h-3.5" /> Reset Pencarian
      </Button>
    </div>
  )
}
