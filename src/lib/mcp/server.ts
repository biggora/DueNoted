/**
 * MCP Server Module
 * Main MCP server initialization and protocol helper functions
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';
import {
  LATEST_PROTOCOL_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import packageJson from '../../../package.json';
import type { McpAuthResult } from '@/lib/mcp/auth';
import { APP_NAME } from '@/lib/constants';
import { logger } from '@/lib/logger';
import {
  registerDocumentTools,
  registerReminderTools,
  registerSubscriptionTools,
} from '@/lib/mcp/tools';
import { registerUtilityTools } from '@/lib/mcp/tools/utility';

type JsonRpcId = string | number | null | undefined;

interface JsonRpcRequestLike {
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
}

interface RegisteredToolLike {
  title?: string;
  description?: string;
  inputSchema?: unknown;
  outputSchema?: unknown;
  annotations?: ToolAnnotations;
  enabled: boolean;
}

interface McpServerInternals {
  _registeredTools: Record<string, RegisteredToolLike>;
}

interface ProtocolInternals {
  _requestHandlers: Map<
    string,
    (request: JsonRpcRequestLike, extra: McpHandlerExtra) => Promise<unknown> | unknown
  >;
}

interface McpHandlerExtra {
  signal: AbortSignal;
  sessionId?: string;
  requestId: JsonRpcId;
  authInfo?: McpAuthResult;
  requestInfo: {
    headers: Record<string, string>;
  };
  sendNotification: (notification: unknown) => Promise<void>;
  sendRequest: (...args: unknown[]) => Promise<never>;
}

const FALLBACK_INPUT_SCHEMA = {
  type: 'object',
  properties: {},
  additionalProperties: true,
} as const;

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
        resources: {},
        prompts: {},
      },
    }
  );

  registerReminderTools(server);
  registerSubscriptionTools(server);
  registerDocumentTools(server);
  registerUtilityTools(server);

  logger.info({ msg: 'MCP server tools registered successfully' });

  return server;
}

function getRegisteredTools(server: McpServer): Record<string, RegisteredToolLike> {
  return (server as unknown as McpServerInternals)._registeredTools;
}

function getRequestHandlers(server: McpServer) {
  return (server.server as unknown as ProtocolInternals)._requestHandlers;
}

function createHandlerExtra(
  request: JsonRpcRequestLike,
  auth?: McpAuthResult,
  sessionId?: string
): McpHandlerExtra {
  const abortController = new AbortController();

  return {
    signal: abortController.signal,
    sessionId,
    requestId: request.id ?? 0,
    authInfo: auth,
    requestInfo: {
      headers: sessionId ? { 'mcp-session-id': sessionId } : {},
    },
    sendNotification: async () => undefined,
    sendRequest: async () => {
      throw new Error('Outbound MCP client requests are not supported by the DueNoted MCP route');
    },
  };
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
      resources: {},
      prompts: {},
    },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function normalizeInputSchema(inputSchema: unknown): z.ZodType | null {
  if (inputSchema instanceof z.ZodType) {
    return inputSchema;
  }

  if (!isPlainObject(inputSchema)) {
    return null;
  }

  const shapeEntries = Object.entries(inputSchema);
  if (shapeEntries.length === 0) {
    return z.object({});
  }

  if (shapeEntries.every(([, value]) => value instanceof z.ZodType)) {
    return z.object(Object.fromEntries(shapeEntries) as Record<string, z.ZodType>);
  }

  return null;
}

function serializeInputSchema(inputSchema: unknown) {
  const normalizedSchema = normalizeInputSchema(inputSchema);
  if (!normalizedSchema) {
    return FALLBACK_INPUT_SCHEMA;
  }

  const jsonSchema = z.toJSONSchema(normalizedSchema);
  return isPlainObject(jsonSchema) ? jsonSchema : FALLBACK_INPUT_SCHEMA;
}

export function listMcpTools() {
  const server = createMcpServer();
  const tools = getRegisteredTools(server);

  return Object.entries(tools)
    .filter(([, tool]) => tool.enabled)
    .map(([name, tool]) => ({
      name,
      title: tool.title,
      description: tool.description ?? '',
      inputSchema: serializeInputSchema(tool.inputSchema),
      annotations: tool.annotations,
    }));
}

export function getMcpTool(name: string): RegisteredToolLike | undefined {
  const server = createMcpServer();
  return getRegisteredTools(server)[name];
}

export function isReadOnlyMcpTool(name: string): boolean {
  return getMcpTool(name)?.annotations?.readOnlyHint === true;
}

export async function invokeMcpMethod(
  request: JsonRpcRequestLike,
  auth?: McpAuthResult,
  sessionId?: string
) {
  const server = createMcpServer();
  const handler = getRequestHandlers(server).get(request.method);

  if (!handler) {
    throw new Error(`MCP method not supported: ${request.method}`);
  }

  return await handler(request, createHandlerExtra(request, auth, sessionId));
}
