'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Download, Loader2 } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import { toast } from 'sonner';
import { useSettings } from '@/hooks/use-settings';

export function ImportDataForm() {
  const { t } = useLocale();
  const { importData } = useSettings();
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
      const result = await importData(formData);

      if (result.success) {
        toast.success(t('settings.toasts.dataImported', 'Data imported successfully'));
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } else {
        toast.error(result.message || t('settings.toasts.dataImportFailed', 'Import failed'));
      }
    } catch {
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
            <Download className="mr-2 h-4 w-4" />
            {t('actions.import', 'Import')}
          </>
        )}
      </Button>
    </div>
  );
}
