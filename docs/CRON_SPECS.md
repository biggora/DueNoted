# DueNoted Cron Workflow Specification

This document describes the notification and cron job architecture for DueNoted.

## Core Principle: Entity Independence

**Documents, Subscriptions, and Reminders are completely independent entities.** Each has its own notification configuration and is processed separately by the cron system.

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    DOCUMENT     │     │  SUBSCRIPTION   │     │    REMINDER     │
│                 │     │                 │     │    (Manual)     │
│ Own Config:     │     │ Own Config:     │     │ Own Config:     │
│ - leadTime      │     │ - leadTime      │     │ - leadTime      │
│ - repeat        │     │ - repeat        │     │ - repeat        │
│ - lastSentAt    │     │ - lastSentAt    │     │ - lastSentAt    │
└────────┬────────┘     └────────┬────────┘     └────────┬────────┘
         │                       │                       │
         └───────────────────────┴───────────────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │   CRON JOB PROCESSOR    │
                    │  POST /api/cron/check-  │
                    │       reminders         │
                    └────────────┬────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                  │
              ▼                  ▼                  ▼
     processDocuments()  processSubscriptions()  processReminders()
              │                  │                  │
              └──────────────────┴──────────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │     NOTIFICATIONS       │
                    │  In-App, Email, Webhook │
                    └─────────────────────────┘
```

### Key Rules

| Rule                       | Description                                                           |
| -------------------------- | --------------------------------------------------------------------- |
| **No Auto-Creation**       | Creating a Document or Subscription does NOT create a Reminder entity |
| **Independent Processing** | Each entity type has its own cron handler                             |
| **Self-Contained Config**  | Each entity stores its own notification settings                      |
| **Direct Notifications**   | Cron handlers create Notification records directly                    |

---

## Cron Endpoint

```
POST /api/cron/check-reminders
Header: x-cron-secret: <CRON_SECRET>
```

All three processors run in parallel:

```typescript
const [subscriptionStats, documentStats, reminderStats] = await Promise.all([
  processSubscriptions(em),
  processDocuments(em),
  processReminders(em),
]);
```

### Response

```typescript
interface CronResult {
  subscriptions: CronStreamStats;
  documents: CronStreamStats;
  reminders: CronStreamStats;
}

interface CronStreamStats {
  checked: number; // Total entities processed
  sent: number; // Notifications sent
  errors: number; // Processing errors
  details?: string[]; // Error messages
}
```

---

## Entity Notification Fields

### Document

| Field                | Type                                 | Description                       |
| -------------------- | ------------------------------------ | --------------------------------- |
| `expiryDate`         | Date                                 | Target date for expiry monitoring |
| `reminderLeadTime`   | `1w`\|`2w`\|`3w`\|`1m`..`6m`         | When to start notifications       |
| `reminderRepeat`     | `none`\|`daily`\|`weekly`\|`monthly` | Notification frequency            |
| `lastReminderSentAt` | Date                                 | Idempotency tracking              |

**Lead Time Mapping:**

- `1w` = 7 days, `2w` = 14 days, `3w` = 21 days
- `1m` = 30 days, `2m` = 60 days, ... `6m` = 180 days

### Subscription

| Field                | Type                                | Description                   |
| -------------------- | ----------------------------------- | ----------------------------- |
| `nextBillingDate`    | Date                                | Next billing cycle date       |
| `reminderLeadTime`   | Number (1-10)                       | Days before billing to notify |
| `reminderRepeat`     | `none`\|`once_daily`\|`twice_daily` | Notification frequency        |
| `lastReminderSentAt` | Date                                | Idempotency tracking          |

### Reminder (Manual)

| Field                | Type                                                              | Description                                |
| -------------------- | ----------------------------------------------------------------- | ------------------------------------------ |
| `dueDate`            | Date                                                              | Target reminder date                       |
| `reminderLeadTime`   | Number                                                            | Days before to start notifications         |
| `reminderRepeat`     | `none`\|`once_daily`\|`twice_daily`\|`daily`\|`weekly`\|`monthly` | Frequency                                  |
| `lastReminderSentAt` | Date                                                              | Idempotency tracking                       |
| `notifyVia`          | `app`\|`email`\|`webhook`                                         | Delivery channel                           |
| `webhookUrl`         | String                                                            | Optional custom webhook                    |
| `entityType`         | `manual`                                                          | Always "manual" for user-created reminders |

---

## Cron Processors

### 1. Document Processor

**File:** `src/lib/cron/documents.ts`

```
For each active document with expiryDate:
  1. Calculate dangerZoneStart = expiryDate - leadTimeDays
  2. Skip if now is before dangerZoneStart
  3. Resolve repeat = document.reminderRepeat ?? user.defaultDocumentReminder.repeat ?? 'none'
  4. Normalize repeat to document values: 'none', 'daily', 'weekly', 'monthly'
  5. Use repeat-aware eligibility with lastReminderSentAt
  6. If eligible → create notifications for all configured channels and update lastReminderSentAt
