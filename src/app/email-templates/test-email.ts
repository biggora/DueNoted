export function getTestEmailTemplate(date: Date): {
  subject: string;
  html: string;
  text: string;
} {
  const dateString = date.toLocaleString();
  const subject = '[NoteMe] Test Email';
  const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #111827;">NoteMe - Test Email</h1>
        <p>This is a test email from your NoteMe installation.</p>
        <p>If you received this email, your SMTP configuration is working correctly.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
        <p style="color: #6b7280; font-size: 14px;">Sent from NoteMe at ${dateString}</p>
      </div>
    `;

  const text = `NoteMe - Test Email\n\nThis is a test email from your NoteMe installation.\n\nIf you received this email, your SMTP configuration is working correctly.\n\nSent from NoteMe at ${dateString}`;

  return { subject, html, text };
}
