import { useState, useEffect } from 'react'
import { Settings, Save, RotateCcw, AlertTriangle, TrendingUp, Zap, Target, Star, Bookmark } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/misc'
import { toast } from '@/components/ui/toast'
import { getRecommendationWeights, updateRecommendationWeights } from '@/lib/services'
import { getSafeErrorMessage } from '@/lib/security'

const DEFAULT_WEIGHTS = {
  it_field: 0.35,
  major: 0.25,
  location: 0.15,
  accreditation: 0.15,
  tuition: 0.10,
}

const SCHEMAS = [
  {
    id: 'balanced',
    name: 'Seimbang',
    description: 'Bobot merata untuk semua faktor',
    icon: Target,
    weights: { it_field: 0.35, major: 0.25, location: 0.15, accreditation: 0.15, tuition: 0.10 },
    accent: 'blue',
  },
  {
    id: 'it-focused',
    name: 'Fokus IT',
    description: 'Prioritaskan kesamaan minat bidang IT dan jurusan',
    icon: Zap,
    weights: { it_field: 0.50, major: 0.30, location: 0.10, accreditation: 0.05, tuition: 0.05 },
    accent: 'purple',
  },
  {
    id: 'location-first',
    name: 'Lokasi',
    description: 'Utamakan kampus di lokasi yang diinginkan',
    icon: Star,
    weights: { it_field: 0.20, major: 0.15, location: 0.40, accreditation: 0.10, tuition: 0.15 },
    accent: 'emerald',
  },
  {
    id: 'accreditation-focused',
    name: 'Akreditasi',
    description: 'Prioritaskan kampus dengan akreditasi tinggi',
    icon: Bookmark,
    weights: { it_field: 0.20, major: 0.15, location: 0.10, accreditation: 0.40, tuition: 0.15 },
    accent: 'amber',
  },
]

const WEIGHT_LABELS = {
  it_field: 'Bidang IT',
  major: 'Jurusan',
  location: 'Lokasi',
  accreditation: 'Akreditasi',
  tuition: 'Biaya Kuliah',
}

const WEIGHT_DESCRIPTIONS = {
  it_field: 'Tingkat kesamaan minat bidang IT (software development, cybersecurity, data science, dll.)',
  major: 'Kesesuaian jurusan kuliah yang tersedia dengan minat pengguna',
  location: 'Kedekatan lokasi kampus dengan provinsi yang diinginkan',
  accreditation: 'Tingkat akreditasi kampus (Unggul/A/B/C) sesuai preferensi',
  tuition: 'Kesesuaian biaya kuliah dengan range yang diinginkan',
}

