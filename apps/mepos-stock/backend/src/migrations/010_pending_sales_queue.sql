-- Migration 010: Pending Sales Items (Replay Queue for Unmapped POS Items)

CREATE TABLE IF NOT EXISTS pending_sales_items (
    id SERIAL PRIMARY KEY,
    tenant_id INT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    department_id INT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    connector_type VARCHAR(50) NOT NULL DEFAULT 'pos',
    external_ticket_id VARCHAR(100) NOT NULL,
    ticket_date TIMESTAMP WITH TIME ZONE NOT NULL,
    external_product_id VARCHAR(150) NOT NULL,
    external_product_name VARCHAR(255),
    quantity DECIMAL(12, 4) NOT NULL,
    unit_price DECIMAL(10, 4) NOT NULL DEFAULT 0,
    quantity_served DECIMAL(12, 4),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'replayed', 'ignored')),
    replayed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, department_id, external_ticket_id, external_product_id)
);

CREATE INDEX IF NOT EXISTS idx_pending_sales_tenant_status ON pending_sales_items(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_pending_sales_product ON pending_sales_items(tenant_id, connector_type, external_product_id);
