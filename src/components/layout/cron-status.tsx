'use client';

import { useEffect } from 'react';
import { Activity } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { useSettings } from '@/hooks/use-settings';

export function CronStatus() {
  const { cronStatus, checkCronStatus } = useSettings();

  useEffect(() => {
    checkCronStatus();
    // Check every minute
    const interval = setInterval(checkCronStatus, 60000);
    return () => clearInterval(interval);
  }, [checkCronStatus]);

  if (!cronStatus) return null;

  const { lastRun, status } = cronStatus;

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
