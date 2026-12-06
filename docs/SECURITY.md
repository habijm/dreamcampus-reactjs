# Kebijakan & Arsitektur Keamanan — DreamCampus

Dokumen ini merangkum model ancaman, kontrol akses berbasis peran (RBAC/RLS), dan batas perlindungan yang diterapkan pada DreamCampus.

---

## 1. Model Ancaman Singkat

| Aset / Permukaan | Ancaman Utama | Mitigasi |
| --- | --- | --- |
| **Panel & API Admin (`/admin/*`)** | Eskalasi hak akses melalui manipulasi `user_metadata` di klien (`supabase.auth.updateUser`) | Role diverifikasi dari tabel `public.user_roles` (dan fungsi SQL `public.current_user_role()`) serta RLS PostgreSQL; `user_metadata` tidak pernah dipercaya untuk otorisasi. |
| **Data Kampus, Jurusan, Iklan, Notifikasi** | Mutasi tidak sah oleh pengunjung anonim atau user non-admin | Seluruh operasi `INSERT`, `UPDATE`, dan `DELETE` dibatasi oleh kebijakan RLS hanya untuk role `admin` / `editor` sesuai matriks izin. |
| **Input Form & Import File (XLSX/CSV)** | XSS via URL `javascript:`/`data:`, payload oversized, atau prototype pollution pada parser Excel lama | Paket `xlsx` diganti dengan `read-excel-file/browser` + `papaparse` (dynamic import), validasi URL aman (`isSafeUrl`/`sanitizeUrl`), sanitasi teks (`sanitizeText`), validasi Zod, serta batas file 5 MB dan 5.000 baris. |
| **Endpoint Login Admin** | Brute-force kredensial & enumerasi akun | Lockout progresif di sisi klien, pesan error generik tanpa membocorkan keberadaan email, serta rekomendasi pengaktifan CAPTCHA & Leaked Password Protection di Supabase Auth. |
| **Browser & Transport** | Clickjacking, MIME sniffing, injeksi skrip pihak ketiga, kebocoran cache halaman admin | Header keamanan di `vercel.json`: `CSP`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, dan `Cache-Control: no-store` untuk `/admin/*`. |

---

## 2. Row Level Security (RLS) & RBAC

Migrasi di `supabase/migrations/` menegakkan aturan berikut pada tingkat database PostgreSQL:

1. **`public.user_roles` (`001_rbac_and_rls.sql`)**
   - Menyimpan mapping `user_id -> role` (`admin`, `editor`, `viewer`).
   - Fungsi `public.current_user_role()` membaca role dari `public.user_roles` (atau `auth.jwt()` `app_metadata`), bukan `user_metadata`.
   - User biasa tidak dapat mengubah baris `user_roles` miliknya sendiri.

2. **`campuses` & `majors` (`001_rbac_and_rls.sql`, `002_ads_notifications_soft_delete.sql`)**
   - `SELECT` publik hanya mengembalikan baris aktif (`deleted_at IS NULL`).
   - `INSERT` / `UPDATE` / `DELETE` hanya diizinkan untuk `admin` dan `editor` (penghapusan permanen / `delete_all` dibatasi sesuai izin).

3. **`ads` & `notifications` (`002_ads_notifications_soft_delete.sql`)**
   - `SELECT` publik hanya untuk baris dengan `active = true`.
   - Operasi tulis hanya diizinkan untuk `admin` dan `editor`.

4. **Statistik Dashboard (`003_dashboard_stats_rpc.sql`)**
   - Fungsi/RPC agregat statistik hanya dapat diakses oleh role `admin`, `editor`, atau `viewer` sehingga log pencarian mentah tidak ditarik oleh klien publik.

---

## 3. Batas Rate Limit & Kontrol Sisi Server

- **Supabase Auth Rate Limits:** Gunakan konfigurasi bawaan Supabase Auth (rate limit endpoint `/auth/v1/token`, `/auth/v1/recover`, dan `/auth/v1/signup`), serta aktifkan **CAPTCHA** (Turnstile/hCaptcha) dan **Leaked Password Protection** di Dashboard Supabase Auth.
- **Database & Edge Protection:**
  - Pagination sisi server (`.range()`) membatasi ukuran respons daftar kampus dan jurusan.
  - Pencatatan log pencarian dilakukan secara terstruktur tanpa mengekspos data sensitif.
  - Upload logo kampus divalidasi tipe MIME (`PNG`, `JPEG`, `WEBP`), ukuran file, serta dimensi gambar (maks 256px saat kompresi/upload).

---

## 4. Pelaporan Kerentanan

Jika ditemukan celah keamanan, jangan mempublikasikan detail eksploitasi secara terbuka. Hubungi pengelola repositori dan lakukan rotasi kunci (`VITE_SUPABASE_ANON_KEY`, service role key, atau kredensial admin) segera apabila terjadi kebocoran.
