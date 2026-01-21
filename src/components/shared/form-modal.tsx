import type React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface FormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'default';
}

const maxWidthMap = {
  sm: 'sm:max-w-[384px]', // 24rem
  default: 'sm:max-w-[425px]',
  md: 'sm:max-w-[512px]', // 32rem
  lg: 'sm:max-w-[600px]', // 37.5rem
  xl: 'sm:max-w-[768px]', // 48rem
  '2xl': 'sm:max-w-[1024px]', // 64rem
};

export function FormModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  maxWidth = 'default',
}: FormModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(maxWidthMap[maxWidth], 'overflow-y-auto max-h-[90vh]', className)}
        aria-describedby={description ? undefined : undefined}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="mt-4">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
