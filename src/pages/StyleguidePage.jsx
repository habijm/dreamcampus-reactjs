import { Sparkles, Building2, Brain, Shield, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StatCard } from '@/components/ui/StatCard'
import { FeatureCard } from '@/components/ui/FeatureCard'
import { FloatingCard } from '@/components/ui/FloatingCard'
import { IconBadge } from '@/components/ui/IconBadge'
import { getAccreditationColor } from '@/lib/utils'

const PALETTE = [
  { name: 'Background', hex: '#F7FAFF', cls: 'bg-background text-foreground border border-border' },
  { name: 'Surface / Card', hex: '#FFFFFF', cls: 'bg-card text-card-foreground border border-border' },
  { name: 'Foreground Navy', hex: '#0B1F44', cls: 'bg-foreground text-white' },
  { name: 'Muted Foreground', hex: '#5B6B8A', cls: 'bg-muted-foreground text-white' },
  { name: 'Primary', hex: '#2563EB', cls: 'bg-primary text-primary-foreground' },
  { name: 'Primary Hover', hex: '#1D4ED8', cls: 'bg-primary-hover text-white' },
  { name: 'Primary Soft', hex: '#EAF1FF', cls: 'bg-primary-soft text-foreground border border-border' },
  { name: 'Primary Softer', hex: '#F3F7FF', cls: 'bg-primary-softer text-foreground border border-border' },
  { name: 'Border', hex: '#E2EAFB', cls: 'bg-border text-foreground' },
]

export default function StyleguidePage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Hero gradient + FloatingCard sample */}
      <section className="hero-gradient section border-b border-border">
        <div className="page-container grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-5">
            <Badge variant="pill" icon={Sparkles}>Styleguide · Dev Only</Badge>
            <h1 className="text-display text-foreground">
              Fondasi Desain <span className="title-accent">DreamCampus</span>
            </h1>
            <p className="text-body-lg text-muted-foreground max-w-prose">
              Palet biru-putih lembut, tipografi fluid Plus Jakarta Sans, komponen sentuh ≥ 44px, dan kartu modern.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" withArrow>Mulai Rekomendasi</Button>
              <Button size="lg" variant="soft">Pelajari</Button>
            </div>
          </div>

          <FloatingCard className="max-w-md lg:ml-auto space-y-3">
            <div className="flex items-center gap-3">
              <IconBadge icon={Brain} size="md" variant="solid" />
              <div>
                <p className="font-semibold text-foreground">FloatingCard Hero</p>
                <p className="text-small text-muted-foreground">Bayangan float + sudut rounded-3xl</p>
              </div>
            </div>
          </FloatingCard>
        </div>
      </section>

      {/* Palette */}
      <section className="section">
        <div className="page-container space-y-8">
          <SectionHeader
            badge="Warna"
            title="Palet"
            accent="Biru-Putih Lembut"
            subtitle="Kontras WCAG AA untuk seluruh teks isi dan elemen interaktif."
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {PALETTE.map(c => (
              <div key={c.name} className="rounded-2xl overflow-hidden border border-border bg-card shadow-soft">
                <div className={`h-20 p-3 flex items-end text-small font-semibold ${c.cls}`}>
                  {c.hex}
                </div>
                <div className="p-3 text-small font-medium text-foreground">{c.name}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Buttons & Badges */}
      <section className="section border-t border-border">
        <div className="page-container space-y-8">
          <SectionHeader
            badge="Komponen UI"
            title="Tombol, Lencana &"
            accent="Form Input"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Varian Tombol (min-h 44px, rounded-full)</CardTitle>
                <CardDescription>Target sentuh nyaman di mobile dengan focus-visible ring.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-3">
                  <Button>Default</Button>
                  <Button withArrow>With Arrow</Button>
                  <Button variant="soft">Soft</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="link">Link</Button>
                </div>
                <div className="p-4 rounded-2xl bg-primary flex flex-wrap gap-3">
                  <Button variant="white" withArrow>White CTA</Button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Badge variant="pill" icon={Sparkles}>Pill Label</Badge>
                  {['Unggul', 'A', 'Baik Sekali', 'B', 'C'].map(acc => (
                    <span key={acc} className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getAccreditationColor(acc)}`}>
                      {acc}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Input, Select & Error State (16px / 44px)</CardTitle>
                <CardDescription>Font 16px mencegah auto-zoom di iOS Safari.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="sg-input">Nama Kampus</Label>
                  <Input id="sg-input" placeholder="Cari kampus impianmu..." />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sg-input-err">Input dengan Error</Label>
                  <Input id="sg-input-err" defaultValue="ab" error="Nama kampus minimal 3 karakter" />
                </div>
                <div className="space-y-1.5">
                  <Label>Pilih Jenjang</Label>
                  <Select defaultValue="S1">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="D3">D3</SelectItem>
                      <SelectItem value="S1">S1</SelectItem>
                      <SelectItem value="S2">S2</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* FeatureCard & StatCard */}
      <section className="section border-t border-border">
        <div className="page-container space-y-8">
          <SectionHeader
            badge="Kartu & Statistik"
            title="Varian Kartu"
            accent="Modern"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureCard
              variant="featured"
              icon={Brain}
              title="Featured Card"
              description="Kartu biru solid dengan teks putih untuk menonjolkan fitur utama."
            />
            <FeatureCard
              variant="tinted"
              interactive
              icon={Target}
              title="Tinted Interactive"
              description="Latar primary-softer dengan efek naik halus saat hover."
            />
            <FeatureCard
              variant="default"
              icon={Shield}
              title="Default Card"
              description="Permukaan putih bersih dengan border #E2EAFB dan bayangan soft."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard icon={Building2} value="8+" label="Kampus IT" />
            <StatCard icon={Brain} value="7" label="Bidang IT" variant="tinted" />
            <StatCard icon={Sparkles} value="100%" label="Gratis" variant="featured" />
          </div>
        </div>
      </section>
    </main>
  )
}