```

**Notification Priority:**

| Days Until Expiry | Priority |
| ----------------- | -------- |
| ≤3 days           | DANGER   |
| ≤14 days          | WARNING  |
| >14 days          | INFO     |

### 2. Subscription Processor

**File:** `src/lib/cron/subscriptions.ts`

```
For each active, non-archived subscription:
  1. Calculate dangerZoneStart = nextBillingDate - leadTimeDays
  2. Skip if now is before dangerZoneStart
  3. Resolve repeat = subscription.reminderRepeat ?? user.defaultSubscriptionReminder.repeat ?? 'none'
  4. Normalize repeat to subscription values: 'none', 'once_daily', 'twice_daily'
  5. Use repeat-aware eligibility with lastReminderSentAt
  6. If eligible → create notifications for all configured channels and update lastReminderSentAt
```

**Notification Priority:**

| Days Until Billing | Priority |
| ------------------ | -------- |
| ≤1 day             | DANGER   |
| ≤3 days            | WARNING  |
| >3 days            | INFO     |

### 3. Reminder Processor

**File:** `src/lib/cron/reminders.ts`

```
For each active, non-completed manual reminder:
  1. Calculate daysUntilDue
  2. Apply shouldSendReminder() logic based on repeat pattern
  3. If should send → create notification
  4. Update lastReminderSentAt
