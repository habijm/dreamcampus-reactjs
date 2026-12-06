import { useState, useEffect } from 'react'
import { Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea, Checkbox } from '@/components/ui/misc'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { sanitizeText } from '@/lib/security'
import { adSchema } from '@/lib/validationSchemas'
import { cn } from '@/lib/utils'
import { PAGE_OPTIONS, AD_TYPE_OPTIONS, COLOR_OPTIONS, AD_COLORS_CSS, genId } from './iklanConstants'

const EMPTY_AD = {
  id: '', title: '', description: '', url: '', cta: 'Pelajari',
  type: 'banner', position: 'all', active: true, color: 'blue',
}

export function AdFormDialog({ open, onClose, initial, onSave }) {
  const [form, setForm] = useState(EMPTY_AD)
  useEffect(() => {
    setForm(initial ? { ...initial } : { ...EMPTY_AD, id: genId('ad') })
  }, [initial, open])
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Iklan' : 'Tambah Iklan Baru'}</DialogTitle>
          <DialogDescription>Iklan ditampilkan secara tidak mengganggu dan bisa ditutup pengguna</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Judul Iklan *</Label>
            <Input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Tryout SNBT Gratis" required />
          </div>
          <div className="space-y-1.5">
            <Label>Deskripsi</Label>
            <Textarea value={form.description} onChange={e => set('description', e.target.value)} rows={2} placeholder="Deskripsi singkat iklan..." />
          </div>
          <div className="space-y-1.5">
            <Label>URL Tujuan *</Label>
            <Input type="url" value={form.url} onChange={e => set('url', e.target.value)} placeholder="https://example.com" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Teks Tombol</Label>
              <Input value={form.cta} onChange={e => set('cta', e.target.value)} placeholder="Daftar Sekarang" />
            </div>
            <div className="space-y-1.5">
              <Label>Warna</Label>
              <Select value={form.color} onValueChange={v => set('color', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {COLOR_OPTIONS.map(c => <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Tipe Tampilan</Label>
              <Select value={form.type} onValueChange={v => set('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{AD_TYPE_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Halaman Tampil</Label>
              <Select value={form.position} onValueChange={v => set('position', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PAGE_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
            <Checkbox checked={form.active} onCheckedChange={v => set('active', v)} />
            <span className="text-sm font-medium">Aktifkan iklan ini</span>
          </label>

          {form.title && (
            <div className={cn('rounded-2xl border p-3 text-xs', AD_COLORS_CSS[form.color])}>
              <div className="flex items-center gap-2">
                <span className="opacity-50 text-[9px] font-bold uppercase tracking-wider">Iklan</span>
                <span className="font-semibold flex-1 truncate">{form.title}</span>
                {form.description && <span className="opacity-70 hidden sm:block truncate max-w-[120px]">{form.description}</span>}
                <span className="bg-primary/15 text-primary px-2 py-0.5 rounded-full font-semibold">{form.cta || 'CTA'}</span>
              </div>
            </div>
          )}
        </div>
        <DialogFooter className="sticky bottom-0 bg-card pt-3 gap-2 mt-2 border-t border-border">
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button
            onClick={() => {
              const parsed = adSchema.safeParse({
                ...form,
                title: sanitizeText(form.title, 120),
                description: sanitizeText(form.description || '', 300),
                cta: sanitizeText(form.cta || '', 40),
                url: form.url?.trim() || '',
              })
              if (!parsed.success) {
                toast({ title: 'Validasi Gagal', description: parsed.error.issues[0]?.message || 'Data iklan tidak valid', variant: 'destructive' })
                return
              }
              onSave(parsed.data)
              onClose()
            }}
            disabled={!form.title || !form.url}
          >
            <Save className="w-4 h-4 mr-2" />{initial ? 'Simpan' : 'Tambah'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