function WeightInput({ label, value, onChange, description, max }) {
  const percent = (value * 100).toFixed(0)
  
  return (
    <div className="space-y-3 p-5 border border-border bg-card rounded-2xl hover:border-primary/40 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <Label className="font-semibold text-foreground block mb-1">
            {label} <span className="font-normal text-muted-foreground text-sm">({percent}%)</span>
          </Label>
          <p className="text-sm text-muted-foreground mb-3">{description}</p>
          
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <Input
                type="range"
                min="0"
                max={max * 100}
                step="1"
                value={value * 100}
                onChange={e => onChange(parseFloat(e.target.value) / 100)}
                className="w-full h-2 bg-primary-soft rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-card [&::-webkit-slider-thumb]:shadow-md"
              />
            </div>
            <div className="w-20">
              <Input
                type="number"
                min="0"
                max={max * 100}
                step="1"
                value={value * 100}
                onChange={e => onChange(parseFloat(e.target.value) / 100)}
                className="text-center"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AdminWeightPage() {
  const [weights, setWeights] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [modified, setModified] = useState(false)
  const [totalPercent, setTotalPercent] = useState(100)
  const [selectedSchema, setSelectedSchema] = useState('balanced')

  useEffect(() => {
    loadWeights()
  }, [])

  async function loadWeights() {
    setLoading(true)
    try {
      const data = await getRecommendationWeights()
      setWeights(data)
      updateTotalPercent(data)
      setModified(false)
      setSelectedSchema('balanced')
    } catch (error) {
      toast({ title: 'Gagal memuat bobot', description: getSafeErrorMessage(error, 'Gagal memuat konfigurasi bobot.'), variant: 'destructive' })
      setWeights(DEFAULT_WEIGHTS)
    } finally {
      setLoading(false)
    }
  }

  function updateTotalPercent(w) {
    const sum = Object.values(w).reduce((a, b) => a + b, 0)
    setTotalPercent(Math.round(sum * 100))
  }

  function handleWeightChange(key, value) {
    const newWeights = { ...weights, [key]: Math.max(0, Math.min(1, value)) }
    setWeights(newWeights)
    updateTotalPercent(newWeights)
    setModified(true)
    setSelectedSchema(null)
  }

  function handleApplySchema(schemaId) {
    const schema = SCHEMAS.find(s => s.id === schemaId)
    if (!schema) return
    
    setWeights(schema.weights)
    updateTotalPercent(schema.weights)
    setModified(true)
    setSelectedSchema(schemaId)
    toast({
      title: `Skema "${schema.name}" diterapkan`,
      description: 'Ubah pengaturan di bawah jika diperlukan.',
      variant: 'default',
    })
  }

  function handleReset() {
    setWeights(DEFAULT_WEIGHTS)
    updateTotalPercent(DEFAULT_WEIGHTS)
    setModified(true)
    setSelectedSchema('balanced')
  }

  async function handleSave() {
    if (!weights) return
    
    const sum = Object.values(weights).reduce((a, b) => a + b, 0)
    if (Math.abs(sum - 1) > 0.01) {
      toast({ 
        title: 'Total harus 100%', 
        description: `Saat ini ${Math.round(sum * 100)}%. Sesuaikan agar total tepat 100%.`, 
        variant: 'destructive' 
      })
      return
    }

    setSaving(true)
    try {
      const { data, error } = await updateRecommendationWeights(weights)
      
      if (error) throw error
      
      toast({ 
        title: 'Bobot berhasil disimpan', 
        description: 'Perubahan berlaku untuk semua rekomendasi selanjutnya.', 
        variant: 'success' 
      })
      setModified(false)
    } catch (error) {
      toast({ 
        title: 'Gagal menyimpan bobot', 
        description: getSafeErrorMessage(error, 'Terjadi kesalahan saat menyimpan bobot.'), 
        variant: 'destructive' 
      })
    } finally {
      setSaving(false)
    }
  }

  const isValid = totalPercent === 100

  return (
    <div className="space-y-6 w-full min-w-0 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-2xl">Pengaturan Bobot Skor</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Konfigurasi perhitungan sistem rekomendasi kampus
          </p>
        </div>
        <div className="flex items-center gap-2">
          {modified && (
            <span className="inline-flex items-center gap-1.5 text-xs text-primary bg-primary-soft border border-border px-2.5 py-1.5 rounded-full">
              <AlertTriangle className="w-3 h-3" />
              Ada perubahan yang belum disimpan
            </span>
          )}
          <Button
            variant="outline" size="sm"
            className="gap-2"
            onClick={loadWeights}
            disabled={loading}
          >
            <RotateCcw className={loading ? "animate-spin w-3.5 h-3.5" : "w-3.5 h-3.5"} />
            Refresh
          </Button>
        </div>
      </div>

        {/* Stats Summary */}
        <Card className="border-border bg-primary-softer relative">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-soft flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Sistem Rekomendasi Aktif</p>
                <p className="text-xs text-muted-foreground">
                  Skor kampus dihitung berdasarkan 5 faktor dengan bobot yang bisa diatur
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={`font-display font-extrabold text-2xl ${isValid ? 'text-emerald-500' : 'text-red-500'}`}>
                {totalPercent}%
              </p>
              <p className="text-xs text-muted-foreground">Total Bobot</p>
            </div>
          </CardContent>

          {/* Floating Warning - non-movable, non-intrusive */}
          {totalPercent !== 100 && (
            <div className="absolute top-2 right-3 lg:right-6 flex items-center gap-2 text-xs font-semibold text-red-500 bg-red-500/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-red-500/25 shadow-sm z-10">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Total {totalPercent}% (harus 100%)</span>
            </div>
          )}
        </Card>

      {/* Loading */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-5">
              <Skeleton className="h-6 w-40 mb-2" />
              <Skeleton className="h-4 w-full mb-3" />
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Schema Presets */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-foreground">Skema Bobot</CardTitle>
              <CardDescription className="text-xs">
                Pilih skema preset untuk diterapkan otomatis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SCHEMAS.map(schema => {
                  const Icon = schema.icon
                  const isActive = selectedSchema === schema.id
                  
                  return (
                    <button
                      key={schema.id}
                      onClick={() => handleApplySchema(schema.id)}
                      className={`relative text-left p-4 rounded-2xl border-2 transition-all ${
                        isActive 
                          ? 'border-primary bg-primary-soft text-foreground' 
                          : 'border-border bg-card hover:bg-primary-softer hover:border-primary/40'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          isActive 
                            ? 'bg-primary text-white' 
                            : 'bg-primary-soft text-primary'
                        }`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-sm text-foreground">
                              {schema.name}
                            </p>
                            {isActive && (
                              <Badge variant="info" className="text-xs">
                                Aktif
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">
                            {schema.description}
                          </p>
                          <div className="flex flex-wrap gap-1 text-xs">
                            {Object.entries(schema.weights).map(([key, val]) => (
                              <span key={key} className="bg-background text-muted-foreground border border-border px-1.5 py-0.5 rounded">
                                {WEIGHT_LABELS[key]}: {Math.round(val * 100)}%
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Weight Inputs */}
          <div className="space-y-4">
            {Object.entries(WEIGHT_LABELS).map(([key, label]) => (
              <WeightInput
                key={key}
                label={label}
                value={weights[key]}
                onChange={(value) => handleWeightChange(key, value)}
                description={WEIGHT_DESCRIPTIONS[key]}
                max={1}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-foreground">Aksi</CardTitle>
              <CardDescription className="text-xs">
                Simpan perubahan atau reset ke default
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button
                onClick={handleSave}
                disabled={saving || !modified}
                className="gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
              <Button
                variant="outline"
                onClick={handleReset}
                disabled={saving}
                className="gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reset ke Default
              </Button>
              <div className="ml-auto flex items-center gap-3 text-sm">
                <span className="text-muted-foreground">Total:</span>
                <span className={`font-bold ${isValid ? 'text-emerald-500' : 'text-red-500'}`}>
                  {totalPercent}%
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Info Box */}
          <Card className="border-border bg-primary-softer">
            <CardContent className="p-4">
              <div className="flex gap-3">
                <Settings className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <div className="text-xs text-foreground space-y-1.5">
                  <p className="font-semibold">Cara kerja bobot skor:</p>
                  <ul className="list-disc ml-4 space-y-1 text-muted-foreground">
                    <li>Skor akhir = (bidang_IT × bobot_IT) + (jurusan × bobot_jurusan) + ...</li>
                    <li>Nilai setiap faktor adalah 0–1 (0%–100% kesesuaian)</li>
                    <li>Bobot yang lebih besar = faktor lebih berpengaruh</li>
                    <li>Total semua bobot harus tepat 100% untuk hasil optimal</li>
                    <li>Perubahan berlaku untuk semua rekomendasi selanjutnya</li>
                    <li>Bobot disimpan di database dan diterapkan secara global</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Example Calculation */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-foreground">Contoh Perhitungan</CardTitle>
              <CardDescription className="text-xs">
                Simulasi skor kampus dengan nilai faktor contoh
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-900 text-slate-100 p-4 rounded-xl text-sm font-mono space-y-2">
                <div className="flex justify-between">
                  <span>Bidang IT: 85% × {Math.round(weights.it_field * 100)}%</span>
                  <span>= {Math.round(0.85 * weights.it_field * 1000) / 10} poin</span>
                </div>
                <div className="flex justify-between">
                  <span>Jurusan: 90% × {Math.round(weights.major * 100)}%</span>
                  <span>= {Math.round(0.9 * weights.major * 1000) / 10} poin</span>
                </div>
                <div className="flex justify-between">
                  <span>Lokasi: 70% × {Math.round(weights.location * 100)}%</span>
                  <span>= {Math.round(0.7 * weights.location * 1000) / 10} poin</span>
                </div>
                <div className="flex justify-between">
                  <span>Akreditasi: 100% × {Math.round(weights.accreditation * 100)}%</span>
                  <span>= {Math.round(1.0 * weights.accreditation * 1000) / 10} poin</span>
                </div>
                <div className="flex justify-between">
                  <span>Biaya: 60% × {Math.round(weights.tuition * 100)}%</span>
                  <span>= {Math.round(0.6 * weights.tuition * 1000) / 10} poin</span>
                </div>
                <div className="border-t border-slate-700 pt-2 mt-2 flex justify-between font-bold">
                  <span>SKOR TOTAL</span>
                  <span>
                    {Math.round(
                      (0.85 * weights.it_field + 
                       0.9 * weights.major + 
                       0.7 * weights.location + 
                       1.0 * weights.accreditation + 
                       0.6 * weights.tuition) * 100
                    )}%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}