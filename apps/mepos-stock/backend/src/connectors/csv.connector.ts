/**
 * mePOS STOCK — CSV / Excel Sales Connector
 * ===========================================
 * Ingests sales exports and Z-reports (CSV, XLSX, XLS) from closed third-party POS
 * systems without requiring access to the POS source code or database.
 */

import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  BaseConnector,
  CSVColumnMapping,
  CSVConnectorConfig,
  ConnectorHealth,
  ConnectorResult,
  NormalizedTicket,
  NormalizedTicketItem,
} from './base.connector';

const DEFAULT_COLUMN_ALIASES: Record<keyof CSVColumnMapping, string[]> = {
  ticketId: ['ticket_id', 'external_ticket_id', 'id_ticket', 'num_ticket', 'numero', 'receipt_id', 'order_id', 'ticket'],
  ticketDate: ['ticket_date', 'date', 'date_vente', 'sold_at', 'created_at', 'datetime'],
  productId: ['external_product_id', 'product_id', 'code', 'sku', 'article_id', 'plu', 'code_article', 'recipe_id'],
  productName: ['product_name', 'designation', 'produit', 'article', 'libelle', 'name', 'item_name'],
  quantity: ['quantity', 'qty', 'qte', 'quantite', 'count'],
  unitPrice: ['unit_price', 'prix_unitaire', 'pu', 'price', 'prix', 'amount'],
  totalAmount: ['total_amount', 'total', 'montant_ttc', 'montant', 'line_total'],
  departmentId: ['department_id', 'departement_id', 'dept_id', 'point_vente_id'],
};

