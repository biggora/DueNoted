/**
 * MCP Server Module
 * Main MCP server initialization and configuration
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerReminderTools } from '@/lib/mcp/tools';
import { registerSubscriptionTools } from '@/lib/mcp/tools';
import { registerDocumentTools } from '@/lib/mcp/tools';
import { registerUtilityTools } from './tools/utility';
import { logger } from '@/lib/logger';
import { APP_NAME } from '@/lib/constants';

/**
 * MCP Server configuration
 */
const MCP_SERVER_CONFIG = {
  name: 'duenoted',
  version: '1.0.0',
  description: `${APP_NAME} - Personal management SaaS for reminders, subscriptions, and documents`,
} as const;

/**
 * Create and configure the MCP server instance
 *
 * @returns Configured MCP server instance
 */
export function createMcpServer(): McpServer {
  logger.info({ msg: 'Creating MCP server', config: MCP_SERVER_CONFIG });

  const server = new McpServer({
    name: MCP_SERVER_CONFIG.name,
    version: MCP_SERVER_CONFIG.version,
  });

  // Register all tool categories
  registerReminderTools(server);
  registerSubscriptionTools(server);
  registerDocumentTools(server);
  registerUtilityTools(server);

  logger.info({ msg: 'MCP server tools registered successfully' });

  return server;
}

/**
 * Get MCP server info for discovery/health checks
 *
 * @returns Server metadata
 */
export function getMcpServerInfo() {
  return {
    name: MCP_SERVER_CONFIG.name,
    version: MCP_SERVER_CONFIG.version,
    description: MCP_SERVER_CONFIG.description,
    protocolVersion: '2024-11-05',
    capabilities: {
      tools: {},
      resources: {},
    },
  };
}
