'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart } from 'lucide-react';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useLocale } from '@/providers/locale-provider';
import { useAuth } from '@/providers/auth-provider';
import { DEFAULT_CURRENCY } from '@/lib/constants';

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

export function CategoryChart() {
  const [data, setData] = useState<CategoryStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
      style: 'currency',
      currency: user?.currency || DEFAULT_CURRENCY,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const totalMonthly = data.reduce((sum, item) => sum + item.monthlyTotal, 0);

  const getCategoryName = (item: CategoryStats) => {
    return item.isSystem
      ? t(`categories.names.${item.categoryName.toLowerCase()}`)
      : item.categoryName;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChart className="h-5 w-5" />
          {t('dashboard.spending')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-64 text-muted-foreground">
            {t('dashboard.loading')}
          </div>
        ) : data.length > 0 ? (
          <div className="space-y-4">
            <div className="h-64 w-full min-h-[1px]">
              <ResponsiveContainer width="100%" height="100%">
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
                    ) => [
                      formatCurrency(value || 0),
                      getCategoryName(props.payload as CategoryStats),
                    ]}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                  />
                </RechartsPie>
              </ResponsiveContainer>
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
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <PieChart className="h-12 w-12 mb-2 opacity-50" />
            <p>{t('dashboard.noCategoryData')}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
