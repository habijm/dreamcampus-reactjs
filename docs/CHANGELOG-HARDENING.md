# Changelog Hardening & Redesign

## Tahap 1 — Hardening RBAC, Auth Guard & RLS

- **RBAC (`src/lib/rbac.js`):**
  - Menghapus pembacaan `user_metadata` / `raw_user_meta_data` (`getRoleFromUser`).
  - Menambahkan `fetchUserRole(userId)` async yang membaca role dari tabel `public.user_roles` serta validasi `isValidRole`.
  - Menambahkan permission `campus:delete_all`, `major:delete_all`, dan `weight:manage` khusus untuk role `admin`.
- **AuthContext (`src/lib/AuthContext.jsx`):**
  - Mengambil role melalui `fetchUserRole(user.id)` setelah session tersedia, tanpa default `viewer` jika baris role tidak ditemukan (`role = null`).
  - Mengekspos `role`, `loading`, `hasPermission`, dan `signOut`.
- **AdminLayout & Route Guards (`src/components/admin/AdminLayout.jsx`, `src/components/admin/NoAccess.jsx`, `src/App.jsx`):**
  - Mengganti pengecekan sesi manual dengan `useAuth()`.
  - Redirect ke `/admin/login` jika belum login; tampilkan halaman `NoAccess` ("Tidak Punya Akses") dengan aksi keluar jika role tidak sah/null.
  - Menghapus email hardcode `admin@dreamcampus.id` dan menampilkan `user.email` serta role dari context.
  - Membungkus seluruh route `/admin/*` dengan `<RequirePermission>` dan menyaring menu sidebar sesuai izin.
- **Action Button Guards (`AdminCampusPage.jsx`, `AdminMajorPage.jsx`, `AdminRecycleBinPage.jsx`):**
  - Menyembunyikan tombol tambah, ubah, hapus, pulihkan, hapus permanen, serta membatasi `Hapus Semua` (`deleteAll*`) hanya untuk role `admin`.
- **Migrasi SQL (`supabase/migrations/001_rbac_and_rls.sql`):**
  - Membuat tabel `public.user_roles` (RLS: user hanya bisa `SELECT` baris miliknya) dan helper `SECURITY DEFINER` (`public.has_role`, `public.is_admin`).
  - Menerapkan kebijakan RLS untuk `campuses`, `majors`, `recommendation_weights`, `feature_flags`, `audit_logs` (hanya `SELECT` oleh admin, `INSERT` via trigger), `recommendations_log` (anon `INSERT` dengan `CHECK` panjang array/string, tanpa `SELECT`), dan bucket storage `campus-logos`.
- **Pengujian & Dokumentasi:**
  - Menambahkan unit test Jest di `src/lib/__tests__/rbac.test.js` dan `src/components/admin/__tests__/AdminGuard.test.jsx` (17 tests passed).
  - Menghapus kredensial demo `admin123` dari `README.md` dan menambahkan panduan registrasi admin pertama lewat SQL ke `public.user_roles`.

## Tahap 2 — Hardening Dependensi, Input Validation, Upload & CSP

- **Dependensi & Import Data (`AdminImportPage.jsx`, `package.json`):**
  - Menjalankan `npm audit fix` (menyelesaikan `nanoid`, `postcss`, `postcss-selector-parser`, `source-map-js`).
  - Menghapus `xlsx` (Prototype Pollution & ReDoS) dan menggantinya dengan `read-excel-file/browser` (`.xlsx`) serta `papaparse` (`.csv`) yang dimuat secara dinamis (`await import(...)`).
  - Menambahkan batas file 5 MB, maks 5.000 baris, whitelist ekstensi (`.xlsx`, `.csv`), penolakan `.xls`, dan perlindungan prototype pollution (`__proto__`, `constructor`, `prototype`).
