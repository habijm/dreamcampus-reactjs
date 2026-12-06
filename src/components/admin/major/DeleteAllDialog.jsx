import { useState, useEffect } from 'react'
import { AlertCircle, Trash } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function DeleteAllDialog({ open, onClose, onConfirm, count, loading }) {
  const [confirmText, setConfirmText] = useState('')
  const REQUIRED = 'HAPUS SEMUA'
  useEffect(() => { if (open) setConfirmText('') }, [open])
  if (!open) return null

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
        onClick={() => { if (!loading) onClose(false) }}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-card text-foreground border border-border rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500/10 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Trash className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-red-500">
                Pindahkan Semua ke Recycle Bin
              </h3>
              <p className="text-sm text-muted-foreground">{count} jurusan akan dipindahkan</p>
            </div>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Semua {count} jurusan dipindahkan ke Recycle Bin</li>
              <li>• Data kampus tidak ikut terhapus</li>
              <li>• Sistem rekomendasi tidak memiliki data jurusan</li>
              <li>• Bisa dipulihkan dari menu Recycle Bin (30 hari)</li>
            </ul>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Ketik{' '}
              <span className="font-mono font-bold text-red-500 bg-red-500/10 px-1.5 py-0.5 rounded">
                {REQUIRED}
              </span>
              {' '}untuk konfirmasi:
            </Label>
            <Input
              value={confirmText}
              onChange={e => setConfirmText(e.target.value)}
              placeholder={REQUIRED}
              className="font-mono border-red-500/30 focus-visible:ring-red-400"
              autoComplete="off"
              disabled={loading}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onClose(false)} disabled={loading}>
              Batal
            </Button>
            <Button
              onClick={onConfirm}
              disabled={confirmText !== REQUIRED || loading}
              className="gap-2 bg-red-500 hover:bg-red-600 text-white"
            >
              {loading
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Memindahkan...</>
                : <><Trash className="w-4 h-4" />Pindahkan ke Bin</>
              }
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
