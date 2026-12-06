import { useState, useEffect } from 'react'
import { Save, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea, Checkbox } from '@/components/ui/misc'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { sanitizeText } from '@/lib/security'
import { notificationSchema } from '@/lib/validationSchemas'
import { cn } from '@/lib/utils'
import { PAGE_OPTIONS, NOTIF_TYPES, NOTIF_STYLE, genId } from './iklanConstants'

const EMPTY_NOTIF = {
  id: '', title: '', message: '', type: 'info',
  position: 'all', active: true, dismissable: true, link: '', linkText: '',
}

export function NotifFormDialog({ open, onClose, initial, onSave }) {
  const [form, setForm] = useState(EMPTY_NOTIF)
  useEffect(() => {
    setForm(initial ? { ...initial } : { ...EMPTY_NOTIF, id: genId('notif') })
  }, [initial, open])
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))
  const s = NOTIF_STYLE[form.type] || NOTIF_STYLE.info
  const Icon = s.icon

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Notifikasi' : 'Tambah Notifikasi'}</DialogTitle>
          <DialogDescription>Notifikasi tampil sebagai bar tipis di atas halaman</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Judul *</Label>
            <Input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Pengumuman Penting" required />
          </div>
          <div className="space-y-1.5">
            <Label>Pesan *</Label>
            <Textarea value={form.message} onChange={e => set('message', e.target.value)} rows={2} placeholder="Isi pesan notifikasi..." required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Tipe</Label>
              <Select value={form.type} onValueChange={v => set('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {NOTIF_TYPES.map(t => <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Halaman</Label>
              <Select value={form.position} onValueChange={v => set('position', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PAGE_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Link (opsional)</Label>
              <Input value={form.link} onChange={e => set('link', e.target.value)} placeholder="/kampus" />
            </div>
            <div className="space-y-1.5">
              <Label>Teks Link</Label>
              <Input value={form.linkText} onChange={e => set('linkText', e.target.value)} placeholder="Lihat Selengkapnya" />
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer min-h-[44px]">
              <Checkbox checked={form.active} onCheckedChange={v => set('active', v)} />
              <span className="text-sm font-medium">Aktif</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer min-h-[44px]">
              <Checkbox checked={form.dismissable} onCheckedChange={v => set('dismissable', v)} />
              <span className="text-sm font-medium">Bisa ditutup user</span>
            </label>
          </div>

          {form.title && (
            <div className={cn('flex items-start gap-2 px-3 py-2.5 rounded-2xl border border-border text-xs', s.bg)}>
              <Icon className={cn('w-4 h-4 flex-shrink-0 mt-0.5', s.color)} />
              <div className="flex-1 min-w-0">
                <span className="font-semibold">{form.title} </span>
                <span className="opacity-80">{form.message}</span>
              </div>
              {form.dismissable && <X className="w-3.5 h-3.5 opacity-40 flex-shrink-0" />}
            </div>
          )}
        </div>
        <DialogFooter className="sticky bottom-0 bg-card pt-3 gap-2 mt-2 border-t border-border">
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button
            onClick={() => {
              const parsed = notificationSchema.safeParse({
                ...form,
                title: sanitizeText(form.title, 120),
                message: sanitizeText(form.message, 500),
                link: form.link?.trim() || '',
                linkText: sanitizeText(form.linkText || '', 60),
              })
              if (!parsed.success) {
                toast({ title: 'Validasi Gagal', description: parsed.error.issues[0]?.message || 'Data notifikasi tidak valid', variant: 'destructive' })
                return
              }
              onSave(parsed.data)
              onClose()
            }}
            disabled={!form.title || !form.message}
          >
            <Save className="w-4 h-4 mr-2" />{initial ? 'Simpan' : 'Tambah'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
