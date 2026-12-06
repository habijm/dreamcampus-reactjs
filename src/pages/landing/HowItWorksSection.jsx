import { SectionHeader } from '@/components/ui/SectionHeader'
import { Card, CardContent } from '@/components/ui/card'

const STEPS = [
  {
    num: 1,
    title: 'Isi Preferensimu',
    desc: 'Pilih bidang minat IT, lokasi provinsi, akreditasi, dan kisaran biaya kuliah.',
  },
  {
    num: 2,
    title: 'Analisis Sistem',
    desc: 'Algoritma Content-Based Filtering menghitung kemiripan profilmu dengan data kampus.',
  },
  {
    num: 3,
    title: 'Temukan Kampus',
    desc: 'Dapatkan peringkat kampus terbaik lengkap dengan skor kecocokan yang transparan.',
  },
]

export default function HowItWorksSection() {
  return (
    <section className="section bg-background">
      <div className="page-container space-y-12">
        <SectionHeader
          badge="Cara Kerja"
          title="Tiga Langkah"
          accent="Mudah"
          subtitle="Dari preferensi pribadi menuju pilihan kampus IT yang terukur."
        />

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Garis penghubung tipis di desktop */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-11 left-[16%] right-[16%] h-px bg-border"
          />

          {STEPS.map(step => (
            <Card key={step.num} className="relative z-10">
              <CardContent className="p-6 md:p-7 space-y-4">
                <div className="w-11 h-11 rounded-full gradient-primary text-white font-display font-bold text-base flex items-center justify-center shadow-soft">
                  {step.num}
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-h3 font-display text-foreground">{step.title}</h3>
                  <p className="text-body text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
