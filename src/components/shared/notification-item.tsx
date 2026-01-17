'use client';

import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';

interface NotificationItemProps {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'danger';
  isRead: boolean;
  createdAt: Date | string;
  onMarkAsRead?: (id: string) => void;
}

const getNotificationColor = (
  type: string
): 'default' | 'destructive' | 'outline' | 'secondary' => {
  switch (type) {
    case 'danger':
      return 'destructive';
    case 'warning':
      return 'outline'; // Use outline for warning
    case 'info':
    default:
      return 'default';
  }
};

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'danger':
      return '🔴';
    case 'warning':
      return '🟡';
    case 'info':
    default:
      return '🔵';
  }
};

export function NotificationItem({
  id,
  title,
  message,
  type,
  isRead,
  createdAt,
  onMarkAsRead,
}: NotificationItemProps) {
  return (
    <Card className={!isRead ? 'border-l-4 border-l-primary' : ''}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <span className="text-2xl flex-shrink-0">{getNotificationIcon(type)}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <h4 className="font-semibold text-sm">{title}</h4>
                <p className="text-sm text-muted-foreground mt-1">{message}</p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant={getNotificationColor(type)} className="text-xs">
                    {type === 'danger' ? 'Срочно' : type === 'warning' ? 'Внимание' : 'Информация'}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(createdAt), {
                      addSuffix: true,
                      locale: ru,
                    })}
                  </span>
                </div>
              </div>
              {!isRead && onMarkAsRead && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onMarkAsRead(id)}
                  className="flex-shrink-0"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  Прочитано
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
