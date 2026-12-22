-- Rollback Migration 013: Multi-Stock Par Levels, Two-Step Transfer Transit, and Flash Count Sessions

ALTER TABLE inventory_counts DROP COLUMN IF EXISTS session_type;

ALTER TABLE transfer_requests
  DROP COLUMN IF EXISTS notes,
  DROP COLUMN IF EXISTS transit_loss_quantity,
  DROP COLUMN IF EXISTS received_quantity,
  DROP COLUMN IF EXISTS received_at,
  DROP COLUMN IF EXISTS received_by,
  DROP COLUMN IF EXISTS dispatched_at,
  DROP COLUMN IF EXISTS dispatched_by;

DROP INDEX IF EXISTS idx_par_levels_dept;
DROP TABLE IF EXISTS department_par_levels;
