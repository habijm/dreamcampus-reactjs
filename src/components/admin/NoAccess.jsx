import { Link } from 'react-router-dom'
import { ShieldAlert, LogOut, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function NoAccess({
  title = 'Tidak Punya Akses',
  message = 'Akun Anda tidak memiliki izin yang diperlukan untuk mengakses halaman ini.',
  onSignOut,
  showHomeLink = true,
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="font-display font-bold text-xl text-foreground mb-2">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          {message}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {onSignOut && (
            <Button
              variant="destructive"
              onClick={onSignOut}
              className="w-full sm:w-auto gap-2"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </Button>
          )}
          {showHomeLink && (
            <Button asChild variant="outline" className="w-full sm:w-auto gap-2">
              <Link to="/">
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Beranda
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
