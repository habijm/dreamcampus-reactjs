-- ============================================================================
-- Migration 003: Aggregate RPC untuk Dashboard Stats (menggantikan query log mentah)
-- ============================================================================
-- Jalankan di Supabase Dashboard -> SQL Editor setelah 002_ads_notifications_soft_delete.sql.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_campuses  INTEGER;
  v_total_majors    INTEGER;
  v_total_searches  INTEGER;
  v_monthly         JSONB;
  v_top_recommended JSONB;
  v_it_interests    JSONB;
BEGIN
  IF NOT (
    public.has_role('admin')
    OR public.has_role('editor')
    OR public.has_role('viewer')
  ) THEN
    RAISE EXCEPTION 'Unauthorized: role admin/editor/viewer required';
  END IF;

  SELECT count(*)::int INTO v_total_campuses
  FROM public.campuses
  WHERE deleted_at IS NULL;

  SELECT count(*)::int INTO v_total_majors
  FROM public.majors
  WHERE deleted_at IS NULL;

  SELECT count(*)::int INTO v_total_searches
  FROM public.recommendations_log;

  SELECT coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_monthly
  FROM (
    SELECT
      to_char(date_trunc('month', created_at), 'Mon') AS month,
      count(*)::int AS searches
    FROM public.recommendations_log
    GROUP BY date_trunc('month', created_at)
    ORDER BY date_trunc('month', created_at) ASC
    LIMIT 12
  ) t;

  SELECT coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_top_recommended
  FROM (
    SELECT
      coalesce(c.short_name, r.top_campus_id) AS name,
      count(*)::int AS count
    FROM public.recommendations_log r
    LEFT JOIN public.campuses c ON c.id::text = r.top_campus_id AND c.deleted_at IS NULL
    WHERE r.top_campus_id IS NOT NULL
    GROUP BY coalesce(c.short_name, r.top_campus_id)
    ORDER BY count DESC
    LIMIT 5
  ) t;

  SELECT coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_it_interests
  FROM (
    SELECT
      replace(field, ' Development', ' Dev') AS field,
      count(*)::int AS count
    FROM public.recommendations_log,
         unnest(it_interests) AS field
    GROUP BY replace(field, ' Development', ' Dev')
    ORDER BY count DESC
    LIMIT 7
  ) t;

  RETURN jsonb_build_object(
    'total_campuses', v_total_campuses,
    'total_majors', v_total_majors,
    'total_searches', v_total_searches,
    'monthly_searches', v_monthly,
    'top_recommended', v_top_recommended,
    'it_interests', v_it_interests
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_dashboard_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats() TO authenticated;