- **Sanitasi & Validasi (`src/lib/security.js`, `src/lib/validationSchemas.js`):**
  - Mengubah `sanitizeText` menjadi normalisasi teks (hapus karakter kontrol, trim, batas panjang) tanpa HTML-entity encoding.
  - Menghapus `sanitizeHTML`, `containsSuspiciousContent`, `generateNonce`, dan `src/lib/csrf.js`.
  - Memperketat `isSafeUrl` & `sanitizeUrl` (`https:` di produksi, `http:` hanya saat dev, path relatif `/` opsional untuk notifikasi) dan menerapkannya pada seluruh `href` dan `logo_url` (`AdsComponents.jsx`, `AdminIklanPage.jsx`, `ComparePage.jsx`, `CampusDetailPage.jsx`, `CampusCard.jsx`).
  - Menambahkan skema `zod` (`campusSchema`, `majorSchema`, `adSchema`, `notificationSchema`) dengan pesan error Bahasa Indonesia.
- **Upload Logo (`src/lib/services.js`, `AdminCampusPage.jsx`):**
  - Whitelist MIME `image/png`, `image/jpeg`, `image/webp` (menolak SVG), batas ukuran 1 MB, verifikasi magic bytes, nama file acak (`crypto.randomUUID()`), tanpa `upsert`, dan pembersihan objek lama di storage.
- **Header Keamanan, Rate Limit & Error Handling (`vercel.json`, `AdminLoginPage.jsx`, `PredictionPage.jsx`, `docs/SECURITY.md`):**
  - Menghapus `X-XSS-Protection`, menambahkan `Cross-Origin-Opener-Policy: same-origin`, serta memperketat CSP (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, menghapus `'unsafe-eval'` dan `'unsafe-inline'` pada `script-src` dengan hash SHA-256 JSON-LD).
  - Menambahkan penguncian sementara setelah 5 kali login gagal di `AdminLoginPage.jsx` dan `checkRateLimit` di `PredictionPage.jsx`.
  - Menyembunyikan pesan error mentah Supabase dari UI (`getSafeErrorMessage`, log detail hanya saat `DEV`).
- **Pengujian:** Menambahkan tes Jest di `src/lib/__tests__/security.test.js`.

## Tahap 3 — Konsolidasi State ke Supabase (Feature Flags, Ads, Notifications, Recycle Bin, Audit Triggers)

- **Feature Flags:** Menghapus `getFeatureFlags` / `setFeatureFlags` berbasis localStorage dari `src/lib/services.js`; `src/lib/featureFlags.js` kini menjadi satu-satunya sumber kebenaran.
- **Iklan & Notifikasi (`supabase/migrations/002_ads_notifications_soft_delete.sql`, `src/lib/adsManager.js`, `src/components/ads/AdsComponents.jsx`, `src/pages/admin/AdminIklanPage.jsx`):**
  - Membuat tabel `public.ads` dan `public.notifications` beserta RLS (`SELECT` publik hanya `active = true`, tulis hanya `admin`/`editor`, seed awal di SQL tanpa `DEFAULT_ADS`/`DEFAULT_NOTIFICATIONS` di bundle klien).
  - Mengubah `adsManager.js` untuk membaca/menyimpan ke Supabase dengan memory cache singkat dan menghapus fallback localStorage untuk iklan/notifikasi.
  - Mempertahankan dismiss notifikasi pengunjung di localStorage dengan validasi hasil `JSON.parse` dalam `try/catch`.
- **Recycle Bin Soft Delete (`src/lib/recycleBin.js`, `src/lib/services.js`, `src/pages/admin/AdminRecycleBinPage.jsx`, `src/components/admin/recycle-bin/*`):**
  - Menambahkan kolom `deleted_at` dan `deleted_by` pada `campuses` dan `majors` serta RLS baru (`deleted_at IS NULL` untuk publik, hard `DELETE` hanya untuk `admin`).
  - Memindahkan logika Recycle Bin dari localStorage ke query Supabase, serta memecah `AdminRecycleBinPage.jsx` menjadi `BinItemCard.jsx`, `BulkActionBar.jsx`, dan `BinEmptyStates.jsx`.
