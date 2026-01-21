import { FolderOpen } from 'lucide-react';
import React from 'react';

import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ElementType;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  icon: Icon = FolderOpen,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-md border border-dashed text-center animate-in fade-in-50',
        compact ? 'min-h-[200px] p-4' : 'min-h-[400px] p-8',
        className
      )}
    >
      <div className="mx-auto flex max-w-[420px] flex-col items-center justify-center text-center">
        <div
          className={cn(
            'flex items-center justify-center rounded-full bg-muted/50 mb-4',
            compact ? 'h-12 w-12' : 'h-20 w-20'
          )}
        >
          <Icon className={cn('text-muted-foreground/50', compact ? 'h-6 w-6' : 'h-10 w-10')} />
        </div>
        <h3 className={cn('font-semibold tracking-tight', compact ? 'text-base' : 'text-xl')}>
          {title}
        </h3>
        <p
          className={cn(
            'mt-2 text-muted-foreground text-balance',
            compact ? 'text-xs mb-2' : 'text-sm mb-4'
          )}
        >
          {description}
        </p>
        {action}
      </div>
    </div>
  );
}
