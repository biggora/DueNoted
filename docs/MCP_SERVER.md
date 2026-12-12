# DueNoted MCP Server Documentation

The DueNoted MCP server lets MCP clients manage your reminders, subscriptions, documents, categories and notifications through the [Model Context Protocol (MCP)](https://modelcontextprotocol.io/). It exposes 28 tools at `/api/mcp`.

## Quick Start

### 1. Generate an API Key

1. Log in to your DueNoted account.
2. Go to **Settings** → **API Keys**.
3. Create a key. The permission decides which tools work (see [Permissions](#permissions)): `READ_ONLY`, `SYNC` or `FULL_ACCESS`.
4. Copy the key. It starts with `sk_`.

### 2. Configure your MCP client

For MCP clients that support Streamable HTTP with custom headers, point the client at `/api/mcp` and send the key in a header. The exact config file and format depend on the client:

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

For local development (`pnpm dev` / `npm run dev` listens on port 3100):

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

You can also send the key as `Authorization: Bearer sk_your_key`.

### 3. Reload the client

Restart or reload the client so it picks up the new server.

---

## Available Tools

There are 28 tools. Each tool checks one scope (`<resource>:<action>`) before it runs. A key whose permission lacks the scope gets an error result (see [Permissions](#permissions)).

### Reminders

| Tool                | Description                          | Scope              |
| ------------------- | ------------------------------------ | ------------------ |
| `list_reminders`    | List reminders with optional filters | `reminders:read`   |
| `get_reminder`      | Get a reminder by ID                 | `reminders:read`   |
| `create_reminder`   | Create a reminder                    | `reminders:create` |
| `update_reminder`   | Update a reminder                    | `reminders:update` |
| `complete_reminder` | Mark a reminder as completed         | `reminders:update` |
| `delete_reminder`   | Delete a reminder permanently        | `reminders:delete` |

### Subscriptions

| Tool                            | Description                                                                   | Scope                                           |
| ------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------- |
| `list_subscriptions`            | List subscriptions with optional filters                                      | `subscriptions:read`                            |
| `get_subscription`              | Get a subscription by ID                                                      | `subscriptions:read`                            |
| `create_subscription`           | Create a subscription                                                         | `subscriptions:create`                          |
| `update_subscription`           | Update a subscription                                                         | `subscriptions:update`                          |
| `archive_subscription`          | Archive a subscription without deleting it                                    | `subscriptions:update`                          |
| `delete_subscription`           | Delete a subscription permanently                                             | `subscriptions:delete`                          |
| `mark_subscription_paid`        | Advance a subscription to its next billing cycle and reset its reminder state | `subscriptions:update`                          |
| `create_or_update_subscription` | Update by ID, or create or update by exact case-insensitive name              | `subscriptions:create` + `subscriptions:update` |
| `validate_subscription_payload` | Validate a payload against the create or update schema without writing data   | `subscriptions:read`                            |

### Documents

| Tool                  | Description                                           | Scope                 |
| --------------------- | ----------------------------------------------------- | --------------------- |
| `list_document_types` | List system document types plus your own custom types | `document-types:read` |
| `list_documents`      | List documents with optional filters                  | `documents:read`      |
| `get_document`        | Get a document by ID                                  | `documents:read`      |
| `create_document`     | Create a document with expiry tracking                | `documents:create`    |
| `update_document`     | Update a document                                     | `documents:update`    |
| `delete_document`     | Delete a document permanently                         | `documents:delete`    |

### Notifications

| Tool                     | Description                                                                | Scope                  |
| ------------------------ | -------------------------------------------------------------------------- | ---------------------- |
| `list_notifications`     | List in-app notifications, newest first, with paging and an unread filter  | `notifications:read`   |
| `mark_notification_read` | Mark one notification (`id`) or all unread notifications (`all=true`) read | `notifications:update` |

### Utility

| Tool              | Description                                                                | Scope                                                      |
| ----------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `get_summary`     | Summary of upcoming reminders, active subscriptions and expiring documents | `stats:read`                                               |
| `get_upcoming`    | Next subscription billings and document expiries, closest first            | `stats:read`                                               |
| `list_categories` | List user and system categories (source of valid `categoryId` values)      | `categories:read`                                          |
| `create_category` | Create a user-owned category                                               | `categories:create`                                        |
| `search`          | Search reminders, subscriptions and documents                              | `subscriptions:read` + `documents:read` + `reminders:read` |

For tools that need a `categoryId`, call `list_categories` first. Do not invent IDs.

#### Example Usage

```
You: Create a reminder for my dentist appointment on March 15th at 2 PM
Assistant: [calls create_reminder]

You: Which documents expire in the next 30 days?
Assistant: [calls list_documents with an expiry filter]
```

---

## Permissions

A key's permission maps to scopes. The same matrix applies to MCP tools and to the REST API.

| Permission    | Granted actions              | `import:*` |
| ------------- | ---------------------------- | ---------- |
| `READ_ONLY`   | read                         | No         |
| `SYNC`        | read, create                 | No         |
| `FULL_ACCESS` | read, create, update, delete | Yes        |

Resources: `subscriptions`, `documents`, `reminders`, `categories`, `document-types`, `notifications`, `stats`, `export`, `import`. Scopes have the form `<resource>:<action>`, for example `reminders:update`.

When a key lacks the scope a tool needs, the call returns a normal JSON-RPC result with `isError: true` and the text `missing scope: <resource>:<action>`. It is not an HTTP error. A tool that needs two scopes (`create_or_update_subscription`, `search`) reports the first one that is missing.

Examples: a `READ_ONLY` key can call `list_reminders` but not `create_reminder`. A `SYNC` key can create but not update or delete, so `complete_reminder` and `delete_reminder` fail. Only `FULL_ACCESS` can call `create_or_update_subscription`.

---

## API Endpoint

- **URL:** `/api/mcp`
- **Transport:** the official SDK `WebStandardStreamableHTTPServerTransport`, stateless, JSON response mode. There are no sessions and no `Mcp-Session-Id` header.
- **Authentication:** `x-api-key: sk_...` or `Authorization: Bearer sk_...`. A missing or invalid key returns HTTP 401 with JSON-RPC error `-32001`.
- **Capabilities:** `tools` only. Resources and prompts methods return `-32601`. `ping` and JSON-RPC batching work.

| Method   | Behavior                                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`   | JSON-RPC requests. Requires `Content-Type: application/json` and `Accept: application/json, text/event-stream`. Returns 406 without the right `Accept` header. |
| `GET`    | Returns server info as JSON. With `Accept: text/event-stream` it returns 405 with `Allow: POST, DELETE`.                                                       |
| `DELETE` | Returns 200. There is no session to close.                                                                                                                     |

---

## Using the REST API with an API key

The same key works on the REST API. Send it in the `x-api-key` header (REST does not take the key in `Authorization: Bearer`; that header carries session JWTs).

```bash
curl -H "x-api-key: sk_your_key" http://localhost:3100/api/reminders
```

- Every user REST route applies the permission matrix above. A key without the needed scope gets HTTP 403 with `missing scope: <resource>:<action>`.
- Expired keys (`expiresAt` in the past) and keys with an invalid permission are rejected.
- Session-only areas reject API keys with HTTP 403: `/api/admin/**`, `/api/users/**` and `/api/settings/**`. This includes `/api/settings/api-keys`, so an API key cannot manage API keys.
- The OpenAPI JSON is at `GET /api/docs`. It declares `ApiKeyAuth` (header `x-api-key`) next to `BearerAuth`. The Swagger UI is at `/docs`.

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

### 401 "Invalid or missing MCP credentials"

- Check that the key is valid, not expired and not revoked.
- Check that the `x-api-key` header (or `Authorization: Bearer sk_...`) is set in your client config.

### 406 Not Acceptable on POST

The `Accept` header must list both `application/json` and `text/event-stream`. Add `Accept: application/json, text/event-stream`. Also send `Content-Type: application/json`.

### Tool result with `isError: true` and `missing scope: ...`

The key's permission does not grant that scope. Use a key with a higher permission (see [Permissions](#permissions)).

### 405 Method Not Allowed on an SSE probe

Some Streamable HTTP clients probe with `GET` and `Accept: text/event-stream`. `/api/mcp` has no standalone SSE stream, so it returns `405` with `Allow: POST, DELETE`. Clients continue with POST requests.

### `-32601` Method not found

Only the `tools` capability exists. `resources/*` and `prompts/*` are not supported.

### Server not responding

- Check that your DueNoted instance is running.
- Check that the URL in your config matches the instance URL and port.
- Check network and firewall settings.

### Tools not appearing in the client

- Reload the client after changing its config.
- Check the client's logs for connection errors.
- Run the `tools/list` curl below to confirm the server responds.

---

## Security

- **API keys:** Never share a key. It gives access to your personal data.
- **HTTPS:** Use HTTPS in production.
- **Least privilege:** Use `READ_ONLY` unless the client must write. Use `FULL_ACCESS` only when it must update or delete.
- **Expiry:** Set `expiresAt` on keys where possible. Expired keys are rejected.
- **Key management:** API keys cannot create, list or revoke API keys. Do that in the web UI.

---

## Development

Test the server with curl. Examples use the dev port 3100 (`scripts.dev` in `package.json`).

```bash
# Server info
curl -H "x-api-key: sk_your_key" http://localhost:3100/api/mcp

# Initialize
curl -X POST http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {},
      "clientInfo": { "name": "curl", "version": "1.0.0" }
    }
  }'

# Initialized notification (HTTP 202, empty body)
curl -i -X POST http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{ "jsonrpc": "2.0", "method": "notifications/initialized" }'

# Ping (returns "result": {})
curl -X POST http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{ "jsonrpc": "2.0", "id": 2, "method": "ping" }'

# List tools
curl -X POST http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{ "jsonrpc": "2.0", "id": 3, "method": "tools/list" }'

# Call a tool
curl -X POST http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 4,
    "method": "tools/call",
    "params": { "name": "list_reminders", "arguments": {} }
  }'

# SSE probe (HTTP 405, Allow: POST, DELETE)
curl -i http://localhost:3100/api/mcp \
  -H "x-api-key: sk_your_key" \
  -H "Accept: text/event-stream"
```

End-to-end tests are in `e2e/api/mcp.spec.ts`. Unit tests sit next to the code in `src/lib/mcp/`.

---

## Support

- GitHub: https://github.com/biggora/DueNoted
- MCP Specification: https://modelcontextprotocol.io/specification
