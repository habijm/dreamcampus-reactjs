import { useState, useEffect, useRef } from 'react'
import { Building2, Upload, X } from 'lucide-react'
import {
  createCampus, updateCampus, uploadLogo, validateLogoFile,
} from '@/lib/services'
import { PROVINCES, IT_FIELDS, ACCREDITATION_OPTIONS } from '@/lib/mockData'
import { sanitizeText, isSafeUrl, getSafeErrorMessage } from '@/lib/security'
import { campusSchema } from '@/lib/validationSchemas'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox, Textarea } from '@/components/ui/misc'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'

const EMPTY_FORM = {
  name: '', short_name: '', location: '', province: 'Jawa Barat',
  accreditation: 'A', type: 'Swasta', website: '', description: '',
  min_tuition: 0, max_tuition: 0, established_year: '', student_count: '',
  it_focus: [], featured: false, logo_url: '',
}

export function CampusFormPanel({ open, onClose, initialData, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const fileRef = useRef()

  useEffect(() => {
    if (open) {
      if (initialData) {
        setForm({
          ...EMPTY_FORM,
          ...initialData,
          it_focus: Array.isArray(initialData.it_focus) ? initialData.it_focus : [],
          min_tuition: initialData.min_tuition ?? 0,
          max_tuition: initialData.max_tuition ?? 0,
          established_year: initialData.established_year ?? '',
          student_count: initialData.student_count ?? '',
          featured: initialData.featured ?? false,
        })
        setLogoPreview(initialData.logo_url || null)
      } else {
        setForm(EMPTY_FORM)
        setLogoPreview(null)
      }
      setLogoFile(null)
    }
  }, [open, initialData])

  if (!open) return null

  function setField(key, val) {
    setForm(f => ({ ...f, [key]: val }))
  }

  function toggleItField(field) {
    setForm(f => ({
      ...f,
      it_focus: f.it_focus.includes(field)
        ? f.it_focus.filter(x => x !== field)
        : [...f.it_focus, field],
    }))
  }

  async function handleLogoChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const check = await validateLogoFile(file)
    if (!check.valid) {
      toast({ title: 'File Tidak Valid', description: check.error, variant: 'destructive' })
      e.target.value = ''
      return
    }
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const payloadPre = {
      ...form,
      name: sanitizeText(form.name, 150),
      short_name: sanitizeText(form.short_name, 30),
      location: sanitizeText(form.location, 100),
      province: sanitizeText(form.province, 100),
      description: sanitizeText(form.description || '', 1000),
      website: form.website?.trim() || '',
      min_tuition: Number(form.min_tuition) || 0,
      max_tuition: Number(form.max_tuition) || 0,
      established_year: form.established_year ? Number(form.established_year) : null,
      student_count: form.student_count ? Number(form.student_count) : null,
    }
    const parsed = campusSchema.safeParse(payloadPre)
    if (!parsed.success) {
      toast({
        title: 'Validasi Gagal',
        description: parsed.error.issues[0]?.message || 'Data kampus tidak valid',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      let logo_url = parsed.data.logo_url || ''
      if (logoFile && initialData?.id) {
        const { url, error: uploadError } = await uploadLogo(logoFile, initialData.id, initialData.logo_url)
        if (uploadError) {
          toast({ title: 'Upload Logo Gagal', description: uploadError.message, variant: 'destructive' })
          setSaving(false)
          return
        }
        if (url) logo_url = url
      }
      const payload = {
        ...parsed.data,
        website: isSafeUrl(parsed.data.website) ? parsed.data.website : '',
        logo_url,
      }
      if (initialData?.id) {
        const { error } = await updateCampus(initialData.id, payload)
        if (error) throw error
        toast({ title: 'Berhasil', description: 'Kampus berhasil diperbarui', variant: 'success' })
      } else {
        const { error } = await createCampus(payload)
        if (error) throw error
        toast({ title: 'Berhasil', description: 'Kampus baru berhasil ditambahkan', variant: 'success' })
      }
      onSaved()
      onClose()
    } catch (err) {
      toast({
        title: 'Gagal Menyimpan',
        description: getSafeErrorMessage(err, 'Gagal menyimpan data kampus. Silakan coba lagi.'),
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
      <div className="fixed inset-x-0 bottom-0 top-6 sm:inset-y-0 sm:right-0 sm:left-auto sm:top-0 z-50 w-full sm:max-w-xl bg-card text-foreground rounded-t-3xl sm:rounded-none shadow-2xl flex flex-col border-t sm:border-l border-border">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h2 className="font-display font-bold text-lg">
              {initialData ? 'Edit Kampus' : 'Tambah Kampus Baru'}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {initialData ? `ID: ${initialData.id}` : 'Isi semua informasi kampus'}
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

        {/* Scrollable form body — single column on mobile */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
          <form id="campus-form" onSubmit={handleSubmit} className="space-y-5">

            {/* Logo upload */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-border flex items-center justify-center overflow-hidden bg-primary-soft flex-shrink-0">
                {logoPreview
                  ? <img src={logoPreview} alt="logo preview" width={64} height={64} loading="lazy" decoding="async" onError={() => setLogoPreview(null)} className="w-full h-full object-contain" />
                  : <Building2 className="w-6 h-6 text-primary/60" />
                }
              </div>
              <div>
                <Button
                  type="button" variant="outline" size="sm" className="gap-1.5"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" /> Upload Logo
                </Button>
                <input
                  ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp"
                  className="hidden" onChange={handleLogoChange}
                />
                <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WEBP · maks 1 MB</p>
              </div>
            </div>

            {/* Nama + singkatan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="f-name">Nama Kampus <span className="text-red-500">*</span></Label>
                <Input
                  id="f-name"
                  value={form.name}
                  onChange={e => setField('name', e.target.value)}
                  placeholder="Institut Teknologi Bandung"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-short">Singkatan</Label>
                <Input
                  id="f-short"
                  value={form.short_name}
                  onChange={e => setField('short_name', e.target.value)}
                  placeholder="ITB"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-type">Jenis</Label>
                <Select value={form.type} onValueChange={v => setField('type', v)}>
                  <SelectTrigger id="f-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Negeri">Negeri (PTN)</SelectItem>
                    <SelectItem value="Swasta">Swasta (PTS)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Lokasi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="f-loc">Kota <span className="text-red-500">*</span></Label>
                <Input
                  id="f-loc"
                  value={form.location}
                  onChange={e => setField('location', e.target.value)}
                  placeholder="Bandung"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-prov">Provinsi <span className="text-red-500">*</span></Label>
                <Select value={form.province} onValueChange={v => setField('province', v)}>
                  <SelectTrigger id="f-prov"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PROVINCES.filter(p => p !== 'Semua Provinsi').map(p =>
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Akreditasi + biaya */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="f-accr">Akreditasi</Label>
                <Select value={form.accreditation} onValueChange={v => setField('accreditation', v)}>
                  <SelectTrigger id="f-accr"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ACCREDITATION_OPTIONS.filter(a => a.value !== 'any').map(a =>
                      <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-year">Tahun Berdiri</Label>
                <Input
                  id="f-year" type="number"
                  value={form.established_year}
                  onChange={e => setField('established_year', e.target.value)}
                  placeholder="1960"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-min">Biaya Min (Rp/sem)</Label>
                <Input
                  id="f-min" type="number" min="0"
                  value={form.min_tuition}
                  onChange={e => setField('min_tuition', e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-max">Biaya Max (Rp/sem)</Label>
                <Input
                  id="f-max" type="number" min="0"
                  value={form.max_tuition}
                  onChange={e => setField('max_tuition', e.target.value)}
                  placeholder="15000000"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-count">Jml. Mahasiswa</Label>
                <Input
                  id="f-count" type="number" min="0"
                  value={form.student_count}
                  onChange={e => setField('student_count', e.target.value)}
                  placeholder="20000"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-web">Website Resmi</Label>
                <Input
                  id="f-web" type="url"
                  value={form.website}
                  onChange={e => setField('website', e.target.value)}
                  placeholder="https://kampus.ac.id"
                />
              </div>
            </div>

            {/* Deskripsi */}
            <div className="space-y-1.5">
              <Label htmlFor="f-desc">Deskripsi</Label>
              <Textarea
                id="f-desc"
                value={form.description}
                onChange={e => setField('description', e.target.value)}
                rows={3}
                placeholder="Deskripsi singkat tentang kampus..."
              />
            </div>

            {/* Fokus IT */}
            <div className="space-y-2">
              <Label>Fokus Bidang IT</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {IT_FIELDS.map(field => (
                  <label
                    key={field}
                    className={cn(
                      'flex items-center gap-2 p-2.5 rounded-xl border-2 cursor-pointer',
                      'text-xs font-medium select-none transition-all duration-150 min-h-[44px]',
                      form.it_focus.includes(field)
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border hover:border-primary/40 text-muted-foreground'
                    )}
                  >
                    <Checkbox
                      checked={form.it_focus.includes(field)}
                      onCheckedChange={() => toggleItField(field)}
                    />
                    <span className="truncate">{field}</span>
                  </label>
                ))}
              </div>
              {form.it_focus.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {form.it_focus.length} bidang dipilih: {form.it_focus.join(', ')}
                </p>
              )}
            </div>

            {/* Featured */}
            <label className="flex items-center gap-3 p-3.5 rounded-2xl border border-border cursor-pointer hover:border-primary/40 transition-colors min-h-[48px]">
              <Checkbox
                checked={form.featured}
                onCheckedChange={v => setField('featured', !!v)}
              />
              <div>
                <p className="text-sm font-medium">Tampilkan sebagai Unggulan</p>
                <p className="text-xs text-muted-foreground">Muncul di halaman utama website</p>
              </div>
            </label>

          </form>
        </div>

        {/* Sticky footer actions */}
        <div className="sticky bottom-0 flex items-center justify-end gap-3 px-5 sm:px-6 py-4 border-t border-border flex-shrink-0 bg-card">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving} className="flex-1 sm:flex-initial">
            Batal
          </Button>
          <Button
            type="submit"
            form="campus-form"
            disabled={saving}
            className="flex-1 sm:flex-initial sm:min-w-[140px]"
          >
            {saving
              ? <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Menyimpan...
                </span>
              : initialData ? 'Simpan Perubahan' : 'Tambah Kampus'
            }
          </Button>
        </div>
      </div>
    </>
  )
}
