/**
 * MCP Server Module
 * Main MCP server factory and server metadata
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  LATEST_PROTOCOL_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
} from '@modelcontextprotocol/sdk/types.js';
import packageJson from '../../../package.json';
import { APP_NAME } from '@/lib/constants';
import { logger } from '@/lib/logger';
import {
  registerDocumentTools,
  registerNotificationTools,
  registerReminderTools,
  registerSubscriptionTools,
} from '@/lib/mcp/tools';
import { registerUtilityTools } from '@/lib/mcp/tools/utility';

const MCP_SERVER_CONFIG = {
  name: 'duenoted',
  version: packageJson.version,
  description: `${APP_NAME} - Personal management SaaS for reminders, subscriptions, and documents`,
} as const;

export function createMcpServer(): McpServer {
  logger.info({ msg: 'Creating MCP server', config: MCP_SERVER_CONFIG });

  const server = new McpServer(
    {
      name: MCP_SERVER_CONFIG.name,
      version: MCP_SERVER_CONFIG.version,
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  registerReminderTools(server);
  registerSubscriptionTools(server);
  registerDocumentTools(server);
  registerNotificationTools(server);
  registerUtilityTools(server);

  logger.info({ msg: 'MCP server tools registered successfully' });

  return server;
}

export function getMcpServerInfo() {
  return {
    name: MCP_SERVER_CONFIG.name,
    version: MCP_SERVER_CONFIG.version,
    description: MCP_SERVER_CONFIG.description,
    protocolVersion: LATEST_PROTOCOL_VERSION,
    supportedProtocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
    capabilities: {
      tools: {},
    },
  };
}
