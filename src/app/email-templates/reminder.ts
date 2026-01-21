import { APP_NAME } from '@/lib/constants';

export function getReminderEmailTemplate(data: {
  userName: string;
  itemName: string;
  itemType: 'subscription' | 'document';
  daysUntil: number;
  targetDate: string;
}): { subject: string; html: string; text: string } {
  const { userName, itemName, itemType, daysUntil, targetDate } = data;

  const typeLabel = itemType === 'subscription' ? 'Подписка' : 'Документ';
  const actionLabel = itemType === 'subscription' ? 'следующий платёж' : 'истекает срок действия';

  const urgencyClass = daysUntil <= 7 ? '#ef4444' : daysUntil <= 30 ? '#f59e0b' : '#22c55e';

  const subject = `[${APP_NAME}] Напоминание: ${itemName} — ${daysUntil} дн.`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1f2937; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { text-align: center; padding: 20px 0; border-bottom: 1px solid #e5e7eb; }
    .content { padding: 30px 0; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-weight: 600; color: white; background-color: ${urgencyClass}; }
    .details { background: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px 0; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0; color: #111827;">${APP_NAME}</h1>
    </div>
    <div class="content">
      <p>Здравствуйте, ${userName}!</p>
      <p>Напоминаем вам о предстоящем событии:</p>
      <div class="details">
        <p><strong>${typeLabel}:</strong> ${itemName}</p>
        <p><strong>Событие:</strong> ${actionLabel}</p>
        <p><strong>Дата:</strong> ${targetDate}</p>
        <p><strong>Осталось:</strong> <span class="badge">${daysUntil} дн.</span></p>
      </div>
      <p>Войдите в <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}">${APP_NAME}</a> для получения подробной информации.</p>
    </div>
    <div class="footer">
      <p>Это автоматическое уведомление от ${APP_NAME}.<br>Вы получаете это письмо, потому что настроили напоминания.</p>
    </div>
  </div>
</body>
</html>`;

  const text = `
Здравствуйте, ${userName}!

Напоминаем вам о предстоящем событии:

${typeLabel}: ${itemName}
Событие: ${actionLabel}
Дата: ${targetDate}
Осталось: ${daysUntil} дн.

Войдите в ${APP_NAME} для получения подробной информации:
${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}

---
Это автоматическое уведомление от ${APP_NAME}.
Вы получаете это письмо, потому что настроили напоминания.
`;

  return { subject, html, text };
}
