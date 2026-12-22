import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import * as XLSX from 'xlsx';
import { BaseConnector, CSVConnector, WebhookConnector } from '../index';

describe('POS Connectors (CSV & Webhook)', () => {
  describe('BaseConnector.create factory', () => {
    it('creates CSVConnector and WebhookConnector instances', () => {
      const csv = BaseConnector.create('csv', {
        type: 'csv',
        watchDirectory: os.tmpdir(),
        filePattern: '*.csv',
        delimiter: ',',
        encoding: 'utf-8',
        pollingInterval: 60000,
      });
      const webhook = BaseConnector.create('webhook', {
        type: 'webhook',
        secret: 'top-secret',
        allowedIPs: [],
        path: '/webhooks/pos',
      });

      expect(csv).toBeInstanceOf(CSVConnector);
      expect(webhook).toBeInstanceOf(WebhookConnector);
    });
  });

  describe('CSVConnector', () => {
    let tempDir: string;

    beforeEach(() => {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mepos-csv-test-'));
    });

    afterEach(() => {
      fs.rmSync(tempDir, { recursive: true, force: true });
    });

    it('parses French POS CSV exports with comma decimals and groups by ticket', () => {
      const csvContent = [
        'num_ticket;date_vente;code_article;designation;qte;prix_unitaire',
        'T-1001;2026-12-20T12:00:00Z;POS-ESP;Espresso;2;2,50',
        'T-1001;2026-12-20T12:00:00Z;POS-CRO;Croissant;1;3,00',
        'T-1002;2026-12-20T12:15:00Z;POS-MOJ;Mojito;1;12,00',
      ].join('\n');

      const connector = new CSVConnector({
        type: 'csv',
        watchDirectory: tempDir,
        filePattern: '*.csv',
        delimiter: ';',
        encoding: 'utf-8',
        pollingInterval: 60000,
        defaultDepartmentId: 2,
      });

      const tickets = connector.parseBuffer(Buffer.from(csvContent, 'utf-8'), 'ventes.csv');

      expect(tickets).toHaveLength(2);
      expect(tickets[0].external_ticket_id).toBe('T-1001');
      expect(tickets[0].department_id).toBe(2);
      expect(tickets[0].items).toHaveLength(2);
      expect(tickets[0].items[0]).toMatchObject({
        external_product_id: 'POS-ESP',
        external_product_name: 'Espresso',
        quantity: 2,
        unit_price: 2.5,
      });
      expect(tickets[0].total_amount).toBe(8);
      expect(tickets[1].external_ticket_id).toBe('T-1002');
      expect(tickets[1].total_amount).toBe(12);
    });

    it('groups Z-report rows without ticket ID under a synthetic Z-report ticket', () => {
      const csvContent = [
        'produit,quantite,montant_ttc',
        'Chicha Menthe,5,75.00',
        'Thé Pignons,3,18.00',
      ].join('\n');

      const connector = new CSVConnector({
        type: 'csv',
        watchDirectory: tempDir,
        filePattern: '*.csv',
        delimiter: ',',
        encoding: 'utf-8',
        pollingInterval: 60000,
      });

      const tickets = connector.parseBuffer(Buffer.from(csvContent, 'utf-8'), 'rapport_z.csv', 4);
      expect(tickets).toHaveLength(1);
      expect(tickets[0].external_ticket_id).toContain('Z-rapport_z-');
      expect(tickets[0].department_id).toBe(4);
      expect(tickets[0].items).toHaveLength(2);
      expect(tickets[0].total_amount).toBe(93);
    });

    it('parses XLSX sales exports via custom column mapping', () => {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([
        { RefTicket: 'X-99', ArticleCode: 'SKU-42', QtySold: 3, TotalLine: 27 },
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Ventes');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

      const connector = new CSVConnector({
        type: 'csv',
        watchDirectory: tempDir,
        filePattern: '*.xlsx',
        delimiter: ',',
        encoding: 'utf-8',
        pollingInterval: 60000,
        columnMapping: {
          ticketId: 'RefTicket',
          productId: 'ArticleCode',
          quantity: 'QtySold',
          totalAmount: 'TotalLine',
        },
      });

      const tickets = connector.parseBuffer(buffer, 'export.xlsx', 1);
      expect(tickets).toHaveLength(1);
      expect(tickets[0].external_ticket_id).toBe('X-99');
      expect(tickets[0].items[0]).toMatchObject({
        external_product_id: 'SKU-42',
        quantity: 3,
        unit_price: 9,
      });
    });

    it('scans watchDirectory and filters by filePattern', async () => {
      fs.writeFileSync(path.join(tempDir, 'sales_01.csv'), 'ticket_id,product_id,quantity,unit_price\nT1,SKU1,2,5\n');
      fs.writeFileSync(path.join(tempDir, 'ignore.txt'), 'not a csv');

      const connector = new CSVConnector({
        type: 'csv',
        watchDirectory: tempDir,
        filePattern: 'sales_*.csv',
        delimiter: ',',
        encoding: 'utf-8',
        pollingInterval: 60000,
      });

      await connector.connect();
      expect(await connector.healthCheck()).toBe('healthy');

      const res = await connector.fetchSales();
      expect(res.success).toBe(true);
      expect(res.tickets).toHaveLength(1);
      expect(res.metadata?.filesProcessed).toBe(1);
    });
  });

  describe('WebhookConnector', () => {
    it('verifies HMAC-SHA256 signatures and IP allowlists', () => {
      const secret = 'webhook_secret_123';
      const connector = new WebhookConnector({
        type: 'webhook',
        secret,
        allowedIPs: ['192.168.1.50'],
        path: '/api/v1/sales/webhook',
      });

      const body = JSON.stringify({ id: 'W-1', items: [{ sku: 'CAF-1', quantity: 2, unit_price: 3 }] });
      const validSig = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');

      expect(connector.verifySignature(body, validSig)).toBe(true);
      expect(connector.verifySignature(body, 'sha256=deadbeef')).toBe(false);
      expect(connector.isIpAllowed('::ffff:192.168.1.50')).toBe(true);
      expect(connector.isIpAllowed('10.0.0.1')).toBe(false);
    });

    it('ingests and drains normalized webhook tickets', async () => {
      const connector = new WebhookConnector({
        type: 'webhook',
        secret: '',
        allowedIPs: [],
        path: '/hooks/pos',
      });

      await connector.connect();
      const ingested = connector.ingestPayload({
        ticket_id: 'WH-55',
        total: 15,
        items: [{ sku: 'PIZZA-M', name: 'Pizza Margherita', qty: 1, price: 15 }],
      }, 3);

      expect(ingested).toHaveLength(1);
      expect(ingested[0].department_id).toBe(3);

      const firstFetch = await connector.fetchSales();
      expect(firstFetch.tickets).toHaveLength(1);

      const secondFetch = await connector.fetchSales();
      expect(secondFetch.tickets).toHaveLength(0);
    });
  });
});