- **Audit Log (`src/lib/auditLog.js`, `002_ads_notifications_soft_delete.sql`):**
  - Menambahkan trigger `log_audit_event()` untuk `ads` dan `notifications` (melengkapi `campuses`, `majors`, `recommendation_weights`, `feature_flags`) dan menghapus `logAction` dari klien.

## Tahap 4 — Code Splitting, Manual Chunks & Route Prefetching

- **Lazy Loading & Admin Isolation (`src/App.jsx`, `src/pages/admin/AdminRoutes.jsx`):**
  - Mengubah seluruh import halaman publik menjadi `React.lazy(() => import(...))` dengan `<Suspense fallback={<PageLoader />}>` (skeleton biru lembut).
  - Mengelompokkan `AdminLayout` dan seluruh halaman admin ke `src/pages/admin/AdminRoutes.jsx` sebagai satu lazy chunk terpisah agar tidak diunduh pengunjung publik.
- **Konfigurasi Build Vite (`vite.config.js`):**
  - Mengatur `build.target: 'es2020'`, `build.sourcemap: false`, `build.cssCodeSplit: true`, dan `manualChunks` (`vendor`, `charts`, `framer-motion`, `supabase`, `radix`).
- **Prefetch Navbar (`src/lib/routePrefetch.js`, `src/components/layout/Navbar.jsx`):**
  - Menambahkan prefetch ringan saat `onMouseEnter` dan `onFocus` pada link navigasi publik.
- **Hasil Build:** Chunk awal publik (`index` + `vendor` + `supabase` + `LandingPage`) turun menjadi **`188.19 kB` gzip** (`< 200 kB`), tanpa peringatan chunk > 500 kB.

## Tahap 5 — Optimasi Animasi, Komponen & Pencarian

- **Hapus GSAP (`src/pages/LandingPage.jsx`, `src/index.css`, `package.json`):**
  - Menghapus `gsap`, `ScrollTrigger`, dan dependensi `gsap`; marquee diganti animasi CSS `@keyframes marquee` dengan pause saat hover, dan reveal kartu langkah menggunakan Framer Motion.
- **Dekorasi Hero & `prefers-reduced-motion` (`src/pages/LandingPage.jsx`):**
  - Mengganti 18 elemen `Particles` (`Math.random`) dengan 3 blob gradien CSS statis (`hidden md:block motion-reduce:hidden`).
  - Menggunakan `useReducedMotion()` dari Framer Motion untuk menonaktifkan transform besar dan mempercepat durasi ke `0.35s`–`0.4s`.
- **Struktur Komponen & Memoization (`src/components/admin/AdminLayout.jsx`, `src/components/campus/CampusCard.jsx`):**
  - Memindahkan `SidebarContent` ke level modul agar tidak remount tiap render.
  - Membungkus `CampusCard` dengan `React.memo` dan mengganti `filtered` effect di `CampusListPage`, `AdminCampusPage`, serta `AdminMajorPage` menjadi `useMemo`.
- **Debounce Pencarian (`src/hooks/useDebounce.js`):**
  - Menambahkan `useDebounce(..., 300)` pada pencarian di `CampusListPage.jsx`, `AdminCampusPage.jsx`, dan `AdminMajorPage.jsx`.

## Tahap 6 — Query Optimization, TanStack Query, Gambar & Self-Hosted Font

- **Query & Server-Side Pagination (`src/lib/services.js`, `src/hooks/usePagination.jsx`, `supabase/migrations/003_dashboard_stats_rpc.sql`):**
  - Mengganti `select('*')` dengan daftar kolom eksplisit (`CAMPUS_LIST_COLUMNS`, `CAMPUS_DETAIL_COLUMNS`, `MAJOR_LIST_COLUMNS`).
  - Menambahkan pagination sisi server (`.range()`) pada `getCampuses` dan `getMajors`, serta mendukung mode `serverTotal` di `usePagination`.
  - Membuat RPC agregat `public.get_dashboard_stats()` di migrasi 003 (dibatasi untuk role `admin`/`editor`/`viewer`) dan mengganti penarikan log mentah di `getDashboardStats()`.
