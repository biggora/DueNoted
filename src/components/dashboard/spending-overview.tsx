import { BarChart2 } from 'lucide-react';
import { useLocale } from '@/providers/locale-provider';
import ContentBlock from '@/components/ui/content-block';
import { Select } from 'react-day-picker';

const spendingData = [
  { category: 'Entertainment', amount: 63.97, total: 247.89, color: 'bg-red-500' },
  { category: 'Software', amount: 68.98, total: 247.89, color: 'bg-blue-500' },
  { category: 'Storage', amount: 35.99, total: 247.89, color: 'bg-green-500' },
  { category: 'Music', amount: 16.99, total: 247.89, color: 'bg-purple-500' },
  { category: 'Other', amount: 61.96, total: 247.89, color: 'bg-amber-500' },
];
const total = '$247.89';

export function SpendingOverview() {
  const { t } = useLocale();
  return (
    <ContentBlock
      title={t('dashboard.spendingOverview', 'Spending Overview')}
      icon={<BarChart2 className="h-5 w-5" />}
      headerRight={
        <div className="flex items-center gap-1 rounded-lg bg-muted">
          <Select className="text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-1">
            <option>This Month</option>
            <option>Last Month</option>
            <option>This Year</option>
          </Select>
        </div>
      }
    >
      <div className="mb-4">
        <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{total}</div>
        <div className="text-sm text-gray-600 dark:text-gray-400">Total monthly spending</div>
      </div>

      <div className="space-y-4">
        {spendingData.map((item) => (
          <div key={item.category}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600 dark:text-gray-400">{item.category}</span>
              <span className="font-medium text-gray-900 dark:text-white">${item.amount}</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${item.color}`}
                style={{ width: `${(item.amount / item.total) * 100}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>
    </ContentBlock>
  );
}
