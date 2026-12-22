-- Rollback Migration 010: Pending Sales Items

DROP INDEX IF EXISTS idx_pending_sales_product;
DROP INDEX IF EXISTS idx_pending_sales_tenant_status;
DROP TABLE IF EXISTS pending_sales_items;
