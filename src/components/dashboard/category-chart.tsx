'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, BarChart3, AreaChart } from 'lucide-react';
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart as RechartsArea,
  Area,
} from 'recharts';
import { useLocale } from '@/providers/locale-provider';
import { useAuth } from '@/providers/auth-provider';
import { DEFAULT_CURRENCY } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared/empty-state';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { clientLogger } from '@/lib/client-logger';

type ChartType = 'pie' | 'bar' | 'area';

interface CategoryStats {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string | null;
  isSystem: boolean;
  monthlyTotal: number;
  yearlyTotal: number;
  count: number;
  [key: string]: string | number | boolean | null;
}

interface ApiResponse {
  success: boolean;
  data: CategoryStats[];
}

const CHART_TYPES: { type: ChartType; icon: typeof PieChart; label: string }[] = [
  { type: 'pie', icon: PieChart, label: 'chartTypes.pie' },
  { type: 'bar', icon: BarChart3, label: 'chartTypes.bar' },
  { type: 'area', icon: AreaChart, label: 'chartTypes.area' },
];

export function CategoryChart() {
  const [hasMounted, setHasMounted] = useState(false);
  const [data, setData] = useState<CategoryStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [chartType, setChartType] = useState<ChartType>('bar');
  const { t, locale } = useLocale();
  const { user } = useAuth();

  useEffect(() => {
    fetch('/api/stats/by-category')
      .then((res) => res.json())
      .then((response: ApiResponse) => {
        if (response.success) {
          // Filter out categories with 0 spending
          setData(response.data.filter((item) => item.monthlyTotal > 0));
        }
      })
      .catch((err) =>
        clientLogger.error('Failed to fetch category stats', { context: 'CategoryChart', err })
      )
      .finally(() => {
        setIsLoading(false);
        setHasMounted(true);
      });
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
      style: 'currency',
      currency: user?.currency || DEFAULT_CURRENCY,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatShortCurrency = (value: number) => {
    if (value >= 1000) {
      return new Intl.NumberFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
        style: 'currency',
        currency: user?.currency || DEFAULT_CURRENCY,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
        notation: 'compact',
      }).format(value);
    }
    return formatCurrency(value);
  };

  const totalMonthly = data.reduce((sum, item) => sum + item.monthlyTotal, 0);

  const getCategoryName = (item: CategoryStats) => {
    return item.isSystem
      ? t(`categories.names.${item.categoryName.toLowerCase()}`)
      : item.categoryName;
  };

  const renderPieChart = () => (
    <RechartsPie>
      <Pie
        data={data}
        dataKey="monthlyTotal"
        nameKey="categoryName"
        cx="50%"
        cy="50%"
        outerRadius={80}
        innerRadius={50}
        paddingAngle={2}
        label={false}
      >
        {data.map((entry) => (
          <Cell key={entry.categoryId} fill={entry.categoryColor} />
        ))}
      </Pie>
      <Tooltip
        formatter={(
          value: number | undefined,
          _name: string | undefined,
          props: { payload?: CategoryStats }
        ) => [formatCurrency(value || 0), getCategoryName(props.payload as CategoryStats)]}
        contentStyle={{
          backgroundColor: 'hsl(var(--card) / 0.95)',
          border: '1px solid hsl(var(--border))',
          borderRadius: '12px',
          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
          backdropFilter: 'blur(8px)',
        }}
        itemStyle={{
          color: 'hsl(var(--foreground))',
        }}
      />
    </RechartsPie>
  );

  const renderBarChart = () => (
    <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
      <XAxis
        type="number"
        tickFormatter={formatShortCurrency}
        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
        axisLine={{ stroke: 'hsl(var(--border))' }}
      />
      <YAxis
        type="category"
        dataKey="categoryName"
        width={100}
        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
        axisLine={{ stroke: 'hsl(var(--border))' }}
        tickFormatter={(value) => {
          const item = data.find((d) => d.categoryName === value);
          if (item) {
            const name = getCategoryName(item);
            return name.length > 12 ? `${name.slice(0, 12)}...` : name;
          }
          return value;
        }}
      />
      <Tooltip
        formatter={(value: number | undefined) => [
          formatCurrency(value || 0),
          t('dashboard.monthly', 'Monthly'),
        ]}
        contentStyle={{
          backgroundColor: 'hsl(var(--card) / 0.95)',
          border: '1px solid hsl(var(--border))',
          borderRadius: '12px',
          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
          backdropFilter: 'blur(8px)',
        }}
        itemStyle={{
          color: 'hsl(var(--foreground))',
        }}
        cursor={{ fill: 'hsl(var(--muted) / 0.3)' }}
        labelFormatter={(label) => {
          const item = data.find((d) => d.categoryName === label);
          return item ? getCategoryName(item) : label;
        }}
      />
      <Bar dataKey="monthlyTotal" radius={[0, 4, 4, 0]}>
        {data.map((entry) => (
          <Cell key={entry.categoryId} fill={entry.categoryColor} />
        ))}
      </Bar>
    </BarChart>
  );

  const renderAreaChart = () => (
    <RechartsArea data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
      <defs>
        {data.map((entry) => (
          <linearGradient
            key={entry.categoryId}
            id={`gradient-${entry.categoryId}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="5%" stopColor={entry.categoryColor} stopOpacity={0.8} />
            <stop offset="95%" stopColor={entry.categoryColor} stopOpacity={0.1} />
          </linearGradient>
        ))}
      </defs>
      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
      <XAxis
        dataKey="categoryName"
        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
        axisLine={{ stroke: 'hsl(var(--border))' }}
        tickFormatter={(value) => {
          const item = data.find((d) => d.categoryName === value);
          if (item) {
            const name = getCategoryName(item);
            return name.length > 8 ? `${name.slice(0, 8)}...` : name;
          }
          return value;
        }}
      />
      <YAxis
        tickFormatter={formatShortCurrency}
        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
        axisLine={{ stroke: 'hsl(var(--border))' }}
      />
      <Tooltip
        formatter={(value: number | undefined) => [
          formatCurrency(value || 0),
          t('dashboard.monthly', 'Monthly'),
        ]}
        contentStyle={{
          backgroundColor: 'hsl(var(--card) / 0.95)',
          border: '1px solid hsl(var(--border))',
          borderRadius: '12px',
          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
          backdropFilter: 'blur(8px)',
        }}
        itemStyle={{
          color: 'hsl(var(--foreground))',
        }}
        labelFormatter={(label) => {
          const item = data.find((d) => d.categoryName === label);
          return item ? getCategoryName(item) : label;
        }}
      />
      <Area
        type="monotone"
        dataKey="monthlyTotal"
        stroke={data[0]?.categoryColor || 'hsl(var(--primary))'}
        fillOpacity={1}
        fill={`url(#gradient-${data[0]?.categoryId})`}
      />
    </RechartsArea>
  );

  const renderChart = () => {
    switch (chartType) {
      case 'bar':
        return renderBarChart();
      case 'area':
        return renderAreaChart();
      case 'pie':
      default:
        return renderPieChart();
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="flex items-center gap-2">
          <PieChart className="h-5 w-5" />
          {t('dashboard.spending')}
        </CardTitle>
        <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
          {CHART_TYPES.map(({ type, icon: Icon, label }) => (
            <button
              key={type}
              onClick={() => setChartType(type)}
              className={cn(
                'rounded-md p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                chartType === type
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              title={t(label)}
              aria-label={t(label)}
              aria-pressed={chartType === type}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            {t('dashboard.loading')}
          </div>
        ) : data.length > 0 ? (
          <div className="space-y-4">
            <div className="h-64 w-full">
              {hasMounted && (
                <ResponsiveContainer width="100%" height="100%">
                  {renderChart()}
                </ResponsiveContainer>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t">
              {data.slice(0, 5).map((item) => (
                <div key={item.categoryId} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.categoryColor }}
                    />
                    <span>{getCategoryName(item)}</span>
                    <span className="text-xs text-muted-foreground">({item.count})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{formatCurrency(item.monthlyTotal)}</span>
                    <span className="text-xs text-muted-foreground">
                      {totalMonthly > 0
                        ? `${((item.monthlyTotal / totalMonthly) * 100).toFixed(0)}%`
                        : '0%'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center">
            <EmptyState
              title={t('dashboard.noCategoryData', 'No spending data')}
              description={t(
                'dashboard.addSubscriptionDesc',
                'Add subscriptions to see spending analysis.'
              )}
              icon={PieChart}
              compact
              className="border-none shadow-none p-0"
              action={
                <Button variant="outline" size="sm" asChild className="mt-2">
                  <Link href="/subscriptions">
                    <Plus className="mr-2 h-3 w-3" />
                    {t('common.addSubscription', 'Add Subscription')}
                  </Link>
                </Button>
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
