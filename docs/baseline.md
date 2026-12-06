# Baseline Report — DreamCampus

- **Tanggal:** 2026-12-06
- **Branch:** `chore/hardening-and-redesign`

## 1. Bundle Size (`npm run build`)

- **Tool:** Vite v6.4.2 (`2745 modules transformed`, built in `9.63s`)
- **Total JS:** `1,873.85 kB` (gzip: `555.77 kB`)
- **Chunk JS terbesar:** `dist/assets/index-DGZZconc.js` — `1,873.85 kB` (gzip: `555.77 kB`)
- **Asset lain:**
  - `dist/assets/index-CEYUsOzM.css` — `69.05 kB` (gzip: `11.98 kB`)
  - `dist/index.html` — `6.22 kB` (gzip: `1.75 kB`)
- **Catatan build:**
  - Chunk JS melebihi batas peringatan 500 kB (belum ada code-splitting).
  - Terdapat peringatan Vite mengenai modul yang di-import secara dinamis sekaligus statis (`src/lib/featureFlags.js`, `src/lib/services.js`, `src/lib/adsManager.js`).

## 2. Security Audit (`npm audit --omit=dev`)

- **Ringkasan:** `7 vulnerabilities (2 moderate, 5 high)`

| Package | Severity | Keterangan | Fix |
| --- | --- | --- | --- |
| `nanoid` (`<=3.3.17`) | high | Non-secure generators / custom generators infinite loop (GHSA-28wg-ghj8-5hjv, GHSA-2v37-7h3g-55p8) | `npm audit fix` |
| `postcss` (`<=8.5.22`) | high | `sourceMappingURL` path traversal / arbitrary `.map` file disclosure (GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849) | `npm audit fix` |
| `postcss-selector-parser` (`<=6.1.4`) | moderate | DoS via uncontrolled AST recursion / quadratic complexity (GHSA-w9m9-85wc-3x92, GHSA-rj75-hqrm-r3gf) | `npm audit fix` |
| `react-router` (`6.0.0 - 7.18.2`) / `react-router-dom` (`6.0.0-alpha.0 - 7.17.0`) | high | Open redirect, arbitrary constructor injection, ReDoS (GHSA-wrjc-x8rr-h8h6, GHSA-337j-9hxr-rhxg, GHSA-7m2v-44vx-v55w, GHSA-x8j4-g9rr-8j87) | `npm audit fix` |
| `source-map-js` (`1.0.0 - 1.2.1`) | high | Event-loop DoS via indexed source-map section offsets (GHSA-68fv-2mgg-jv7q) | `npm audit fix` |
| `xlsx` (`*`) | high | Prototype Pollution & ReDoS (GHSA-4r6h-8v6p-xvw6, GHSA-5pgg-2g8v-p4x9) | No fix available |

---

## 3. Perbandingan Setelah Hardening Dependensi & Penggantian `xlsx`

### Bundle Size (Sebelum vs Sesudah)

| Metrik | Sebelum (`xlsx`) | Sesudah (`read-excel-file` + `papaparse` dynamic) | Perubahan |
| --- | --- | --- | --- |
| **Chunk utama (terbesar)** | `1,873.85 kB` (gzip: `555.77 kB`) | `1,540.63 kB` (gzip: `441.41 kB`) | **-333.22 kB** (`-114.36 kB` gzip) |
| **Total JS (semua chunk)** | `1,873.85 kB` (gzip: `555.77 kB`) | `1,613.15 kB` (gzip: `465.73 kB`) | **-260.70 kB** (`-90.04 kB` gzip) |
| **Chunk dinamis import** | — | `53.07 kB` (`read-excel-file/browser`) + `19.45 kB` (`papaparse`) | Dipisahkan dari bundle utama |

### Security Audit (`npm audit --omit=dev`)

