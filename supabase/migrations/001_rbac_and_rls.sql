-- ============================================================================
-- Migration 001: RBAC (user_roles) & Hardened RLS Policies for DreamCampus
-- ============================================================================
-- Jalankan file ini di Supabase Dashboard -> SQL Editor (atau Supabase CLI).
-- Jangan menyertakan password atau kredensial nyata di dalam file migrasi ini.
-- ============================================================================

-- ─── 1. TABEL ROLE PENGGUNA (public.user_roles) ──────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('admin', 'editor', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own role" ON public.user_roles;
CREATE POLICY "Users can read own role"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Tidak ada policy INSERT/UPDATE/DELETE untuk client;
-- manajemen role hanya melalui Service Role atau SQL Editor.

-- ─── 2. FUNGSI HELPER RBAC (SECURITY DEFINER) ────────────────────────────────
CREATE OR REPLACE FUNCTION public.has_role(target_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = target_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role('admin');
$$;

REVOKE ALL ON FUNCTION public.has_role(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(TEXT) TO authenticated, anon;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, anon;

-- ─── 3. RLS: CAMPUSES ────────────────────────────────────────────────────────
ALTER TABLE public.campuses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read campuses" ON public.campuses;
DROP POLICY IF EXISTS "Admin insert campuses" ON public.campuses;
DROP POLICY IF EXISTS "Admin update campuses" ON public.campuses;
DROP POLICY IF EXISTS "Admin delete campuses" ON public.campuses;
DROP POLICY IF EXISTS "Staff insert campuses" ON public.campuses;
DROP POLICY IF EXISTS "Staff update campuses" ON public.campuses;
DROP POLICY IF EXISTS "Staff delete campuses" ON public.campuses;

CREATE POLICY "Public read campuses"
  ON public.campuses
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Staff insert campuses"
  ON public.campuses
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role('admin') OR public.has_role('editor'));

CREATE POLICY "Staff update campuses"
  ON public.campuses
  FOR UPDATE
  TO authenticated
  USING (public.has_role('admin') OR public.has_role('editor'))
  WITH CHECK (public.has_role('admin') OR public.has_role('editor'));

CREATE POLICY "Staff delete campuses"
  ON public.campuses
  FOR DELETE
  TO authenticated
  USING (public.has_role('admin') OR public.has_role('editor'));

-- ─── 4. RLS: MAJORS ──────────────────────────────────────────────────────────
ALTER TABLE public.majors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read majors" ON public.majors;
DROP POLICY IF EXISTS "Admin insert majors" ON public.majors;
DROP POLICY IF EXISTS "Admin update majors" ON public.majors;
DROP POLICY IF EXISTS "Admin delete majors" ON public.majors;
DROP POLICY IF EXISTS "Staff insert majors" ON public.majors;
DROP POLICY IF EXISTS "Staff update majors" ON public.majors;
DROP POLICY IF EXISTS "Staff delete majors" ON public.majors;

CREATE POLICY "Public read majors"
  ON public.majors
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Staff insert majors"
  ON public.majors
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role('admin') OR public.has_role('editor'));

CREATE POLICY "Staff update majors"
  ON public.majors
  FOR UPDATE
  TO authenticated
  USING (public.has_role('admin') OR public.has_role('editor'))
  WITH CHECK (public.has_role('admin') OR public.has_role('editor'));

CREATE POLICY "Staff delete majors"
  ON public.majors
  FOR DELETE
  TO authenticated
  USING (public.has_role('admin') OR public.has_role('editor'));

-- ─── 5. RLS: RECOMMENDATION_WEIGHTS ──────────────────────────────────────────
ALTER TABLE public.recommendation_weights ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin read recommendation_weights" ON public.recommendation_weights;
DROP POLICY IF EXISTS "Admin insert recommendation_weights" ON public.recommendation_weights;
DROP POLICY IF EXISTS "Admin update recommendation_weights" ON public.recommendation_weights;
DROP POLICY IF EXISTS "Admin delete recommendation_weights" ON public.recommendation_weights;
DROP POLICY IF EXISTS "Public read recommendation_weights" ON public.recommendation_weights;

CREATE POLICY "Public read recommendation_weights"
  ON public.recommendation_weights
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admin insert recommendation_weights"
  ON public.recommendation_weights
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin update recommendation_weights"
  ON public.recommendation_weights
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin delete recommendation_weights"
  ON public.recommendation_weights
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ─── 6. RLS: FEATURE_FLAGS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.feature_flags (
  id         INTEGER PRIMARY KEY DEFAULT 1,
  flags      JSONB NOT NULL DEFAULT '{"rekomendasi": true, "bandingkan": true, "prediksi": true}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read feature_flags" ON public.feature_flags;
DROP POLICY IF EXISTS "Admin insert feature_flags" ON public.feature_flags;
DROP POLICY IF EXISTS "Admin update feature_flags" ON public.feature_flags;
DROP POLICY IF EXISTS "Admin delete feature_flags" ON public.feature_flags;

CREATE POLICY "Public read feature_flags"
  ON public.feature_flags
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admin insert feature_flags"
  ON public.feature_flags
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin update feature_flags"
  ON public.feature_flags
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin delete feature_flags"
  ON public.feature_flags
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ─── 7. RLS & TRIGGER: AUDIT_LOGS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action     TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  table_name TEXT NOT NULL,
  record_id  TEXT,
  old_data   JSONB,
  new_data   JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin read audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Admin insert audit logs" ON public.audit_logs;

-- Hanya admin yang boleh SELECT; tidak ada policy INSERT/UPDATE/DELETE langsung dari klien.
CREATE POLICY "Admin read audit logs"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Trigger function SECURITY DEFINER untuk mencatat perubahan otomatis ke audit_logs
CREATE OR REPLACE FUNCTION public.log_audit_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.audit_logs (user_id, action, table_name, record_id, new_data)
    VALUES (auth.uid(), 'INSERT', TG_TABLE_NAME, (to_jsonb(NEW) ->> 'id'), to_jsonb(NEW));
    RETURN NEW;
  ELSIF (TG_OP = 'UPDATE') THEN
    INSERT INTO public.audit_logs (user_id, action, table_name, record_id, old_data, new_data)
    VALUES (auth.uid(), 'UPDATE', TG_TABLE_NAME, (to_jsonb(NEW) ->> 'id'), to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    INSERT INTO public.audit_logs (user_id, action, table_name, record_id, old_data)
    VALUES (auth.uid(), 'DELETE', TG_TABLE_NAME, (to_jsonb(OLD) ->> 'id'), to_jsonb(OLD));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS audit_campuses_changes ON public.campuses;
CREATE TRIGGER audit_campuses_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.campuses
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS audit_majors_changes ON public.majors;
CREATE TRIGGER audit_majors_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.majors
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS audit_weights_changes ON public.recommendation_weights;
CREATE TRIGGER audit_weights_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.recommendation_weights
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS audit_feature_flags_changes ON public.feature_flags;
CREATE TRIGGER audit_feature_flags_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.feature_flags
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

-- ─── 8. RLS: RECOMMENDATIONS_LOG ─────────────────────────────────────────────
ALTER TABLE public.recommendations_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public insert recommendations_log" ON public.recommendations_log;
DROP POLICY IF EXISTS "Anon insert recommendations_log" ON public.recommendations_log;
DROP POLICY IF EXISTS "Staff read recommendations_log" ON public.recommendations_log;

-- Anon & authenticated boleh INSERT dengan batasan panjang array & string; anon tidak boleh SELECT.
CREATE POLICY "Anon insert recommendations_log"
  ON public.recommendations_log
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (it_interests IS NULL OR cardinality(it_interests) <= 20)
    AND (location IS NULL OR char_length(location) <= 100)
    AND (accreditation IS NULL OR char_length(accreditation) <= 50)
    AND (tuition_range IS NULL OR char_length(tuition_range) <= 50)
    AND (result_count IS NULL OR (result_count >= 0 AND result_count <= 1000))
  );

CREATE POLICY "Staff read recommendations_log"
  ON public.recommendations_log
  FOR SELECT
  TO authenticated
  USING (
    public.has_role('admin')
    OR public.has_role('editor')
    OR public.has_role('viewer')
  );

-- ─── 9. STORAGE BUCKET: campus-logos ─────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('campus-logos', 'campus-logos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read campus-logos" ON storage.objects;
DROP POLICY IF EXISTS "Staff insert campus-logos" ON storage.objects;
DROP POLICY IF EXISTS "Staff update campus-logos" ON storage.objects;
DROP POLICY IF EXISTS "Staff delete campus-logos" ON storage.objects;

CREATE POLICY "Public read campus-logos"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'campus-logos');

CREATE POLICY "Staff insert campus-logos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'campus-logos'
    AND (public.has_role('admin') OR public.has_role('editor'))
  );

CREATE POLICY "Staff update campus-logos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'campus-logos'
    AND (public.has_role('admin') OR public.has_role('editor'))
  )
  WITH CHECK (
    bucket_id = 'campus-logos'
    AND (public.has_role('admin') OR public.has_role('editor'))
  );

CREATE POLICY "Staff delete campus-logos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'campus-logos'
    AND (public.has_role('admin') OR public.has_role('editor'))
  );
