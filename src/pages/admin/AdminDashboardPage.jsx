import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Building2, BookOpen, Search, TrendingUp, ArrowUpRight, Layers } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/misc'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'
import { getDashboardStats } from '@/lib/services'
import { formatNumber } from '@/lib/utils'

const STAT_CARDS = [
  { key: 'total_campuses', label: 'Total Kampus',    icon: Building2 },
  { key: 'total_majors',   label: 'Total Jurusan IT',icon: BookOpen  },
  { key: 'total_searches', label: 'Total Pencarian', icon: Search    },
  { key: 'it_fields',      label: 'Bidang IT',       icon: Layers, fixedValue: 7 },
]

const BLUE_PALETTE = ['#2563EB', '#0EA5E9', '#3B82F6', '#6366F1', '#60A5FA', '#38BDF8', '#64748B']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-card border border-border rounded-xl p-3 shadow-soft text-foreground">
      <p className="text-xs font-semibold mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-xs" style={{ color: entry.color }}>
          {entry.name}: <span className="font-bold">{formatNumber(entry.value)}</span>
        </p>
      ))}
    </div>
  )
}

function StatCard({ stat, value, loading }) {
  return (
    <Card className="border-border overflow-hidden">
      <CardContent className="p-4 sm:p-5">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-4 w-28" />
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-primary-soft flex items-center justify-center mb-3">
                <stat.icon className="w-5 h-5 text-primary" />
              </div>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-foreground">
                {formatNumber(stat.fixedValue ?? value ?? 0)}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 truncate">{stat.label}</p>
            </div>
            <div className="hidden sm:flex items-center gap-1 text-emerald-600 text-xs font-semibold bg-emerald-500/10 px-2 py-1 rounded-full whitespace-nowrap">
              <ArrowUpRight className="w-3 h-3" />
              Aktif
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function AdminDashboardPage() {
  const [stats, setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardStats().then(({ data }) => {
      setStats(data)
      setLoading(false)
    })
  }, [])

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Page title */}
      <div>
        <h1 className="font-display font-bold text-2xl text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Selamat datang kembali, Administrator</p>
      </div>

      {/* Stat Cards — 2x2 on mobile, 4 columns on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {STAT_CARDS.map(stat => (
          <StatCard key={stat.key} stat={stat} value={stats?.[stat.key]} loading={loading} />
        ))}
      </div>

      {/* Quick filter links to management pages */}
      {!loading && (
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/kampus" className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 bg-primary-soft text-primary rounded-full border border-border hover:bg-primary/15 transition-colors font-medium">
            Kelola {stats?.total_campuses || 0} Kampus
          </Link>
          <Link to="/admin/jurusan" className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 bg-primary-soft text-primary rounded-full border border-border hover:bg-primary/15 transition-colors font-medium">
            Kelola {stats?.total_majors || 0} Jurusan
          </Link>
          <Link to="/admin/import" className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 bg-primary-soft text-primary rounded-full border border-border hover:bg-primary/15 transition-colors font-medium">
            Import Data
          </Link>
          <Link to="/admin/iklan" className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 bg-primary-soft text-primary rounded-full border border-border hover:bg-primary/15 transition-colors font-medium">
            Kelola Iklan
          </Link>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Area Chart — Aktivitas Pencarian */}
        <Card className="border-border min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Aktivitas Pencarian
            </CardTitle>
            <CardDescription>Jumlah pencarian rekomendasi per bulan</CardDescription>
          </CardHeader>
          <CardContent className="pr-2">
            {loading ? (
              <Skeleton className="h-52 w-full rounded-2xl" />
            ) : (
              <div className="w-full overflow-hidden">
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart
                    data={stats?.monthly_searches || []}
                    margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorSearches" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#2563EB" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0}   />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="searches"
                      name="Pencarian"
                      stroke="#2563EB"
                      strokeWidth={2}
                      fill="url(#colorSearches)"
                      dot={{ fill: '#2563EB', r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pie Chart — Minat Bidang IT */}
        <Card className="border-border min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Minat Bidang IT</CardTitle>
            <CardDescription>Distribusi minat pengguna berdasarkan bidang IT</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-52 w-full rounded-2xl" />
            ) : (
              <div className="w-full overflow-hidden">
                <ResponsiveContainer width="100%" height={210}>
                  <PieChart>
                    <Pie
                      data={stats?.it_interests || []}
                      cx="50%"
                      cy="45%"
                      innerRadius={45}
                      outerRadius={70}
                      dataKey="count"
                      nameKey="field"
                    >
                      {(stats?.it_interests || []).map((_, i) => (
                        <Cell key={i} fill={BLUE_PALETTE[i % BLUE_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      iconType="circle"
                      iconSize={7}
                      wrapperStyle={{ fontSize: 10, paddingTop: 8 }}
                      formatter={v => <span className="text-muted-foreground">{v}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bar Chart — Top Recommended */}
      <Card className="border-border min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Kampus Paling Sering Direkomendasikan</CardTitle>
          <CardDescription>Berdasarkan total hasil rekomendasi sistem</CardDescription>
        </CardHeader>
        <CardContent className="pr-2">
          {loading ? (
            <Skeleton className="h-52 w-full rounded-2xl" />
          ) : (
            <div className="w-full overflow-hidden">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={stats?.top_recommended || []}
                  margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Rekomendasi" radius={[6, 6, 0, 0]}>
                    {(stats?.top_recommended || []).map((_, i) => (
                      <Cell key={i} fill={BLUE_PALETTE[i % BLUE_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
