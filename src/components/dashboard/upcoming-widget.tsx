'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, DollarSign, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { useLocale } from '@/providers/locale-provider';

interface UpcomingEvent {
  id: string;
  type: 'subscription' | 'document';
  name: string;
  targetDate: string;
  daysUntil: number;
  urgency: 'danger' | 'warning' | 'success';
  amount?: number;
  currency?: string;
  category?: {
    id: string;
    name: string;
    color: string;
  };
}

interface ApiResponse {
  success: boolean;
  data: UpcomingEvent[];
}

export function UpcomingWidget() {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { t } = useLocale();

  useEffect(() => {
    fetch('/api/stats/upcoming')
      .then((res) => res.json())
      .then((data: ApiResponse) => {
        if (data.success) {
          setEvents(data.data);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'danger':
        return 'bg-destructive text-destructive-foreground';
      case 'warning':
        return 'bg-yellow-500 text-white';
      case 'success':
        return 'bg-emerald-500 text-white';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getUrgencyLabel = (daysUntil: number) => {
    if (daysUntil < 0) return `${Math.abs(daysUntil)}${t('dashboard.overdue', ' overdue')}`;
    if (daysUntil === 0) return t('dashboard.dueToday', 'Due today');
    // Using string concatenation for simplicity, but interpolation is better
    return `${daysUntil}d ${t('dashboard.left', 'left')}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          {t('dashboard.upcoming', 'Upcoming Events')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-muted-foreground">
            {t('dashboard.loading', 'Loading...')}
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
            <Clock className="h-12 w-12 mb-2 opacity-50" />
            <p>{t('dashboard.noUpcomingEvents', 'No upcoming events')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {event.type === 'subscription' ? (
                    <DollarSign className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  ) : (
                    <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{event.name}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      {event.category && (
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: event.category.color }}
                        />
                      )}
                      <span className="truncate">
                        {format(new Date(event.targetDate), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0 ml-2">
                  <Badge className={getUrgencyColor(event.urgency)}>
                    {getUrgencyLabel(event.daysUntil)}
                  </Badge>
                  {event.amount !== undefined && (
                    <span className="text-sm font-medium">
                      {event.currency || '$'}
                      {event.amount.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
