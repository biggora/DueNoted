'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

import { CheckCircle2, XCircle, Mail, Send, Download, Loader2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface SmtpStatus {
  configured: boolean;
  host?: string;
  port?: number;
  user?: string;
}

import { useLocale } from '@/providers/locale-provider';

export default function AdminSettingsPage() {
  const { t } = useLocale();
  const [smtpStatus, setSmtpStatus] = useState<SmtpStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [testEmail, setTestEmail] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchSmtpStatus();
  }, []);

  async function fetchSmtpStatus() {
    try {
      const res = await fetch('/api/admin/smtp/status');
      const data = await res.json();
      setSmtpStatus(data.data);
    } catch (error) {
      console.error('Failed to fetch SMTP status:', error);
    } finally {
      setLoading(false);
    }
  }

  async function sendTestEmail() {
    if (!testEmail) {
      toast.error(t('settings.toasts.emailRequired', 'Please enter an email address'));
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/admin/smtp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || t('settings.toasts.failedSendEmail', 'Failed to send test email')
        );
      }

      toast.success(t('settings.toasts.emailSent', 'Test email sent successfully'));
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(t('settings.toasts.failedSendEmail', 'Failed to send test email'));
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('admin.systemSettings', 'System Settings')}</h1>
        <p className="text-muted-foreground">
          {t('admin.manageSettings', 'Manage system configuration')}
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                {t('admin.smtpTitle', 'Email Configuration (SMTP)')}
              </CardTitle>
              <CardDescription>
                {t('admin.smtpDesc', 'SMTP settings for sending email notifications')}
              </CardDescription>
            </div>
            {!loading && (
              <Badge variant={smtpStatus?.configured ? 'default' : 'secondary'}>
                {smtpStatus?.configured ? (
                  <>
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    {t('admin.configured', 'Configured')}
                  </>
                ) : (
                  <>
                    <XCircle className="mr-1 h-3 w-3" />
                    {t('admin.notConfigured', 'Not Configured')}
                  </>
                )}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="text-muted-foreground">{t('common.loading', 'Loading...')}</div>
          ) : smtpStatus?.configured ? (
            <>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">{t('admin.host', 'Host')}:</span>{' '}
                  <span className="font-medium">{smtpStatus.host}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('admin.port', 'Port')}:</span>{' '}
                  <span className="font-medium">{smtpStatus.port}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('admin.user', 'User')}:</span>{' '}
                  <span className="font-medium">{smtpStatus.user}</span>
                </div>
              </div>

              <div className="border-t pt-4 mt-4">
                <Label htmlFor="testEmail">{t('admin.sendTest', 'Send Test Email')}</Label>
                <div className="flex gap-2 mt-2">
                  <Input
                    id="testEmail"
                    type="email"
                    placeholder="test@example.com"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                  />
                  <Button onClick={sendTestEmail} disabled={sending}>
                    <Send className="mr-2 h-4 w-4" />
                    {sending ? t('actions.sending', 'Sending...') : t('actions.send', 'Send')}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground space-y-2">
              <p>
                {t(
                  'admin.smtpNotConfiguredDesc',
                  'SMTP is not configured. To enable email notifications, set the following environment variables:'
                )}
              </p>
              <ul className="list-disc list-inside space-y-1 font-mono text-xs bg-muted p-3 rounded">
                <li>SMTP_HOST - SMTP server hostname</li>
                <li>SMTP_PORT - SMTP server port (default: 587)</li>
                <li>SMTP_USER - SMTP username/email</li>
                <li>SMTP_PASS - SMTP password</li>
                <li>SMTP_FROM - From email address (optional)</li>
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 transform rotate-180" />
            {t('admin.importData', 'Import Data')}
          </CardTitle>
          <CardDescription>
            {t(
              'admin.importDataDesc',
              'Import data from JSON or CSV files. Supported CSV formats: Subscriptions, Documents.'
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ImportDataForm />
        </CardContent>
      </Card>
    </div>
  );
}

function ImportDataForm() {
  const { t } = useLocale();
  const [file, setFile] = useState<File | null>(null);
  const [importType, setImportType] = useState('json');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = async () => {
    if (!file) {
      toast.error(t('settings.toasts.selectFile', 'Please select a file'));
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', importType);

    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        toast.success(t('settings.toasts.dataImported', 'Data imported successfully'));
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } else {
        toast.error(data.message || t('settings.toasts.dataImportFailed', 'Import failed'));
      }
    } catch (error) {
      console.error('Import error:', error);
      toast.error(t('settings.toasts.dataImportFailed', 'Failed to import data'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid w-full max-w-sm items-center gap-1.5">
        <Label htmlFor="import-type">{t('admin.importType', 'Import Type')}</Label>
        <Select value={importType} onValueChange={setImportType}>
          <SelectTrigger id="import-type">
            <SelectValue placeholder={t('actions.selectType', 'Select type')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="json">{t('admin.importBackup', 'Full Backup (JSON)')}</SelectItem>
            <SelectItem value="csv-subscriptions">
              {t('admin.importSubs', 'Subscriptions (CSV)')}
            </SelectItem>
            <SelectItem value="csv-documents">
              {t('admin.importDocs', 'Documents (CSV)')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid w-full max-w-sm items-center gap-1.5">
        <Label htmlFor="file">{t('admin.file', 'File')}</Label>
        <Input
          ref={fileInputRef}
          id="file"
          type="file"
          accept={importType === 'json' ? '.json' : '.csv'}
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
      </div>

      <Button onClick={handleImport} disabled={loading || !file}>
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {t('actions.importing', 'Importing...')}
          </>
        ) : (
          <>
            <Download className="mr-2 h-4 w-4 transform rotate-180" />
            {t('actions.import', 'Import')}
          </>
        )}
      </Button>
    </div>
  );
}
