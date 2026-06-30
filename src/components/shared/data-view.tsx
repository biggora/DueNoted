import type React from 'react';
import { Search, LayoutGrid, List as ListIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import { EmptyState } from './empty-state';
import { GridSkeleton } from './skeletons';

interface DataViewProps {
  title: string;
  total?: number;
  page?: number;
  itemsPerPage?: number;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  view?: 'grid' | 'list';
  onViewChange?: (view: 'grid' | 'list') => void;
  isLoading?: boolean;
  skeleton?: React.ReactNode;
  children: React.ReactNode;
  pagination?: React.ReactNode;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  emptyStateIcon?: React.ElementType;
  emptyStateAction?: React.ReactNode;
  className?: string;
}

export function DataView({
  title,
  total,
  page,
  itemsPerPage,
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  view,
  onViewChange,
  isLoading,
  skeleton,
  children,
  pagination,
  emptyStateTitle,
  emptyStateDescription,
  emptyStateIcon,
  emptyStateAction,
  className,
}: DataViewProps) {
  const { t } = useLocale();

  const showShowing =
    total !== undefined && page !== undefined && itemsPerPage !== undefined && total > 0;

  return (
    <div
      className={cn(
        'bg-card rounded-2xl shadow-sm border border-border overflow-hidden',
        className
      )}
    >
      <div className="flex flex-col justify-between gap-4 border-b border-border px-6 py-5 md:flex-row md:items-center">
        <div className="flex flex-col text-center md:text-left">
          <h2 className="text-xl font-bold text-foreground">{title}</h2>
          {showShowing && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {t('common.showing')} {(page - 1) * itemsPerPage + 1}-
              {Math.min(page * itemsPerPage, total)} {t('common.of')} {total}
            </p>
          )}
        </div>

        <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row">
          {onSearchChange !== undefined && (
            <div className="relative w-full md:w-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="search-input"
                placeholder={searchPlaceholder || t('actions.search', 'Search...')}
                className="w-full bg-background pl-10 md:w-64"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
          )}

          {filters && <div className="w-full md:w-auto">{filters}</div>}

          {onViewChange && view && (
            <div className="flex w-full rounded-lg border border-border bg-background p-1 shadow-sm md:w-auto">
              <Button
                variant={view === 'grid' ? 'secondary' : 'ghost'}
                size="icon"
                className="size-11 flex-1 rounded-md md:size-10 md:flex-none"
                onClick={() => onViewChange('grid')}
                aria-label={t('common.gridView', 'Grid view')}
                title={t('common.gridView', 'Grid view')}
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
              <Button
                variant={view === 'list' ? 'secondary' : 'ghost'}
                size="icon"
                className="size-11 flex-1 rounded-md md:size-10 md:flex-none"
                onClick={() => onViewChange('list')}
                aria-label={t('common.listView', 'List view')}
                title={t('common.listView', 'List view')}
              >
                <ListIcon className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="p-6">
        {isLoading ? (
          skeleton || <GridSkeleton count={itemsPerPage || 6} />
        ) : total === 0 ? (
          <EmptyState
            title={emptyStateTitle || t('common.noFound', 'No items found')}
            description={
              emptyStateDescription || t('common.adjustFilters', 'Try adjusting your filters.')
            }
            icon={emptyStateIcon}
            action={emptyStateAction}
            className="border-none shadow-none"
          />
        ) : (
          <>
            {children}
            {pagination && <div className="mt-8">{pagination}</div>}
          </>
        )}
      </div>
    </div>
  );
}
