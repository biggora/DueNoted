'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, DollarSign, FileText } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/providers/locale-provider';

export function QuickAddWidget() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { t } = useLocale();

  const handleAddSubscription = () => {
    setOpen(false);
    router.push('/subscriptions?new=true');
  };

  const handleAddDocument = () => {
    setOpen(false);
    router.push('/documents?new=true');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            {t('dashboard.quickAdd', 'Quick Add')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DialogTrigger asChild>
            <Button className="w-full h-32 flex flex-col items-center justify-center gap-2 text-lg">
              <Plus className="h-8 w-8" />
              <span>{t('dashboard.addNewItem', 'Add New Item')}</span>
            </Button>
          </DialogTrigger>
        </CardContent>
      </Card>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('dashboard.quickAdd', 'Quick Add')}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          <Button
            variant="outline"
            className="h-32 flex flex-col items-center justify-center gap-3 hover:bg-muted"
            onClick={handleAddSubscription}
          >
            <DollarSign className="h-10 w-10" />
            <div className="text-center">
              <div className="font-semibold">{t('common.subscriptions', 'Subscription')}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {t('dashboard.trackRecurring', 'Track recurring payments')}
              </div>
            </div>
          </Button>

          <Button
            variant="outline"
            className="h-32 flex flex-col items-center justify-center gap-3 hover:bg-muted"
            onClick={handleAddDocument}
          >
            <FileText className="h-10 w-10" />
            <div className="text-center">
              <div className="font-semibold">{t('common.documents', 'Document')}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {t('dashboard.trackExpiry', 'Track expiry dates')}
              </div>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