- **TanStack Query Cache (`src/lib/queryClient.js`, `src/hooks/useCampusQueries.js`, `src/main.jsx`):**
  - Menambahkan `QueryClientProvider` (`staleTime: 5 menit`) dan hooks `useCampusesQuery`, `useFeaturedCampusesQuery`, `useCampusDetailQuery`, `useMajorsQuery` dengan invalidasi otomatis setelah mutasi admin.
- **Gambar & Upload Logo (`CampusCard.jsx`, `CampusDetailPage.jsx`, `ComparePage.jsx`, `AdminCampusPage.jsx`, `services.js`):**
  - Menambahkan `loading="lazy"`, `decoding="async"`, `width`/`height` eksplisit, serta fallback inisial kampus pada `onError`.
  - Menambahkan `resizeImageMax256` di `uploadLogo` untuk mengecilkan logo > 256px sebelum diunggah ke Supabase Storage.
- **Self-Hosted Font, CSP & OG Image (`index.html`, `src/index.css`, `tailwind.config.js`, `vercel.json`, `public/og-image.png`):**
  - Menggunakan satu keluarga font (`Plus Jakarta Sans Variable`) secara self-hosted dengan `<link rel="preload">` di `index.html`, menghapus tautan Google Fonts, dan memperketat CSP (`font-src 'self'`).
  - Menyediakan `public/og-image.png` (1200x630) dengan URL absolut di `og:image` dan `twitter:image`.
  - Memperbaiki sisa referensi `marqueeRef` di `LandingPage.jsx` yang ditemukan saat audit Lighthouse.
- **Lighthouse Mobile (`vite preview`):** Score `61`, LCP `7.4 s`, TBT `30 ms`, CLS `0`.

## Tahap 7 — Fondasi Desain (Design Tokens, Skala Tipografi Fluid & Styleguide)

- **Palet & Token (`src/index.css`, `tailwind.config.js`):**
  - Mengonfigurasi variabel HSL biru-putih lembut (`#F7FAFF` background, `#FFFFFF` card, `#0B1F44` navy foreground, `#5B6B8A` muted, `#2563EB` primary, `#1D4ED8` hover, `#EAF1FF` primary-soft, `#F3F7FF` primary-softer, `#E2EAFB` border, `#3B82F6` ring, `--radius: 1rem`) serta `.admin-dark` bernada navy.
  - Menambahkan bayangan `shadow-soft` dan `shadow-float`, serta skala tipografi fluid (`display`, `h2`, `h3`, `body-lg`, `body`, `small`, `caption`) dengan minimum `1rem` (16px) di mobile.
- **Utility Components (`src/index.css`):**
  - Menambahkan `.section`, `.page-container`, `.title-accent`, `.badge-pill`, `.card-soft`, `.hero-gradient`; mempertahankan `.glass-card` dan `.mesh-bg` sementara dengan komentar `TODO`.
- **Meta & Styleguide (`index.html`, `src/pages/StyleguidePage.jsx`, `src/App.jsx`):**
  - Mengubah `theme-color` menjadi `#2563EB`.
  - Menambahkan halaman contoh `/_styleguide` (khusus `import.meta.env.DEV`) untuk menampilkan palet, tipografi, tombol, badge, kartu, dan input.

## Tahap 8 — Pembaruan Komponen UI & Komponen Baru

- **Komponen UI Dasar (`src/components/ui/`):**
  - `button.jsx`: tinggi minimum 44px (`default`/`lg`), `sm` 40px, `icon` 44×44, `rounded-full`, varian `default`, `soft`, `outline`, `white`, `ghost`, `link`, prop `withArrow`, `active:scale-[0.98]`, dan `focus-visible` ring.
  - `card.jsx`: `rounded-3xl`, `shadow-soft`, prop `interactive` dan varian `default`, `tinted`, `featured`.
  - `badge.jsx` & `src/lib/utils.js`: varian `pill` dengan ikon opsional; `getAccreditationColor` diseragamkan ke nuansa biru (`Unggul` biru tua, `A`/`Baik Sekali` biru, `B`/`Baik` sky, `C` slate).
  - `input.jsx`, `select.jsx`, `label.jsx`: tinggi 44px, `rounded-xl`, `text-base` (16px), border `#E2EAFB`, serta dukungan prop `error`.
  - `dialog.jsx`, `misc.jsx` (`AlertDialogContent`), `toast.jsx`: bottom sheet di mobile (`max-h-[85vh]`) dan toast di atas-tengah pada layar HP.
