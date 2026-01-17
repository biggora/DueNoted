import nodemailer from 'nodemailer';

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

function getEmailConfig(): EmailConfig | null {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !user || !pass) {
    return null;
  }

  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    from: from || user,
  };
}

function createTransporter(config: EmailConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const config = getEmailConfig();

  if (!config) {
    console.warn('Email not configured. Skipping email send.');
    return false;
  }

  try {
    const transporter = createTransporter(config);

    await transporter.sendMail({
      from: config.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    return true;
  } catch (error) {
    console.error('Failed to send email:', error);
    return false;
  }
}

export function isEmailConfigured(): boolean {
  return getEmailConfig() !== null;
}

// Email templates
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

  const subject = `[NoteMe] Напоминание: ${itemName} — ${daysUntil} дн.`;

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
      <h1 style="margin: 0; color: #111827;">NoteMe</h1>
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
      <p>Войдите в <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}">NoteMe</a> для получения подробной информации.</p>
    </div>
    <div class="footer">
      <p>Это автоматическое уведомление от NoteMe.<br>Вы получаете это письмо, потому что настроили напоминания.</p>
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

Войдите в NoteMe для получения подробной информации:
${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}

---
Это автоматическое уведомление от NoteMe.
Вы получаете это письмо, потому что настроили напоминания.
`;

  return { subject, html, text };
}

export function getPasswordResetEmailTemplate(data: { userName: string; resetUrl: string }): {
  subject: string;
  html: string;
  text: string;
} {
  const { userName, resetUrl } = data;

  const subject = '[NoteMe] Сброс пароля';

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
      <h1 style="margin: 0; color: #111827;">NoteMe</h1>
    </div>
    <div class="content">
      <p>Здравствуйте, ${userName}!</p>
      <p>Вы запросили сброс пароля для вашей учетной записи NoteMe.</p>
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
      <p>Это автоматическое уведомление от NoteMe.</p>
    </div>
  </div>
</body>
</html>`;

  const text = `
Здравствуйте, ${userName}!

Вы запросили сброс пароля для вашей учетной записи NoteMe.

Для установки нового пароля перейдите по ссылке:
${resetUrl}

Ссылка действительна в течение 1 часа.

Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.

---
Это автоматическое уведомление от NoteMe.
`;

  return { subject, html, text };
}
