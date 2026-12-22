/**
 * mePOS STOCK — Webhook Connector
 * =================================
 * Receives push sales payloads from external POS systems or middleware,
 * verifies HMAC-SHA256 signatures and optional IP allowlists, and normalizes tickets.
 */

import crypto from 'crypto';
import {
  BaseConnector,
  ConnectorHealth,
  ConnectorResult,
  NormalizedTicket,
  WebhookConnectorConfig,
} from './base.connector';

export class WebhookConnector extends BaseConnector {
  protected config: WebhookConnectorConfig;
  private pendingTickets: NormalizedTicket[] = [];

  constructor(config: WebhookConnectorConfig) {
    super(config);
    this.config = config;
  }

  async connect(): Promise<void> {
    this.status = 'connected';
    this.health = 'healthy';
    this.lastError = null;
  }

  async disconnect(): Promise<void> {
    this.pendingTickets = [];
    this.status = 'inactive';
    this.health = 'unknown';
  }

  async healthCheck(): Promise<ConnectorHealth> {
    this.health = this.config.path ? 'healthy' : 'degraded';
    return this.health;
  }

  /**
   * Verify HMAC-SHA256 signature from incoming webhook request.
   */
  verifySignature(rawBody: string | Buffer, signatureHeader?: string): boolean {
    if (!this.config.secret) return true;
    if (!signatureHeader) return false;

    const cleanSig = signatureHeader.replace(/^sha256=/i, '').trim();
    const expected = crypto
      .createHmac('sha256', this.config.secret)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(cleanSig, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }

  /**
   * Check whether the caller IP is allowed when allowedIPs is configured.
   */
  isIpAllowed(ip?: string): boolean {
    if (!this.config.allowedIPs || this.config.allowedIPs.length === 0) return true;
    if (!ip) return false;
    const normalized = ip.replace(/^::ffff:/, '');
    return this.config.allowedIPs.some((allowed) => allowed.replace(/^::ffff:/, '') === normalized);
  }

  /**
   * Ingest and buffer a raw webhook payload (single ticket, ticket array, or wrapped object).
   */
  ingestPayload(payload: any, departmentId?: number): NormalizedTicket[] {
    const rawList = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.tickets)
        ? payload.tickets
        : payload
          ? [payload]
          : [];

    const normalized = this.normalize(rawList, departmentId);
    this.pendingTickets.push(...normalized);
    this.lastSyncAt = new Date();
    return normalized;
  }

  async fetchSales(): Promise<ConnectorResult> {
    const tickets = this.pendingTickets.splice(0, this.pendingTickets.length);
    return {
      success: true,
      tickets,
      errors: [],
      warnings: [],
      metadata: { path: this.config.path, drainedCount: tickets.length },
    };
  }

  normalize(rawData: any[], departmentId?: number): NormalizedTicket[] {
    return rawData
      .filter((t) => t && (t.external_ticket_id || t.ticket_id || t.id))
      .map((ticket: any) => ({
        external_ticket_id: String(ticket.external_ticket_id || ticket.ticket_id || ticket.id),
        ticket_date: ticket.ticket_date || ticket.date || ticket.created_at || new Date().toISOString(),
        total_amount: parseFloat(ticket.total_amount ?? ticket.total ?? ticket.amount ?? 0) || 0,
        department_id: departmentId || ticket.department_id,
        items: (ticket.items || ticket.line_items || []).map((item: any) => ({
          ...(item.recipe_id ? { recipe_id: Number(item.recipe_id) } : {}),
          ...(item.external_product_id || item.sku || item.code
            ? { external_product_id: String(item.external_product_id || item.sku || item.code) }
            : {}),
          ...(item.external_product_name || item.name
            ? { external_product_name: String(item.external_product_name || item.name) }
            : {}),
          quantity: parseFloat(item.quantity ?? item.qty ?? 0) || 0,
          unit_price: parseFloat(item.unit_price ?? item.price ?? 0) || 0,
          quantity_served: item.quantity_served !== undefined ? parseFloat(item.quantity_served) : undefined,
        })),
      }));
  }
}
