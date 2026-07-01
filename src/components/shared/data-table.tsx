'use client';

import * as React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MoreVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';
import { PaginationControls } from './pagination-controls';
import { EmptyState } from './empty-state';
import { TableSkeleton } from './skeletons';

export interface Column<T> {
  header: string;
  accessorKey: keyof T | string;
  cell?: (item: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export interface Action<T> {
  label: string;
  onClick: (item: T) => void;
  variant?: 'default' | 'destructive';
  icon?: React.ElementType;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  total?: number;
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  actions?: Action<T>[];
  emptyTitle?: string;
  emptyDescription?: string;
  rowKey: keyof T | ((item: T) => string);
  className?: string;
  mobileCard?: (item: T) => React.ReactNode;
  mobileCardLabel?: string;
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  isLoading,
  total,
  page,
  totalPages,
  onPageChange,
  search,
  onSearchChange,
  searchPlaceholder,
  actions,
  emptyTitle,
  emptyDescription,
  rowKey,
  className,
  mobileCard,
  mobileCardLabel,
}: DataTableProps<T>) {
  const { t } = useLocale();

  const getRowKey = (item: T) => {
    if (typeof rowKey === 'function') return rowKey(item);
    return item[rowKey as string] as string;
  };

  const renderActionMenu = (item: T) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="shrink-0">
          <MoreVertical className="h-4 w-4" />
          <span className="sr-only">{t('common.openActionsMenu', 'Open actions menu')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions?.map((action, actionIdx) => (
          <DropdownMenuItem
            key={actionIdx}
            onClick={() => action.onClick(item)}
            className={cn(
              action.variant === 'destructive' && 'text-destructive focus:text-destructive'
            )}
          >
            {action.icon && <action.icon className="mr-2 h-4 w-4" />}
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center justify-between gap-4">
        {onSearchChange && (
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder || t('actions.search', 'Search...')}
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10"
            />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <TableSkeleton cols={columns.length + (actions ? 1 : 0)} />
        ) : data.length === 0 ? (
          <EmptyState
            title={emptyTitle || t('common.noFound', 'No items found')}
            description={
              emptyDescription || t('common.adjustFilters', 'Try adjusting your filters.')
            }
            compact
            className="border-0 rounded-none"
          />
        ) : (
          <>
            {mobileCard && (
              <div
                className="space-y-3 p-4 md:hidden"
                aria-label={mobileCardLabel || t('common.items', 'Items')}
              >
                {data.map((item) => (
                  <div key={getRowKey(item)} className="relative">
                    {mobileCard(item)}
                    {actions && actions.length > 0 && (
                      <div className="absolute top-3 right-3">{renderActionMenu(item)}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className={cn(mobileCard ? 'hidden md:block' : 'overflow-x-auto')}>
              <Table className={cn(!mobileCard && 'min-w-max')}>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border">
                    {columns.map((column, idx) => (
                      <TableHead
                        key={idx}
                        className={cn(
                          'text-muted-foreground font-semibold',
                          column.align === 'right' && 'text-right',
                          column.align === 'center' && 'text-center',
                          column.className
                        )}
                      >
                        {column.header}
                      </TableHead>
                    ))}
                    {actions && actions.length > 0 && (
                      <TableHead className="text-right">{t('common.actions', 'Actions')}</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item) => (
                    <TableRow
                      key={getRowKey(item)}
                      className="border-border hover:bg-muted/50 transition-colors"
                    >
                      {columns.map((column, idx) => (
                        <TableCell
                          key={idx}
                          className={cn(
                            column.align === 'right' && 'text-right',
                            column.align === 'center' && 'text-center',
                            column.className
                          )}
                        >
                          {column.cell
                            ? column.cell(item)
                            : (item[column.accessorKey as string] as React.ReactNode)}
                        </TableCell>
                      ))}
                      {actions && actions.length > 0 && (
                        <TableCell className="text-right">{renderActionMenu(item)}</TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>

      {totalPages && onPageChange && page && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            {total !== undefined && (
              <>
                {t('common.total', 'Total')}:{' '}
                <span className="font-medium text-foreground">{total}</span>
              </>
            )}
          </p>
          <PaginationControls
            currentPage={page}
            totalPages={totalPages}
            onPageChange={onPageChange}
            isLoading={isLoading}
          />
        </div>
      )}
    </div>
  );
}
