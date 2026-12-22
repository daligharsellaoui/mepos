-- Migration 013: Multi-Stock Par Levels, Two-Step Transfer Transit, and Flash Count Sessions

CREATE TABLE IF NOT EXISTS department_par_levels (
    id SERIAL PRIMARY KEY,
    tenant_id INT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    department_id INT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    ingredient_id INT NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    min_quantity DECIMAL(12, 4) NOT NULL DEFAULT 0,
    par_quantity DECIMAL(12, 4) NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, department_id, ingredient_id)
);

CREATE INDEX IF NOT EXISTS idx_par_levels_dept ON department_par_levels(tenant_id, department_id);

ALTER TABLE transfer_requests DROP CONSTRAINT IF EXISTS transfer_requests_status_check;
ALTER TABLE transfer_requests ADD CONSTRAINT transfer_requests_status_check
  CHECK (status IN ('pending', 'in_transit', 'approved', 'received', 'rejected'));

ALTER TABLE transfer_requests
  ADD COLUMN IF NOT EXISTS dispatched_by INT REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS dispatched_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS received_by INT REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS received_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS received_quantity DECIMAL(12, 4),
  ADD COLUMN IF NOT EXISTS transit_loss_quantity DECIMAL(12, 4) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE inventory_counts
  ADD COLUMN IF NOT EXISTS session_type VARCHAR(20) NOT NULL DEFAULT 'full';
