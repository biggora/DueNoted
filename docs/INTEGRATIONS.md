# Integrations Guide

NoteMe supports integrations with external services to keep you updated about your subscriptions and document expirations.

## Webhooks

Webhooks allow you to receive notifications in your favorite messaging apps or custom services. NoteMe supports sending JSON payloads to any HTTP endpoint.

### Discord Integration

1.  Open your Discord server settings.
2.  Go to **Integrations** -> **Webhooks**.
3.  Click **New Webhook**.
4.  Copy the **Webhook URL**.
5.  In NoteMe, when creating or editing a reminder:
    - Select **Notify Via**: `Webhook`.
    - Paste the Discord Webhook URL into the **Webhook URL** field.

### Slack Integration

1.  Create a new configured Incoming Webhook in your Slack App.
2.  Copy the **Webhook URL**.
3.  In NoteMe, when creating or editing a reminder:
    - Select **Notify Via**: `Webhook`.
    - Paste the Slack Webhook URL into the **Webhook URL** field.

### Telegram Integration

To send messages to Telegram, you can use the Telegram Bot API directly or a middleware service.
For direct API usage:
`https://api.telegram.org/bot<YOUR_BOT_TOKEN>/sendMessage?chat_id=<YOUR_CHAT_ID>&text=`

_Note: NoteMe sends a JSON POST body. If using direct Telegram API, you might need a wrapper or a service that accepts JSON POST and forwards to Telegram, as standard Telegram Webhooks work differently (receiving updates from Telegram, not sending to it)._

We recommend using a service like IFTTT or Zapier, or a custom script to bridge NoteMe webhooks to Telegram if direct JSON POST isn't supported by your bot setup.

### Payload Format

NoteMe sends the following JSON payload:

```json
{
  "content": "**Reminder Title**\nReminder Message\nDate: 01.01.2024",
  "text": "**Reminder Title**\nReminder Message\nDate: 01.01.2024",
  "title": "Reminder Title",
  "message": "Reminder Message",
  "targetDate": "2024-01-01T00:00:00.000Z",
  "daysUntil": 3,
  "entityType": "subscription",
  "entityName": "Netflix",
  "formattedDate": "01.01.2024"
}
```

- `content`: Formatted string for Discord.
- `text`: Formatted string for generic compatibility.
- `title`, `message`, `targetDate`, `daysUntil`, `entityType`, `entityName`: Raw data fields for custom processing.
