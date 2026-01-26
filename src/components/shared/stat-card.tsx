import type React from 'react';
import { cn } from '@/lib/utils';
import { type LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon | React.ReactNode | React.ElementType;
  iconColorClass?: string;
  iconBgClass?: string;
  trend?: number;
  trendDirection?: 'up-good' | 'up-bad' | 'neutral';
  borderColorClass?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  iconColorClass = 'text-primary',
  iconBgClass = 'bg-primary/10',
  trend,
  trendDirection = 'neutral',
  borderColorClass,
  className,
}: StatCardProps) {
  // Determine trend color and icon
  const getTrendConfig = () => {
    if (trend === undefined || trend === 0) return { color: 'text-muted-foreground', Icon: Minus };

    const isPositive = trend > 0;

    if (trendDirection === 'neutral') {
      return {
        color: 'text-muted-foreground',
        Icon: isPositive ? TrendingUp : TrendingDown,
      };
    }

    if (trendDirection === 'up-good') {
      return {
        color: isPositive ? 'text-emerald-500' : 'text-red-500',
        Icon: isPositive ? TrendingUp : TrendingDown,
      };
    }

    // up-bad (e.g., spending)
    return {
      color: isPositive ? 'text-red-500' : 'text-emerald-500',
      Icon: isPositive ? TrendingUp : TrendingDown,
    };
  };

  const { color: trendColor, Icon: TrendIcon } = getTrendConfig();
  return (
    <div
      className={cn(
        'bg-card/80 backdrop-blur-md border border-border/50 rounded-2xl shadow-md p-5 flex items-center gap-4 transition-all duration-200 ease-out',
        borderColorClass,
        className
      )}
    >
      <div
        className={cn(
          'w-18 h-18 rounded-xl flex items-center justify-center flex-shrink-0',
          iconBgClass
        )}
      >
        {typeof icon === 'function' ||
        (typeof icon === 'object' && icon !== null && 'render' in icon) ? (
          (() => {
            const IconComponent = icon as React.ElementType;
            return <IconComponent className={cn('h-6 w-6', iconColorClass)} />;
          })()
        ) : (
          <div className={cn('h-6 w-6 flex items-center justify-center', iconColorClass)}>
            {icon as React.ReactNode}
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {label}
          </span>
        </div>
        <div className="flex items-baseline gap-2 mb-1">
          <div className="text-3xl font-bold text-foreground tracking-tight">{value}</div>
          {trend !== undefined && trend !== 0 && (
            <div
              className={cn(
                'flex items-center text-xs font-bold px-1.5 py-0.5 rounded-full bg-background/80 backdrop-blur-sm border border-border/50',
                trendColor
              )}
            >
              <TrendIcon className="w-3 h-3 mr-1" />
              {Math.abs(trend)}%
            </div>
          )}
        </div>
        {subtext && <div className="text-sm text-muted-foreground mt-0.5">{subtext}</div>}
      </div>
    </div>
  );
}
