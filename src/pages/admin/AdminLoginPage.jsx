import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { GraduationCap, Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { adminLogin } from '@/lib/services'
import { checkRateLimit } from '@/lib/security'

const MAX_LOGIN_ATTEMPTS = 5
const LOCKOUT_SECONDS = 60

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockUntil, setLockUntil] = useState(0)
  const [remainingSec, setRemainingSec] = useState(0)

  useEffect(() => {
    if (!lockUntil) return
    const timer = setInterval(() => {
      const left = Math.ceil((lockUntil - Date.now()) / 1000)
      if (left <= 0) {
        setLockUntil(0)
        setRemainingSec(0)
        setFailedAttempts(0)
        setError('')
      } else {
        setRemainingSec(left)
      }
    }, 500)
    return () => clearInterval(timer)
  }, [lockUntil])

  const isLocked = lockUntil > Date.now()

  async function handleLogin(e) {
    e.preventDefault()
    if (isLocked) return

    if (!checkRateLimit('admin-login', 5, 60000)) {
      setError('Terlalu banyak percobaan login. Tunggu beberapa saat.')
      return
    }

    setError('')
    setLoading(true)

    const { error: authError } = await adminLogin(email, password)
    setLoading(false)
    if (authError) {
      const nextAttempts = failedAttempts + 1
      setFailedAttempts(nextAttempts)
      if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_SECONDS * 1000
        setLockUntil(until)
        setRemainingSec(LOCKOUT_SECONDS)
        setError(`Terlalu banyak percobaan gagal. Login dikunci sementara selama ${LOCKOUT_SECONDS} detik.`)
      } else {
        setError(`Email atau password salah. (${MAX_LOGIN_ATTEMPTS - nextAttempts} percobaan tersisa)`)
      }
      return
    }
    setFailedAttempts(0)
    navigate('/admin/dashboard')
  }

  return (
    <div className="min-h-dvh hero-gradient flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* Brand */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-11 h-11 gradient-primary rounded-2xl flex items-center justify-center shadow-soft">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div className="font-display font-extrabold text-2xl tracking-tight">
              <span className="text-foreground">Dream</span>
              <span className="text-primary">Campus</span>
            </div>
          </div>
          <p className="text-small text-muted-foreground">Panel Manajemen Admin</p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <div className="w-10 h-10 bg-primary-soft text-primary rounded-xl flex items-center justify-center mb-2">
              <Shield className="w-5 h-5" />
            </div>
            <CardTitle>Masuk ke Dashboard</CardTitle>
            <CardDescription>Gunakan akun terdaftar untuk mengakses panel admin</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="nama@domain.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="h-12 pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="h-12 pl-10 pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-small text-red-600">
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={loading || isLocked}>
                {loading ? (
                  'Memverifikasi...'
                ) : isLocked ? (
                  <><Lock className="w-4 h-4" />Terkunci ({remainingSec}d)</>
                ) : (
                  <><Shield className="w-4 h-4" />Masuk ke Dashboard</>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