| Metrik | Sebelum | Sesudah |
| --- | --- | --- |
| **Total vulnerabilities** | `7 vulnerabilities (2 moderate, 5 high)` | `2 vulnerabilities (1 moderate, 1 high)` |
| **Terselesaikan** | `nanoid`, `postcss`, `postcss-selector-parser`, `source-map-js`, `xlsx` | 5 paket terselesaikan / dihapus |
| **Tersisa** | `react-router` / `react-router-dom` (`6.x`) | `react-router` / `react-router-dom` (`6.0.0 - 7.18.2`): perbaikan membutuhkan upgrade major ke `react-router-dom@7.18.7` (`--force`), ditunda agar tidak memicu breaking change. |

---

## 4. Perbandingan Setelah Code-Splitting & Manual Chunks

### Ringkasan Ukuran Chunk (Sebelum vs Sesudah)

| Metrik | Baseline Awal | Sesudah Code-Splitting | Perubahan |
| --- | --- | --- | --- |
| **Chunk terbesar** | `1,873.85 kB` (`555.77 kB` gzip) | `420.96 kB` (`113.67 kB` gzip — `charts`, hanya admin) | **-77.5%** (raw) / **-79.5%** (gzip) |
| **Entry + Vendor + Supabase + LandingPage (Publik Awal)** | `1,873.85 kB` (`555.77 kB` gzip) | `592.80 kB` (`188.19 kB` gzip) | **-66.1%** gzip (`< 200 kB` target tercapai) |
| **Admin chunk (`AdminRoutes`)** | Masuk bundle utama | `249.39 kB` (`62.20 kB` gzip) | Lazy-loaded hanya di `/admin/*` |
| **Recharts (`charts`)** | Masuk bundle utama | `420.96 kB` (`113.67 kB` gzip) | Lazy-loaded hanya di admin |
| **Excel/CSV (`read-excel-file` + `papaparse`)** | `xlsx` di bundle utama | `53.07 kB` + `19.45 kB` (`17.07 + 7.25 kB` gzip) | Dimuat dinamis saat upload file |
| **Peringatan chunk > 500 kB** | Ada | **Tidak ada** | Teratasi |

---

## 5. Pengukuran Lighthouse Mobile & Optimasi Query/Asset

- **Command:** `npx lighthouse http://127.0.0.1:4173 --preset=perf --form-factor=mobile` (terhadap `vite preview`)
- **Performance Score:** `61`
- **LCP (Largest Contentful Paint):** `7.4 s`
- **TBT (Total Blocking Time):** `30 ms`
- **CLS (Cumulative Layout Shift):** `0`


---

## 6. Lighthouse Mobile Akhir (Setelah Redesign & Perbaikan Aksesibilitas)

- **Command:** `npx lighthouse http://127.0.0.1:4173/<route> --only-categories=performance,accessibility,best-practices,seo` (terhadap `vite preview` lokal)
- **Perbandingan Beranda (`/`):**
  - **Sebelum (Tahap 6):** Performance `61`, LCP `7.4 s`, TBT `30 ms`, CLS `0`
  - **Sesudah (Akhir):** Performance `81`, Accessibility `96`, Best Practices `100`, SEO `100`, LCP `3.9 s`, TBT `20 ms`, CLS `0`

| Route | Performance | Accessibility | Best Practices | SEO | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` (Beranda) | **81** | **96** | **100** | **100** | `3.9 s` | `20 ms` | `0` |
| `/kampus` | **68** | **100** | **100** | **100** | `3.9 s` | `30 ms` | `0.258` |
| `/rekomendasi` | **75** | **100** | **100** | **100** | `3.9 s` | `50 ms` | `0.14` |

> **Catatan:** Accessibility (`>= 95`), Best Practices (`100`), dan SEO (`100`) telah memenuhi target di seluruh halaman yang diuji. Skor Performance mobile pada `vite preview` lokal (simulasi Slow 4G tanpa kompresi/CDN HTTP/2) berada di `68–81` dengan `TBT 20–50 ms`.