- **Komponen Baru:** `IconBadge.jsx`, `SectionHeader.jsx`, `StatCard.jsx`, `FeatureCard.jsx`, dan `FloatingCard.jsx`.
- **Styleguide:** `/_styleguide` diperbarui untuk menampilkan seluruh komponen baru.

## Tahap 9 — Redesign Navigasi, Footer, PublicLayout, 404 & FeatureDisabled

- **Navbar (`src/components/layout/Navbar.jsx`):**
  - Bar mengambang `rounded-full` (`top-3`, `shadow-soft`, `backdrop-blur-md`) di desktop dengan logo kiri, menu tengah, dan tombol CTA pill kanan.
  - Header ringkas di mobile dengan tombol menu 44×44 (`aria-expanded`, `aria-controls`, `aria-label`), sheet layar penuh beranimasi (`min-h-[48px]` per link, tombol CTA di dasar sheet, kunci scroll body, tutup otomatis saat ganti route atau tekan `Escape`).
  - Bottom tab bar mobile (`md:hidden`) dengan 4 item utama (`Beranda`, `Kampus`, `Rekomendasi`, `Bandingkan`) sesuai status feature flag dan `env(safe-area-inset-bottom)`.
- **Footer (`src/components/layout/Footer.jsx`):**
  - Gradien biru `#1D4ED8 -> #2563EB`, tautan dengan target sentuh 44px, serta dekorasi watermark `DreamCampus` transparan di layar desktop.
- **PublicLayout, 404 & FeatureDisabled (`src/App.jsx`, `src/components/FeatureGate.jsx`):**
  - Menambahkan skip-link `"Lewati ke konten"`, `min-h-dvh`, dan `pb-20 md:pb-0` pada `<main id="main-content">`.
  - Memperbarui tampilan halaman 404 dan `FeatureDisabledPage` dengan `.card-soft` di atas `.hero-gradient`, `IconBadge`, dan tombol pill.

## Tahap 10 — Redesign Landing Page (`src/pages/landing/*`)

- **Pemecahan Komponen (`src/pages/landing/`):**
  - `HeroSection.jsx`: latar `.hero-gradient`, badge pill, H1 skala fluid dengan `.title-accent`, subjudul maks 2 baris di HP, dua tombol penuh lebar di HP, serta 3 `FloatingCard` (skor kecocokan 92%, kartu kampus, estimasi biaya).
  - `TrustedStrip.jsx`: deret logo kampus grayscale lembut (marquee CSS di HP, grid 6 kolom di desktop, fallback inisial).
  - `StatsSection.jsx`: 4 `StatCard` (2×2 di HP, 4 kolom di desktop).
  - `FeaturesSection.jsx`: 4 `FeatureCard` (kartu pertama `featured` biru solid, sisanya putih) + chip bidang IT biru seragam dengan horizontal snap scroll di HP.
  - `HowItWorksSection.jsx`: 3 langkah bernomor dalam lingkaran biru dan garis penghubung tipis (vertikal di HP, horizontal di desktop).
  - `FeaturedCampusesSection.jsx`: carousel horizontal snap di HP, grid 3 kolom di desktop dengan `CampusCard` dan skeleton biru lembut.
  - `CtaBand.jsx`: blok gradien biru membulat besar dengan pola kotak halus transparan dan tombol putih.
- **Verifikasi:** `npm test` (26/26 lulus), `npm run build` (`LandingPage` chunk `17.78 kB` / `5.40 kB` gzip).

