# DueNoted MCP Server Documentation

The DueNoted MCP Server enables AI assistants (like Claude Desktop) to interact with your DueNoted account for managing reminders, subscriptions, and documents via the [Model Context Protocol (MCP)](https://modelcontextprotocol.io/).

## Quick Start

### 1. Generate an API Key

1. Log in to your DueNoted account
2. Navigate to **Settings** → **API Keys**
3. Create a new API key with `FULL_ACCESS` or `SYNC` permission
4. Copy the generated API key (starts with `sk_`)

### 2. Configure Claude Desktop

Add the following to your Claude Desktop configuration file:

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "duenoted": {
      "url": "https://your-duenoted-instance.com/api/mcp",
      "headers": {
        "x-api-key": "sk_your_key"
      }
    }
  }
}
```

For local development:

```json
{
  "mcpServers": {
    "duenoted": {
      "url": "http://localhost:3100/api/mcp",
      "headers": {
        "x-api-key": "sk_your_key"
      }
    }
  }
}
```

### 3. Restart Claude Desktop

After updating the configuration, restart Claude Desktop to load the MCP server.

---

## Available Tools

### Reminders

| Tool                | Description                              |
| ------------------- | ---------------------------------------- |
| `list_reminders`    | List all reminders with optional filters |
| `get_reminder`      | Get details of a specific reminder       |
| `create_reminder`   | Create a new reminder                    |
| `update_reminder`   | Update an existing reminder              |
| `complete_reminder` | Mark a reminder as completed             |
| `delete_reminder`   | Delete a reminder                        |

#### Example Usage

```
You: Create a reminder for my dentist appointment on March 15th at 2 PM
Claude: [Uses create_reminder tool] I've created a reminder for your dentist appointment on March 15th, 2025 at 2:00 PM.

You: Show me all my high-priority reminders
Claude: [Uses list_reminders tool] Here are your high-priority reminders: [lists reminders]
```

### Subscriptions

| Tool                   | Description                                  |
| ---------------------- | -------------------------------------------- |
| `list_subscriptions`   | List all subscriptions with optional filters |
| `get_subscription`     | Get details of a specific subscription       |
| `create_subscription`  | Create a new subscription                    |
| `update_subscription`  | Update an existing subscription              |
| `archive_subscription` | Archive a subscription                       |
| `delete_subscription`  | Delete a subscription                        |

#### Example Usage

```
You: Add my Netflix subscription, it's $15.99 monthly, started today
Claude: [Uses create_subscription tool] I've added your Netflix subscription ($15.99/month).

You: How much am I spending on subscriptions each month?
Claude: [Uses get_summary tool] Your monthly subscription spending is approximately $127.45.
```

### Documents

| Tool              | Description                              |
| ----------------- | ---------------------------------------- |
| `list_documents`  | List all documents with optional filters |
| `get_document`    | Get details of a specific document       |
| `create_document` | Create a new document                    |
| `update_document` | Update an existing document              |
| `delete_document` | Delete a document                        |

#### Example Usage

```
You: My passport expires on August 20th, 2026. Add it to my documents.
Claude: [Uses create_document tool] I've added your passport with expiry date August 20th, 2026.

You: Which documents are expiring in the next 30 days?
Claude: [Uses list_documents with expiringSoon filter] Here are your documents expiring soon: [lists documents]
```

### Utility Tools

| Tool              | Description                      |
| ----------------- | -------------------------------- |
| `get_summary`     | Get dashboard summary statistics |
| `list_categories` | List all categories              |
| `search`          | Global search across all items   |

---

## Permissions

The MCP Server respects your API key permissions:

| Permission    | Read Operations | Write Operations     |
| ------------- | --------------- | -------------------- |
| `SYNC`        | ✅              | ❌                   |
| `FULL_ACCESS` | ✅              | ✅                   |
| `READ_ONLY`   | ❌              | ❌ (blocked for MCP) |

---

## API Endpoint

- **URL:** `/api/mcp`
- **Methods:** `GET`, `POST`, `DELETE`
- **Authentication:** Send your API key in the `x-api-key` header

### Rate limits

API-key requests are rate limited in a fixed 60-second window, before the key is validated. Buckets are kept per client IP and per API-key prefix (the first 7 characters of the key).

| Variable                     | Default | Applies to                                              |
| ---------------------------- | ------- | ------------------------------------------------------- |
| `API_KEY_RATE_LIMIT_PER_IP`  | `120`   | Requests per minute per client IP (REST and `/api/mcp`) |
| `API_KEY_RATE_LIMIT_PER_KEY` | `60`    | Requests per minute per API key on REST routes          |
| `MCP_RATE_LIMIT`             | `100`   | Requests per minute per API key on `/api/mcp`           |

When a limit is exceeded the response is `429` with a `Retry-After: 60` header:

- REST routes: `{ "error": "Too many requests" }`
- `/api/mcp`: `{ "jsonrpc": "2.0", "error": { "code": -32029, "message": "Too many requests" } }`

Setting `SKIP_RATE_LIMIT=true` disables these limits (tests and e2e only). The client IP is taken from `x-forwarded-for`, so deploy behind a proxy that overwrites that header.

---

## Troubleshooting

### "Invalid or missing MCP credentials"

- Ensure your API key is valid
- Check that the API key has at least `SYNC` permission
- Verify the `x-api-key` header is set correctly in your config

### MCP Server not responding

- Check that your DueNoted instance is running
- Verify the URL in your config matches your instance URL
- Check network/firewall settings

### `405 Method Not Allowed` on an SSE probe

Some streamable HTTP clients probe the endpoint with `GET` and `Accept: text/event-stream`. DueNoted does not support standalone SSE on `/api/mcp`, so this request intentionally returns `405 Method Not Allowed` with `Allow: POST, DELETE`. Continue using POST JSON-RPC requests.

### Tools not appearing in Claude

- Restart Claude Desktop after updating the config
- Check the Claude Desktop logs for connection errors
- Verify your API key is valid

---

## Security

- **API Keys**: Never share your API key. It provides access to your personal data.
- **HTTPS**: Always use HTTPS in production environments.
- **Permissions**: Use the minimum required permission level (`SYNC` for read-only, `FULL_ACCESS` for read/write).

---

## Development

For local development, you can test the MCP server using curl:

```bash
# Get server info
curl -H "x-api-key: sk_your_key" http://localhost:3100/api/mcp

# Initialize connection
curl -X POST http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {}
    },
    "id": 1
  }'

# Send initialized notification (returns HTTP 202 with an empty body)
curl -i -X POST http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "notifications/initialized"
  }'

# List available tools
curl -X POST http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/list",
    "id": 2
  }'

# SSE probe example (returns HTTP 405 and Allow: POST, DELETE)
curl -i http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Accept: text/event-stream"
```

---

## Support

For issues or questions:

- GitHub: https://github.com/biggora/DueNoted
- MCP Specification: https://spec.modelcontextprotocol.io/
