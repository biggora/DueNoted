import { APP_NAME } from '@/lib/constants';

export function getPasswordResetEmailTemplate(data: { userName: string; resetUrl: string }): {
  subject: string;
  html: string;
  text: string;
} {
  const { userName, resetUrl } = data;

  const subject = `[${APP_NAME}] Сброс пароля`;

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
    .button { display: inline-block; padding: 12px 24px; background: #111827; color: white; text-decoration: none; border-radius: 6px; font-weight: 500; }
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
      <p>Вы запросили сброс пароля для вашей учетной записи ${APP_NAME}.</p>
      <p>Нажмите на кнопку ниже, чтобы установить новый пароль:</p>
      <p style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}" class="button">Сбросить пароль</a>
      </p>
      <p>Или скопируйте эту ссылку в браузер:</p>
      <p style="word-break: break-all; background: #f9fafb; padding: 10px; border-radius: 4px;">${resetUrl}</p>
      <p><strong>Ссылка действительна в течение 1 часа.</strong></p>
      <p>Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.</p>
    </div>
    <div class="footer">
      <p>Это автоматическое уведомление от ${APP_NAME}.</p>
    </div>
  </div>
</body>
</html>`;

  const text = `
Здравствуйте, ${userName}!

Вы запросили сброс пароля для вашей учетной записи ${APP_NAME}.

Для установки нового пароля перейдите по ссылке:
${resetUrl}

Ссылка действительна в течение 1 часа.

Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.

---
Это автоматическое уведомление от ${APP_NAME}.
`;

  return { subject, html, text };
}
