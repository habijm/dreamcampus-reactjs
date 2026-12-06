import { Building2, Award, Search, Target } from 'lucide-react'
import { StatCard } from '@/components/ui/StatCard'

const STATS = [
  { value: '8+',    label: 'Kampus IT',  icon: Building2 },
  { value: '15+',   label: 'Jurusan IT', icon: Award },
  { value: '1.2K+', label: 'Pencarian',  icon: Search },
  { value: '7',     label: 'Bidang IT',  icon: Target },
]

export default function StatsSection() {
  return (
    <section className="section bg-background">
      <div className="page-container">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {STATS.map(stat => (
            <StatCard
              key={stat.label}
              icon={stat.icon}
              value={<span className="text-primary">{stat.value}</span>}
              label={stat.label}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
