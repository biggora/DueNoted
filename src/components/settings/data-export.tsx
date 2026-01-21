'use client';

import { Button } from '@/components/ui/button';
import { Download, DollarSign } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';

interface ExportAction {
  title: string;
  description: string;
  url: string;
  label: string;
  icon: 'download' | 'dollar';
}

const exportActions: ExportAction[] = [
  {
    title: 'settings.exportAll',
    description: 'settings.exportAllDesc',
    url: '/api/export/json',
    label: 'settings.exportJson',
    icon: 'download',
  },
  {
    title: 'settings.exportSubs',
    description: 'settings.exportSubsDesc',
    url: '/api/export/csv?type=subscriptions',
    label: 'settings.exportCsv',
    icon: 'dollar',
  },
  {
    title: 'settings.exportDocs',
    description: 'settings.exportDocsDesc',
    url: '/api/export/csv?type=documents',
    label: 'settings.exportCsv',
    icon: 'download',
  },
];

export function DataExport() {
  const { t } = useLocale();

  return (
    <>
      {exportActions.map((action) => (
        <div key={action.url} className="space-y-4">
          <div>
            <h3 className="font-medium text-foreground">{t(action.title)}</h3>
            <p className="text-sm text-muted-foreground mt-1">{t(action.description)}</p>
          </div>
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={() => (window.location.href = action.url)}
          >
            {action.icon === 'download' ? (
              <Download className="h-4 w-4 mr-2" />
            ) : (
              <DollarSign className="h-4 w-4 mr-2" />
            )}
            {t(action.label)}
          </Button>
        </div>
      ))}
    </>
  );
}
