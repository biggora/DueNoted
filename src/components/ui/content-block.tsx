import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ContentBlockProps {
  id?: string;
  className?: string;
  title: string;
  description?: string;
  icon: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentClassName?: string;
}

export default function ContentBlock({
  id,
  className,
  icon,
  title,
  description,
  headerRight = null,
  children,
  footer,
  contentClassName,
}: ContentBlockProps) {
  return (
    <Card id={id} className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border px-6 py-5">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 py-0">
            {icon}
            <h2 className="text-xl font-bold text-foreground">{title}</h2>
          </CardTitle>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {headerRight}
      </CardHeader>
      <CardContent className={cn('p-6', contentClassName)}>{children}</CardContent>
      {footer && <CardFooter className="px-6 pb-6 pt-0">{footer}</CardFooter>}
    </Card>
  );
}
