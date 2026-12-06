import { useState, useEffect } from 'react'
import { AlertCircle, X } from 'lucide-react'
import { createMajor, updateMajor } from '@/lib/services'
import { IT_FIELDS, ACCREDITATION_OPTIONS } from '@/lib/mockData'
import { cn } from '@/lib/utils'
import { sanitizeText, getSafeErrorMessage } from '@/lib/security'
import { majorSchema } from '@/lib/validationSchemas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/misc'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'

const EMPTY_FORM = {
  campus_id: '', name: '', degree: 'S1',
  accreditation: 'A', tuition_per_semester: '', it_fields: [],
}

export function MajorFormPanel({ open, onClose, initialData, campuses, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      if (initialData) {
        setForm({
          ...EMPTY_FORM,
          ...initialData,
          it_fields: Array.isArray(initialData.it_fields) ? initialData.it_fields : [],
          tuition_per_semester: initialData.tuition_per_semester ?? '',
        })
      } else {
        setForm(EMPTY_FORM)
      }
    }
  }, [open, initialData])

  if (!open) return null

  function setField(key, val) {
    setForm(f => ({ ...f, [key]: val }))
  }

  function toggleField(field) {
    setForm(f => ({
      ...f,
      it_fields: f.it_fields.includes(field)
        ? f.it_fields.filter(x => x !== field)
        : [...f.it_fields, field],
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const payloadPre = {
      ...form,
      name: sanitizeText(form.name, 150),
      tuition_per_semester: form.tuition_per_semester
        ? Number(form.tuition_per_semester)
        : null,
    }
    const parsed = majorSchema.safeParse(payloadPre)
    if (!parsed.success) {
      toast({
        title: 'Validasi Gagal',
        description: parsed.error.issues[0]?.message || 'Data jurusan tidak valid',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      const payload = parsed.data
      if (initialData?.id) {
        const { error } = await updateMajor(initialData.id, payload)
        if (error) throw error
        toast({ title: 'Berhasil', description: 'Jurusan berhasil diperbarui', variant: 'success' })
      } else {
        const { error } = await createMajor(payload)
        if (error) throw error
        toast({ title: 'Berhasil', description: 'Jurusan baru berhasil ditambahkan', variant: 'success' })
      }
      onSaved()
      onClose()
    } catch (err) {
      toast({
        title: 'Gagal Menyimpan',
        description: getSafeErrorMessage(err, 'Gagal menyimpan data jurusan. Silakan coba lagi.'),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 bottom-0 top-6 sm:inset-y-0 sm:right-0 sm:left-auto sm:top-0 z-50 w-full sm:max-w-lg bg-card text-foreground rounded-t-3xl sm:rounded-none shadow-2xl flex flex-col border-t sm:border-l border-border">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h2 className="font-display font-bold text-lg">
              {initialData ? 'Edit Jurusan' : 'Tambah Jurusan IT'}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {initialData
                ? `${initialData.name} · ${initialData.degree}`
                : 'Isi informasi jurusan dengan lengkap'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="h-11 w-11 rounded-xl flex items-center justify-center hover:bg-primary-soft transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Scrollable body — single column on mobile */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
          <form id="major-form" onSubmit={handleSubmit} className="space-y-5">

            {/* Pilih kampus */}
            <div className="space-y-1.5">
              <Label htmlFor="mf-campus">
                Kampus <span className="text-red-500">*</span>
              </Label>
              <Select
                value={form.campus_id}
                onValueChange={v => setField('campus_id', v)}
              >
                <SelectTrigger id="mf-campus">
                  <SelectValue placeholder="Pilih kampus..." />
                </SelectTrigger>
                <SelectContent>
                  {campuses.length === 0
                    ? <SelectItem value="" disabled>Belum ada kampus</SelectItem>
                    : campuses.map(c =>
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      )
                  }
                </SelectContent>
              </Select>
              {campuses.length === 0 && (
                <p className="text-xs text-amber-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Tambahkan kampus terlebih dahulu sebelum menambah jurusan
                </p>
              )}
            </div>

            {/* Nama jurusan */}
            <div className="space-y-1.5">
              <Label htmlFor="mf-name">
                Nama Jurusan <span className="text-red-500">*</span>
              </Label>
              <Input
                id="mf-name"
                value={form.name}
                onChange={e => setField('name', e.target.value)}
                placeholder="Teknik Informatika"
                required
              />
            </div>

            {/* Jenjang + Akreditasi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mf-degree">Jenjang</Label>
                <Select value={form.degree} onValueChange={v => setField('degree', v)}>
                  <SelectTrigger id="mf-degree"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['D3', 'S1', 'S2', 'S3'].map(d =>
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mf-accr">Akreditasi</Label>
                <Select value={form.accreditation} onValueChange={v => setField('accreditation', v)}>
                  <SelectTrigger id="mf-accr"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ACCREDITATION_OPTIONS.filter(a => a.value !== 'any').map(a =>
                      <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Biaya */}
            <div className="space-y-1.5">
              <Label htmlFor="mf-tuition">Biaya per Semester (Rp)</Label>
              <Input
                id="mf-tuition"
                type="number" min="0"
                value={form.tuition_per_semester}
                onChange={e => setField('tuition_per_semester', e.target.value)}
                placeholder="10000000"
              />
              <p className="text-xs text-muted-foreground">Kosongkan jika tidak diketahui</p>
            </div>

            {/* Bidang IT */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Bidang IT yang Dipelajari</Label>
                {form.it_fields.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setField('it_fields', [])}
                    className="text-xs text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    Hapus semua
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {IT_FIELDS.map(field => (
                  <label
                    key={field}
                    className={cn(
                      'flex items-center gap-2 p-2.5 rounded-xl border-2 cursor-pointer',
                      'text-xs font-medium select-none transition-all duration-150 min-h-[44px]',
                      form.it_fields.includes(field)
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border hover:border-primary/40 text-muted-foreground'
                    )}
                  >
                    <Checkbox
                      checked={form.it_fields.includes(field)}
                      onCheckedChange={() => toggleField(field)}
                    />
                    <span className="truncate">{field}</span>
                  </label>
                ))}
              </div>
              {form.it_fields.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {form.it_fields.map(f => (
                    <span
                      key={f}
                      className="inline-flex items-center gap-1 text-xs bg-primary-soft text-primary border border-border px-2.5 py-0.5 rounded-full"
                    >
                      {f}
                      <button
                        type="button"
                        onClick={() => toggleField(f)}
                        className="hover:text-red-500 transition-colors"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Preview info */}
            {(form.campus_id || form.name) && (
              <div className="bg-primary-soft border border-border rounded-2xl p-3">
                <p className="text-xs font-semibold text-primary mb-1">Preview:</p>
                <p className="text-xs text-foreground">
                  <strong>{form.degree}</strong>
                  {form.name ? ` · ${form.name}` : ''}
                  {form.campus_id
                    ? ` @ ${campuses.find(c => c.id === form.campus_id)?.short_name || '—'}`
                    : ''}
                </p>
                {form.it_fields.length > 0 && (
                  <p className="text-xs text-primary mt-0.5">
                    {form.it_fields.length} bidang IT dipilih
                  </p>
                )}
              </div>
            )}

          </form>
        </div>

        {/* Sticky footer */}
        <div className="sticky bottom-0 flex items-center justify-end gap-3 px-5 sm:px-6 py-4 border-t border-border flex-shrink-0 bg-card">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving} className="flex-1 sm:flex-initial">
            Batal
          </Button>
          <Button
            type="submit"
            form="major-form"
            disabled={saving || campuses.length === 0}
            className="flex-1 sm:flex-initial sm:min-w-[140px]"
          >
            {saving
              ? <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Menyimpan...
                </span>
              : initialData ? 'Simpan Perubahan' : 'Tambah Jurusan'
            }
          </Button>
        </div>
      </div>
    </>
  )
}
