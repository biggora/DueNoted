import { type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SettingsSectionProps {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
  description?: string;
}

export function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
  className,
  id,
}: SettingsSectionProps) {
  return (
    <div
      id={id}
      className={cn(
        'bg-card rounded-2xl shadow-sm border border-border overflow-hidden',
        className
      )}
    >
      <div className="px-6 py-5 border-b border-border">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Icon className="h-5 w-5" />
          {title}
        </h2>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      <div className="p-6 space-y-6">{children}</div>
    </div>
  );
}
