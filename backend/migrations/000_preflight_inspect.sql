-- ============================================================================
-- Finacate MVP — Migration 000: Read-Only Preflight Table Inspection
-- Purpose: Run this FIRST in the Supabase SQL Editor to verify what tables
-- currently exist in your Supabase project before applying 001.
-- This script is 100% READ-ONLY and modifies zero data.
-- ============================================================================

SELECT
  table_name,
  (
    SELECT count(*)
    FROM information_schema.columns c
    WHERE c.table_schema = t.table_schema
      AND c.table_name = t.table_name
  ) AS column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
