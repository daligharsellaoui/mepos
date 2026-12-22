/**
 * mePOS STOCK — Connectors Module
 * ==================================
 * Barrel export for the connector architecture.
 */

import { BaseConnector } from './base.connector';
import { DatabaseConnector } from './database.connector';
import { APIConnector } from './api.connector';
import { CSVConnector } from './csv.connector';
import { WebhookConnector } from './webhook.connector';

BaseConnector.register('database', DatabaseConnector);
BaseConnector.register('api', APIConnector);
BaseConnector.register('csv', CSVConnector);
BaseConnector.register('webhook', WebhookConnector);

export { BaseConnector, DatabaseConnector, APIConnector, CSVConnector, WebhookConnector };
export type {
  ConnectorConfig,
  DatabaseConnectorConfig,
  APIConnectorConfig,
  CSVConnectorConfig,
  CSVColumnMapping,
  WebhookConnectorConfig,
  NormalizedTicket,
  NormalizedTicketItem,
  ConnectorHealth,
  ConnectorStatus,
  ConnectorResult,
} from './base.connector';

export { ConnectorRegistry, connectorRegistry } from './registry';
export type { ConnectorInfo } from './registry';
