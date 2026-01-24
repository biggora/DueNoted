'use client';

import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { clientLogger } from '@/lib/client-logger';

export function CronStatus() {
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [status, setStatus] = useState<'active' | 'warning' | 'error'>('error');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/cron/status');
        const data = await res.json();
        const timestamp = data.data?.lastRun;

        setLastRun(timestamp);

        if (!timestamp) {
          setStatus('error');
        } else {
          const diff = Date.now() - new Date(timestamp).getTime();
          // 20 minutes
          if (diff < 20 * 60 * 1000) {
            setStatus('active');
          }
          // 1 hour
          else if (diff < 60 * 60 * 1000) {
            setStatus('warning');
          } else {
            setStatus('error');
          }
        }
      } catch (error) {
        clientLogger.error('Failed to check cron status', { context: 'CronStatus', error });
        setStatus('error');
      } finally {
        setLoading(false);
      }
    };

    checkStatus();
    // Check every minute
    const interval = setInterval(checkStatus, 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2 px-2 cursor-help">
            <div className="relative">
              <Activity
                className={cn(
                  'h-4 w-4',
                  status === 'active' && 'text-green-500',
                  status === 'warning' && 'text-yellow-500',
                  status === 'error' && 'text-red-500'
                )}
              />
              {status === 'active' && (
                <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
              )}
            </div>
            <span className="text-xs text-muted-foreground hidden sm:inline-block">Cron</span>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-semibold">System Cron Status</p>
          <p className="text-xs text-muted-foreground">
            {lastRun
              ? `Last run: ${formatDistanceToNow(new Date(lastRun), { addSuffix: true })}`
              : 'Never run detected'}
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">Status: {status.toUpperCase()}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
