-- ============================================================================
-- Finacate MVP (Vercel + Supabase Only) — 000: Read-Only Preflight Check
-- Run this FIRST in Supabase SQL Editor to inspect any existing public tables.
-- 100% READ-ONLY: modifies zero tables or data.
-- ============================================================================

SELECT
  t.table_name,
  count(c.column_name) AS column_count
FROM information_schema.tables t
LEFT JOIN information_schema.columns c
  ON c.table_schema = t.table_schema AND c.table_name = t.table_name
WHERE t.table_schema = 'public'
  AND t.table_type = 'BASE TABLE'
GROUP BY t.table_name
ORDER BY t.table_name;
