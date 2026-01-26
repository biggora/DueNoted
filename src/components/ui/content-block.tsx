import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface ContentBlockProps {
  className?: string;
  title: string;
  icon: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentClassName?: string;
}

export default function ContentBlock({
  className,
  icon,
  title,
  headerRight = null,
  children,
  footer,
  contentClassName,
}: ContentBlockProps) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border">
        <CardTitle className="flex items-center gap-2">
          {icon}
          <h2 className="text-xl font-bold text-foreground">{title}</h2>
        </CardTitle>
        {headerRight}
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
      {footer && <CardFooter>{footer}</CardFooter>}
    </Card>
  );
}