## Tahap 11 — Redesign Halaman Publik (Mobile-First & Tema Biru-Putih)

- **`CampusCard.jsx` & `CampusListPage.jsx`:**
  - Kartu kampus dengan logo di kotak biru lembut, `h3`, akreditasi nuansa biru, tombol `Detail`, dan ikon tambah ke perbandingan.
  - Pencarian full-width + tombol `Filter` membuka bottom sheet di mobile, filter row di desktop, chip filter aktif yang dapat dihapus, jumlah `"Menampilkan X kampus"`, serta empty state + tombol `"Reset filter"`.
- **`CampusDetailPage.jsx`:**
  - Header `.hero-gradient` dengan logo 80×80, badge akreditasi & lokasi, tab geser horizontal (`Ringkasan`, `Jurusan`, `Biaya & Fakta`), daftar jurusan berbentuk kartu, dan bar CTA lengket di bawah mobile.
- **`RecommendationPage.jsx`:**
  - Stepper 3 langkah dengan progress bar biru dan tombol Lanjut/Kembali lengket di bawah mobile; hasil menampilkan cincin skor persentase, rincian bobot sebagai bar biru, dan tombol Bagikan/Bandingkan.
- **`ComparePage.jsx`:**
  - Kartu bertumpuk per kampus di mobile dan tabel dengan kolom pertama lengket di desktop, serta lencana `"Terbaik"` biru lembut.
- **`PredictionPage.jsx`:**
  - Gauge persentase besar dengan penjelasan di bawahnya dan kartu disclaimer biru muda.
- **`JurusanInfoPage.jsx` & `AdsComponents.jsx`:**
  - Chip jurusan horizontal snap di mobile, accordion Prospek Karir, serta iklan/notifikasi bernuansa biru lembut dengan tombol tutup 44×44.


## Tahap C5 — Restyle Area Admin & Pemecahan Komponen
- **`AdminLayout.jsx`:**
  - Sidebar putih (`bg-card`) dengan item aktif `bg-primary-soft text-primary`, `SidebarContent` dipindahkan ke level modul, header ringkas dengan tombol menu 44×44, judul halaman dinamis (`PAGE_TITLES`), dan avatar inisial akun.
- **`AdminLoginPage.jsx`:**
  - Latar `.hero-gradient`, kartu putih `.card-soft`, input tinggi 48px (`h-12`), tombol masuk penuh lebar, pesan error ramah tanpa membocorkan keberadaan email, serta indikator lockout sementara.
- **`AdminDashboardPage.jsx` & `AdminStatistikPage.jsx`:**
  - Grid KPI 2×2 di mobile (`grid-cols-2 lg:grid-cols-4`), kartu ikon biru lembut seragam, palet grafik Recharts bernuansa biru (`#2563EB`, `#0EA5E9`, `#3B82F6`, `#6366F1`, `#60A5FA`, `#38BDF8`, `#64748B`), serta tooltip kompatibel `.admin-dark`.
- **`AdminCampusPage.jsx` & `AdminMajorPage.jsx`:**
  - Di `< 768px` (`md:hidden`) tampil sebagai daftar kartu dengan menu aksi tiga titik; di desktop (`hidden md:block`) tetap tabel dengan header lengket dan zebra lembut.
  - Form panel (`CampusFormPanel.jsx`, `MajorFormPanel.jsx`) dan dialog hapus semua (`DeleteAllDialog.jsx`) diekstrak ke `src/components/admin/campus/` dan `src/components/admin/major/` dengan layout bottom-sheet satu kolom di mobile dan tombol Simpan lengket di bawah.
- **`AdminIklanPage.jsx` & `AdminImportPage.jsx`:**
  - Dialog form (`AdFormDialog.jsx`, `NotifFormDialog.jsx`) dan konstanta diekstrak ke `src/components/admin/iklan/`; `PreviewTable` dan `DropZone` diekstrak ke `src/components/admin/import/ImportComponents.jsx`.
