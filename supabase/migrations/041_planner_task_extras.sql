-- ============================================================================
-- Migration 041: Planner extras on public.tasks
--
-- The /planner kanban UI stores two fields that have no column in tasks:
-- estimate (free text, e.g. "45 min") and tags. Add them so cloud sync
-- does not drop data. planner_subtasks (016) targets workspace_items and is
-- unrelated to this table.
-- ============================================================================

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS estimate TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT;
