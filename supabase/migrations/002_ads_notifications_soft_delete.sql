-- ============================================================================
-- Migration 002: Ads, Notifications, Soft Delete (Recycle Bin) & Audit Triggers
-- ============================================================================
-- Jalankan setelah 001_rbac_and_rls.sql di Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- ─── 1. TABEL ADS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ads (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  url         TEXT NOT NULL,
  cta         TEXT NOT NULL DEFAULT 'Pelajari',
  type        TEXT NOT NULL CHECK (type IN ('banner', 'card', 'inline')),
  position    TEXT NOT NULL DEFAULT 'all',
  color       TEXT NOT NULL DEFAULT 'blue',
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active ads" ON public.ads;
DROP POLICY IF EXISTS "Staff read all ads" ON public.ads;
DROP POLICY IF EXISTS "Staff insert ads" ON public.ads;
DROP POLICY IF EXISTS "Staff update ads" ON public.ads;
DROP POLICY IF EXISTS "Staff delete ads" ON public.ads;

CREATE POLICY "Public read active ads"
  ON public.ads
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

CREATE POLICY "Staff read all ads"
  ON public.ads
  FOR SELECT
  TO authenticated
  USING (
    public.has_role('admin')
    OR public.has_role('editor')
    OR public.has_role('viewer')
  );

CREATE POLICY "Staff insert ads"
  ON public.ads
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role('admin') OR public.has_role('editor'));

CREATE POLICY "Staff update ads"
  ON public.ads
  FOR UPDATE
  TO authenticated
  USING (public.has_role('admin') OR public.has_role('editor'))
  WITH CHECK (public.has_role('admin') OR public.has_role('editor'));

CREATE POLICY "Staff delete ads"
  ON public.ads
  FOR DELETE
  TO authenticated
  USING (public.has_role('admin') OR public.has_role('editor'));

-- Seed default ads (hanya di SQL, tidak di bundle klien)
INSERT INTO public.ads (id, title, description, url, cta, type, position, color, active)
VALUES
  ('ad-1', 'Tryout SNBT Online Gratis', 'Latihan soal UTBK lengkap dengan pembahasan. Persiapkan dirimu!', 'https://example.com', 'Daftar Sekarang', 'banner', 'all', 'blue', true),
  ('ad-2', 'Beasiswa S1 Penuh 2025', 'Program beasiswa IT senilai Rp 50 juta/tahun. Daftar sekarang!', 'https://example.com', 'Pelajari', 'card', 'all', 'emerald', true),
  ('ad-3', 'Kursus Pemrograman Python', 'Belajar coding dari nol dengan mentor berpengalaman.', 'https://example.com', 'Mulai Belajar', 'inline', 'all', 'purple', true)
ON CONFLICT (id) DO NOTHING;

-- ─── 2. TABEL NOTIFICATIONS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.notifications (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('info', 'success', 'warning', 'urgent')),
  position    TEXT NOT NULL DEFAULT 'all',
  active      BOOLEAN NOT NULL DEFAULT true,
  dismissable BOOLEAN NOT NULL DEFAULT true,
  link        TEXT NOT NULL DEFAULT '',
  link_text   TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active notifications" ON public.notifications;
DROP POLICY IF EXISTS "Staff read all notifications" ON public.notifications;
DROP POLICY IF EXISTS "Staff insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Staff update notifications" ON public.notifications;
DROP POLICY IF EXISTS "Staff delete notifications" ON public.notifications;

CREATE POLICY "Public read active notifications"
  ON public.notifications
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

CREATE POLICY "Staff read all notifications"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (
    public.has_role('admin')
    OR public.has_role('editor')
    OR public.has_role('viewer')
  );

CREATE POLICY "Staff insert notifications"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role('admin') OR public.has_role('editor'));

CREATE POLICY "Staff update notifications"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (public.has_role('admin') OR public.has_role('editor'))
  WITH CHECK (public.has_role('admin') OR public.has_role('editor'));

CREATE POLICY "Staff delete notifications"
  ON public.notifications
  FOR DELETE
  TO authenticated
  USING (public.has_role('admin') OR public.has_role('editor'));

-- Seed default notifications (hanya di SQL, tidak di bundle klien)
INSERT INTO public.notifications (id, title, message, type, position, active, dismissable, link, link_text)
VALUES
  ('notif-1', '📅 Pendaftaran SNBT 2025 Dibuka', 'Pendaftaran SNBT gelombang 1 dibuka mulai 1 Maret – 15 Maret 2025. Persiapkan dokumenmu!', 'info', 'all', true, true, '', ''),
  ('notif-2', '🎉 Database Kampus Diperbarui', 'Kami baru menambahkan 3 kampus baru dengan program IT terkini.', 'success', 'kampus', true, true, '/kampus', 'Lihat Kampus Baru'),
  ('notif-3', '⚠️ Perhatian: Data Prediksi', 'Data prediksi peluang bersifat estimasi. Selalu cek pengumuman resmi kampus.', 'warning', 'prediksi', true, false, '', '')
ON CONFLICT (id) DO NOTHING;

-- ─── 3. SOFT DELETE (RECYCLE BIN) PADA CAMPUSES & MAJORS ─────────────────────
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.majors
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_campuses_deleted_at ON public.campuses(deleted_at);
CREATE INDEX IF NOT EXISTS idx_majors_deleted_at   ON public.majors(deleted_at);

-- Perbarui RLS campuses: publik hanya lihat deleted_at IS NULL; staff lihat semua; hard DELETE hanya admin
DROP POLICY IF EXISTS "Public read campuses" ON public.campuses;
DROP POLICY IF EXISTS "Staff read all campuses" ON public.campuses;
DROP POLICY IF EXISTS "Staff delete campuses" ON public.campuses;
DROP POLICY IF EXISTS "Admin permanent delete campuses" ON public.campuses;

CREATE POLICY "Public read campuses"
  ON public.campuses
  FOR SELECT
  TO anon, authenticated
  USING (deleted_at IS NULL);

CREATE POLICY "Staff read all campuses"
  ON public.campuses
  FOR SELECT
  TO authenticated
  USING (
    public.has_role('admin')
    OR public.has_role('editor')
    OR public.has_role('viewer')
  );

CREATE POLICY "Admin permanent delete campuses"
  ON public.campuses
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Perbarui RLS majors: publik hanya lihat deleted_at IS NULL; staff lihat semua; hard DELETE hanya admin
DROP POLICY IF EXISTS "Public read majors" ON public.majors;
DROP POLICY IF EXISTS "Staff read all majors" ON public.majors;
DROP POLICY IF EXISTS "Staff delete majors" ON public.majors;
DROP POLICY IF EXISTS "Admin permanent delete majors" ON public.majors;

CREATE POLICY "Public read majors"
  ON public.majors
  FOR SELECT
  TO anon, authenticated
  USING (deleted_at IS NULL);

CREATE POLICY "Staff read all majors"
  ON public.majors
  FOR SELECT
  TO authenticated
  USING (
    public.has_role('admin')
    OR public.has_role('editor')
    OR public.has_role('viewer')
  );

CREATE POLICY "Admin permanent delete majors"
  ON public.majors
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ─── 4. AUDIT LOG TRIGGERS UNTUK ADS & NOTIFICATIONS ─────────────────────────
DROP TRIGGER IF EXISTS audit_ads_changes ON public.ads;
CREATE TRIGGER audit_ads_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.ads
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS audit_notifications_changes ON public.notifications;
CREATE TRIGGER audit_notifications_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();
