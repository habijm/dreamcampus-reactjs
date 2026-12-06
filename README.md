# 🎓 Dream Campus

> Platform rekomendasi kampus IT untuk siswa SMA menggunakan Content-Based Filtering

![React](https://img.shields.io/badge/React-18-61dafb?logo=react)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss)
![Supabase](https://img.shields.io/badge/Supabase-ready-3ecf8e?logo=supabase)

---

## ✨ Fitur

### Untuk Pengguna (Tanpa Login)
- 🏠 **Landing Page** — Hero, statistik, fitur utama, cara kerja, daftar kampus unggulan, CTA
- 🔍 **Rekomendasi Kampus** — Stepper 3 langkah + Content-Based Filtering
- 🏛️ **Daftar Kampus** — Pencarian, filter bottom-sheet (lokasi, akreditasi, jenis, urutan), pagination server-side
- 📋 **Detail Kampus** — Tab Ringkasan, Jurusan, Biaya & Fakta, serta CTA lengket mobile
- ⚖️ **Bandingkan Kampus** & 🎯 **Prediksi Peluang** & 📚 **Info Jurusan IT**

### Admin Dashboard (Login & RBAC Required)
- 📊 **Dashboard & Statistik** — KPI, tren pencarian bulanan, distribusi minat IT, top rekomendasi (RPC agregat)
- 🏫 **Manajemen Kampus** — CRUD lengkap + upload logo (maks 256px) + soft delete
- 📚 **Manajemen Jurusan** — CRUD dengan filter kampus/jenjang + soft delete
- 📥 **Import Data** — Import XLSX/CSV dinamis (`read-excel-file` & `papaparse`) dengan validasi baris & batas 5 MB / 5.000 baris
- 📢 **Manajemen Iklan & Notifikasi** — CRUD global via Supabase + Realtime
- 🗑 **Recycle Bin** — Pemulihan & hapus permanen item soft-deleted

---

## 🛠️ Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Framework | React 18 + Vite 6 |
| Styling | Tailwind CSS v3 + CSS Design Tokens |
| UI Components | Shadcn/UI (Radix) + Framer Motion |
| Data Fetching & Cache | TanStack Query v5 |
| Database & Auth | Supabase (PostgreSQL + RLS + Auth) |
| Charts | Recharts (lazy-loaded hanya di admin) |
| Validation | Zod |
| Testing | Jest + React Testing Library |
| Routing | React Router v6 |
| Deploy | Vercel |

---

## 🚀 Setup & Development

### 1. Clone & Install

```bash
git clone https://github.com/your-username/dream-campus.git
cd dream-campus
npm install
```

### 2. Setup Supabase & Migrasi

1. Buka [supabase.com](https://supabase.com) → buat project baru.
2. Buka **SQL Editor** → jalankan skema awal lalu jalankan seluruh migrasi secara berurutan:
   - `supabase/migrations/001_rbac_and_rls.sql` (tabel `user_roles`, helper `public.current_user_role()`, kebijakan RLS admin/editor/viewer)
   - `supabase/migrations/002_ads_notifications_soft_delete.sql` (tabel `ads`, `notifications`, kolom `deleted_at` soft-delete, dan RLS)
   - `supabase/migrations/003_dashboard_stats_rpc.sql` (RPC agregat statistik dashboard `get_dashboard_stats` untuk role admin/editor/viewer)
3. Buka **Authentication → Users** → buat user admin pertama dengan email dan password yang kuat.
4. Daftarkan role admin pertama di tabel `public.user_roles` melalui **SQL Editor**:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin'
   FROM auth.users
   WHERE email = 'email-admin-anda@domain.com'
   ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;
   ```
   > **Penting:** Role admin diverifikasi dari tabel `public.user_roles` dan klaim JWT server (`app_metadata`), bukan dari `user_metadata` yang dapat diubah oleh pengguna.
5. Buka **Settings → API** → salin `Project URL` dan `anon public key`.

### 3. Konfigurasi `.env`

```bash
cp .env.example .env
```

Isi `.env`:
```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 4. Perintah Development, Build, dan Tes

```bash
# Jalankan server development (http://localhost:5173)
npm run dev

# Jalankan unit & integration test (Jest + RTL)
npm test

# Build produksi + verifikasi chunk
npm run build

# Preview hasil build produksi secara lokal
npm run preview

# Audit keamanan dependensi produksi
npm audit --omit=dev
```

---

## 📁 Struktur Folder

```text
src/
├── components/
│   ├── ui/                  # Komponen UI dasar (Button, Card, Dialog, Input, Table, dll.)
│   ├── layout/              # Navbar (floating desktop + bottom bar mobile), Footer
│   ├── campus/              # CampusCard
│   ├── ads/                 # AdsComponents (banner, inline ad, notification bar)
│   └── admin/               # AdminLayout, AdminGuard, dan subkomponen fitur admin
│       ├── campus/          # CampusFormPanel, DeleteAllDialog
│       ├── major/           # MajorFormPanel, DeleteAllDialog
│       ├── iklan/           # AdFormDialog, NotifFormDialog, iklanConstants
│       ├── import/          # ImportComponents (DropZone, PreviewTable)
│       └── recycle-bin/     # BinItemCard, BulkActionBar, BinEmptyStates
├── hooks/                   # useCampusQueries, usePagination, useDebounce
├── pages/
│   ├── landing/             # Hero, TrustedStrip, Stats, Features, HowItWorks, FeaturedCampuses, CtaBand
│   ├── LandingPage.jsx
│   ├── CampusListPage.jsx
│   ├── CampusDetailPage.jsx
│   ├── RecommendationPage.jsx
│   ├── ComparePage.jsx
│   ├── PredictionPage.jsx
│   ├── JurusanInfoPage.jsx
│   ├── NotFoundPage.jsx
│   └── admin/               # AdminRoutes + halaman admin (lazy-loaded)
├── lib/
│   ├── supabase.js          # Supabase client
│   ├── services.js          # API Supabase + server pagination + demo fallback
│   ├── adsManager.js        # Manajemen iklan & notifikasi Supabase + cache memori
│   ├── featureFlags.js      # Feature flags terpusat
│   ├── AuthContext.jsx      # Auth state & role lookup
│   ├── rbac.js              # Definisi role & permission matrix
│   ├── security.js          # Sanitasi input, validasi URL aman, safe error messages
│   ├── validationSchemas.js # Skema Zod untuk form & import
│   ├── recommendation.js    # Algoritma Content-Based Filtering
│   └── utils.js             # Helpers
└── App.jsx                  # Router + React.lazy + Suspense
docs/
├── baseline.md              # Pengukuran bundle, audit, & Lighthouse
├── CHANGELOG-HARDENING.md   # Catatan perubahan per tahap
└── SECURITY.md              # Model ancaman, RLS, dan kontrol keamanan
supabase/
└── migrations/              # Skema migrasi SQL & RLS
```

---

## 🎯 Demo Mode

Tanpa konfigurasi Supabase, halaman publik tetap berjalan dengan **demo/mock data**. Untuk mengakses panel admin (`/admin`), login menggunakan akun yang terdaftar di **Supabase Auth** dan memiliki role (`admin`, `editor`, atau `viewer`) di tabel `public.user_roles`.

---

## 📄 License

MIT © 2025 DreamCampus
