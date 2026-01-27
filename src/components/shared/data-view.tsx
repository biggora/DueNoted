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
      <div className="px-6 py-5 border-b border-border flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex flex-col text-center md:text-left">
          <h2 className="text-xl font-bold text-foreground">{title}</h2>
          {showShowing && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {t('common.showing', 'Showing')} {(page - 1) * itemsPerPage + 1}-
              {Math.min(page * itemsPerPage, total)} {t('common.of', 'of')} {total}
            </p>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
          {onSearchChange !== undefined && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="search-input"
                placeholder={searchPlaceholder || t('actions.search', 'Search...')}
                className="pl-10 w-full md:w-64 bg-background"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
          )}

          {filters}

          {onViewChange && view && (
            <div className="flex bg-background rounded-lg p-1 shadow-sm border border-border">
              <Button
                variant={view === 'grid' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-8 w-8 rounded-md"
                onClick={() => onViewChange('grid')}
                aria-label={t('common.gridView', 'Grid view')}
                title={t('common.gridView', 'Grid view')}
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
              <Button
                variant={view === 'list' ? 'secondary' : 'ghost'}
                size="icon"
                className="h-8 w-8 rounded-md"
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
