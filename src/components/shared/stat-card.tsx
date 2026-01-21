import type React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { type LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  iconColorClass?: string;
  iconBgClass?: string;
  trend?: number;
  _trendLabel?: string;
  borderColorClass?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconColorClass = 'text-primary',
  iconBgClass = 'bg-primary/10',
  trend,
  _trendLabel,
  borderColorClass,
  className,
}: StatCardProps) {
  return (
    <Card className={cn('overflow-hidden transition-all shadow-sm', borderColorClass, className)}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', iconBgClass)}>
            <Icon className={cn('h-6 w-6', iconColorClass)} />
          </div>
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {label}
          </span>
        </div>
        <div className="flex items-baseline gap-2 mb-1">
          <div className="text-3xl font-bold text-foreground tracking-tight">{value}</div>
          {trend !== undefined && trend !== 0 && (
            <div
              className={cn(
                'flex items-center text-xs font-semibold',
                trend > 0 ? 'text-red-500' : 'text-emerald-500'
              )}
            >
              <span className="mr-0.5">{trend > 0 ? '▲' : '▼'}</span>
              {Math.abs(trend)}%
            </div>
          )}
        </div>
        {subtext && <div className="text-sm text-muted-foreground font-medium">{subtext}</div>}
      </CardContent>
    </Card>
  );
}