```

**Repeat Logic:**

Document and subscription cron processors share the same repeat eligibility gate. This gate controls all delivery channels produced by those processors: in-app, email, webhook, and Apprise.

| Pattern                | Condition                                          |
| ---------------------- | -------------------------------------------------- |
| `none`                 | Send once per lead-time window                     |
| `daily` / `once_daily` | Send if different calendar day since last sent     |
| `twice_daily`          | Send if different day OR now is PM and last was AM |
| `weekly`               | Send if different ISO week (Monday start)          |
| `monthly`              | Send if different calendar month                   |

Document repeat accepts only `none`, `daily`, `weekly`, and `monthly`. Subscription repeat accepts only `none`, `once_daily`, and `twice_daily`. Unknown values and values from the wrong domain are treated as `none`.

The target calendar date is still inside the notification window. After the target calendar date, cron sends one catch-up notification only when nothing was sent during the current window. Once any notification has been sent in that window, overdue document/subscription notifications do not keep repeating for the same cycle.

---

## Notification Delivery Channels

### Channel Matrix

| Channel | Documents     | Subscriptions | Reminders          |
| ------- | ------------- | ------------- | ------------------ |
| In-App  | Always        | Always        | Always             |
| Email   | If configured | If configured | If notifyVia=EMAIL |
| Webhook | If configured | If configured | If webhookUrl set  |
| Apprise | If configured | If configured | If configured      |

### In-App Notifications

Created directly in the database:

```typescript
em.create(NotificationEntity, {
  user: entity.user,
  title: 'Document Expiring Soon',
  message: `${document.name} expires in ${daysUntil} days`,
  type: NotificationType.WARNING,
  isRead: false,
});
```

### Email Notifications

Sent via Nodemailer if SMTP is configured in admin settings.

**Configuration:** Admin Panel → Settings → Email Configuration

### Webhook Notifications

HTTP POST with optional HMAC-SHA256 signing.

**Payload structure:**

```json
{
  "event": "document.expiring",
  "timestamp": "2025-01-31T10:00:00Z",
  "data": {
    "id": "doc-123",
    "name": "Passport",
    "expiryDate": "2025-02-15",
    "daysUntil": 15
  }
}
```

### Apprise Notifications

Multi-service delivery (Discord, Slack, Telegram, etc.) via Apprise API.

**Configuration:** Admin Panel → Settings → Apprise Configuration

---

## Idempotency Mechanism

### Problem

Cron jobs run frequently. Without idempotency, users receive duplicate notifications.

### Solution: `lastReminderSentAt` Field

Each entity tracks when its last notification was sent:

```typescript
// After sending notification
entity.lastReminderSentAt = new Date();
await em.flush();
```

### Repeat-Aware Eligibility

```typescript
function shouldSendRepeatNotification({ now, targetDate, windowStart, lastSent, repeat }) {
  if (now < windowStart) return false;

  const sentInCurrentWindow = lastSent && lastSent >= windowStart;
  const afterTargetCalendarDate = now > targetDate && !isSameDay(now, targetDate);

  if (afterTargetCalendarDate) {
    return !sentInCurrentWindow;
  }

  if (!sentInCurrentWindow) return true;

  switch (repeat) {
    case 'none':
      return false;
    case 'daily':
    case 'once_daily':
      return !isSameDay(now, lastSent);
    case 'twice_daily':
      return !isSameDay(now, lastSent) || (isPM(now) && isAM(lastSent));
    case 'weekly':
      return !isSameISOWeek(now, lastSent);
    case 'monthly':
      return !isSameMonth(now, lastSent);
  }
}
```

---

## API Behavior

### Document Creation

```
POST /api/documents
```

- Creates Document entity with notification configuration
- Does NOT create any Reminder entity
- Document will be processed by `processDocuments()` cron handler

### Subscription Creation

```
POST /api/subscriptions
```

- Creates Subscription entity with notification configuration
- Does NOT create any Reminder entity
- Subscription will be processed by `processSubscriptions()` cron handler

### Reminder Creation

```
POST /api/reminders
```

- Creates Reminder entity with `entityType: 'manual'`
- Reminder will be processed by `processReminders()` cron handler
- This is the ONLY way to create reminders

---

## Monitoring

### Status Endpoint

```
GET /api/cron/status
```

**Response:**

```json
{
  "success": true,
  "data": {
    "lastRun": "2025-01-31T10:00:00Z"
  }
}
```

### System Setting

The `system_cron_last_run` setting is updated after each cron execution.

---

## Configuration

### Environment Variables

| Variable      | Description                                      |
| ------------- | ------------------------------------------------ |
| `CRON_SECRET` | Required header for cron endpoint authentication |

### User Defaults

Users can set default notification preferences:

```typescript
defaultSubscriptionReminder?: {
  leadTime: number;     // Days (1-10)
  repeat: string;       // 'none' | 'once_daily' | 'twice_daily'
};
defaultDocumentReminder?: {
  leadTime: string;     // 1w | 2w | ... | 6m
  repeat: string;       // 'none' | 'daily' | 'weekly' | 'monthly'
};
```

---

## File Reference

| Component           | File Path                                   |
| ------------------- | ------------------------------------------- |
| Cron Types          | `src/lib/cron/types.ts`                     |
| Document Cron       | `src/lib/cron/documents.ts`                 |
| Subscription Cron   | `src/lib/cron/subscriptions.ts`             |
| Reminder Cron       | `src/lib/cron/reminders.ts`                 |
| Cron API            | `src/app/api/cron/check-reminders/route.ts` |
| Status API          | `src/app/api/cron/status/route.ts`          |
| Document API        | `src/app/api/documents/route.ts`            |
| Subscription API    | `src/app/api/subscriptions/route.ts`        |
| Reminder API        | `src/app/api/reminders/route.ts`            |
| Email Service       | `src/lib/email.ts`                          |
| Webhook Service     | `src/lib/webhook.ts`                        |
| Apprise Service     | `src/lib/apprise.ts`                        |
| Notification Entity | `src/entities/Notification.entity.ts`       |
| Config              | `src/config/reminder.ts`                    |

---

## Scheduling Recommendations

### External Scheduler (Recommended)

Use an external scheduler (cron, systemd timer, cloud scheduler) to call the endpoint:

```bash
# Every 5 minutes
*/5 * * * * curl -X POST https://your-app.com/api/cron/check-reminders \
  -H "x-cron-secret: YOUR_SECRET"
```

### Docker Setup

See `docs/DOCKER.md` for Docker-based cron configuration.
