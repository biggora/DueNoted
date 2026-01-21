import { useLocale } from '@/providers/locale-provider';
import { cn } from '@/lib/utils';

interface PasswordStrengthIndicatorProps {
  password?: string;
}

export function PasswordStrengthIndicator({ password = '' }: PasswordStrengthIndicatorProps) {
  const { t } = useLocale();

  const calculateStrength = (pwd: string) => {
    let score = 0;
    if (!pwd) return 0;
    if (pwd.length >= 8) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score;
  };

  const strength = calculateStrength(password);

  const getLabel = (s: number) => {
    if (s === 0) return '';
    if (s <= 2) return t('auth.strength.weak', 'Weak');
    if (s <= 4) return t('auth.strength.medium', 'Medium');
    return t('auth.strength.strong', 'Strong');
  };

  const getColorClass = (s: number) => {
    if (s <= 2) return 'bg-red-500';
    if (s <= 4) return 'bg-yellow-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="space-y-2 mt-2">
      <div className="flex gap-1.5 h-1.5 mb-1">
        {[1, 2, 3, 4, 5].map((level) => (
          <div
            key={level}
            className={cn(
              'flex-1 rounded-full transition-all duration-300',
              strength >= level ? getColorClass(strength) : 'bg-secondary'
            )}
          />
        ))}
      </div>
      <div className="flex justify-between items-center">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
          {getLabel(strength)}
        </p>
        <p className="text-[10px] text-muted-foreground">
          {t('auth.strength.requirements', 'Min. 8 characters')}
        </p>
      </div>
    </div>
  );
}