function matchesFilePattern(filename: string, pattern: string): boolean {
  if (!pattern || pattern === '*' || pattern === '*.*') return true;
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`, 'i').test(filename);
}

function parseNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val !== 'string') return 0;
  const normalized = val.trim().replace(/\s+/g, '').replace(',', '.');
  const parsed = parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export class CSVConnector extends BaseConnector {
  protected config: CSVConnectorConfig;

  constructor(config: CSVConnectorConfig) {
    super(config);
    this.config = config;
  }

  async connect(): Promise<void> {
    this.status = 'inactive';
    this.lastError = null;

    try {
      if (!this.config.watchDirectory) {
        throw new Error('watchDirectory is required for CSVConnector');
      }
      if (!fs.existsSync(this.config.watchDirectory)) {
        throw new Error(`Watch directory does not exist: ${this.config.watchDirectory}`);
      }
      fs.accessSync(this.config.watchDirectory, fs.constants.R_OK);
      this.status = 'connected';
      this.health = 'healthy';
    } catch (error: any) {
      this.status = 'error';
      this.health = 'unhealthy';
      this.lastError = error.message;
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    this.status = 'inactive';
    this.health = 'unknown';
  }

  async healthCheck(): Promise<ConnectorHealth> {
    try {
      if (this.config.watchDirectory && fs.existsSync(this.config.watchDirectory)) {
        fs.accessSync(this.config.watchDirectory, fs.constants.R_OK);
        this.health = 'healthy';
      } else {
        this.health = 'unhealthy';
        this.lastError = `Directory not accessible: ${this.config.watchDirectory}`;
      }
    } catch (error: any) {
      this.health = 'unhealthy';
      this.lastError = error.message;
    }
    return this.health;
  }

  async fetchSales(lastSyncTimestamp?: Date): Promise<ConnectorResult> {
    const result: ConnectorResult = {
      success: false,
      tickets: [],
      errors: [],
      warnings: [],
    };

    try {
      if (!fs.existsSync(this.config.watchDirectory)) {
        result.errors.push(`Watch directory not found: ${this.config.watchDirectory}`);
        return result;
      }

      const entries = fs.readdirSync(this.config.watchDirectory, { withFileTypes: true });
      const pattern = this.config.filePattern || '*.csv';
      const files = entries
        .filter((e) => e.isFile() && matchesFilePattern(e.name, pattern))
        .map((e) => {
          const fullPath = path.join(this.config.watchDirectory, e.name);
          const stat = fs.statSync(fullPath);
          return { name: e.name, fullPath, mtime: stat.mtime };
        })
        .filter((f) => !lastSyncTimestamp || f.mtime > lastSyncTimestamp)
        .sort((a, b) => a.mtime.getTime() - b.mtime.getTime());

      for (const file of files) {
        try {
          const buffer = fs.readFileSync(file.fullPath);
          const tickets = this.parseBuffer(buffer, file.name, this.config.defaultDepartmentId);
          result.tickets.push(...tickets);
        } catch (err: any) {
          result.warnings.push(`Failed to parse ${file.name}: ${err.message}`);
        }
      }

      result.success = true;
      result.metadata = { filesProcessed: files.length, ticketsFound: result.tickets.length };
      this.lastSyncAt = new Date();
    } catch (error: any) {
      result.errors.push(`CSV directory scan failed: ${error.message}`);
      this.lastError = error.message;
    }

    return result;
  }

  /**
   * Parse a CSV or Excel buffer into normalized tickets (usable both by folder watch & HTTP upload).
   */
  parseBuffer(buffer: Buffer, filename: string, departmentId?: number): NormalizedTicket[] {
    const ext = path.extname(filename).toLowerCase();
    let rows: Record<string, any>[] = [];

    if (ext === '.xlsx' || ext === '.xls') {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) return [];
      rows = XLSX.utils.sheet_to_json<Record<string, any>>(workbook.Sheets[firstSheet], { defval: '' });
    } else {
      const encoding = (this.config.encoding as BufferEncoding) || 'utf-8';
      const content = buffer.toString(encoding).replace(/^\uFEFF/, '');
      const parsed = Papa.parse<Record<string, any>>(content, {
        header: true,
        skipEmptyLines: true,
        delimiter: this.config.delimiter || '',
        transformHeader: (h: string) => h.trim(),
      });
      if (parsed.errors.length > 0 && parsed.data.length === 0) {
        throw new Error(parsed.errors[0].message);
      }
      rows = parsed.data;
    }

    const baseName = path.basename(filename, ext);
    return this.normalize(rows, departmentId, baseName);
  }

  /**
   * Resolve a field value from a row using explicit columnMapping first, then common aliases.
   */
  private extractField(row: Record<string, any>, field: keyof CSVColumnMapping): any {
    const explicitCol = this.config.columnMapping?.[field];
    if (explicitCol && row[explicitCol] !== undefined && row[explicitCol] !== '') {
      return row[explicitCol];
    }

    const lowerMap = new Map<string, any>();
    for (const [key, value] of Object.entries(row)) {
      lowerMap.set(key.toLowerCase().trim(), value);
    }

    for (const alias of DEFAULT_COLUMN_ALIASES[field]) {
      const val = lowerMap.get(alias);
      if (val !== undefined && val !== '') {
        return val;
      }
    }
    return undefined;
  }

  normalize(rawData: any[], departmentId?: number, sourceBatchName?: string): NormalizedTicket[] {
    if (!Array.isArray(rawData) || rawData.length === 0) return [];

    const grouped = new Map<string, NormalizedTicket>();
    const fallbackBatchId = sourceBatchName
      ? `Z-${sourceBatchName}-${new Date().toISOString().slice(0, 10)}`
      : `Z-IMPORT-${Date.now()}`;

    for (const row of rawData) {
      if (!row || typeof row !== 'object') continue;

      const qty = parseNumber(this.extractField(row, 'quantity'));
      if (qty <= 0) continue;

      const rawTicketId = this.extractField(row, 'ticketId');
      const ticketId = rawTicketId ? String(rawTicketId).trim() : fallbackBatchId;
      const rawDate = this.extractField(row, 'ticketDate');
      const ticketDate = rawDate ? new Date(rawDate).toISOString() : new Date().toISOString();

      const rawProductId = this.extractField(row, 'productId');
      const rawProductName = this.extractField(row, 'productName');
      const unitPrice = parseNumber(this.extractField(row, 'unitPrice'));
      const rowTotal = parseNumber(this.extractField(row, 'totalAmount'));
      const rawDept = this.extractField(row, 'departmentId');
      const resolvedDeptId = departmentId ?? (rawDept ? parseInt(String(rawDept), 10) : this.config.defaultDepartmentId);

      const numericRecipeId =
        rawProductId !== undefined && /^\d+$/.test(String(rawProductId).trim()) && !rawProductName
          ? parseInt(String(rawProductId).trim(), 10)
          : undefined;

      const externalId = rawProductId
        ? String(rawProductId).trim()
        : rawProductName
          ? String(rawProductName).trim()
          : undefined;

      if (!numericRecipeId && !externalId) continue;

      const item: NormalizedTicketItem = {
        ...(numericRecipeId ? { recipe_id: numericRecipeId } : {}),
        ...(externalId ? { external_product_id: externalId } : {}),
        ...(rawProductName ? { external_product_name: String(rawProductName).trim() } : {}),
        quantity: qty,
        unit_price: unitPrice || (qty > 0 && rowTotal > 0 ? rowTotal / qty : 0),
      };

      const lineAmount = rowTotal > 0 ? rowTotal : item.unit_price * item.quantity;

      if (!grouped.has(ticketId)) {
        grouped.set(ticketId, {
          external_ticket_id: ticketId,
          ticket_date: ticketDate,
          total_amount: 0,
          department_id: resolvedDeptId,
          items: [],
        });
      }

      const ticket = grouped.get(ticketId)!;
      ticket.items.push(item);
      ticket.total_amount = Math.round((ticket.total_amount + lineAmount) * 1000) / 1000;
    }

    return Array.from(grouped.values());
  }
}
