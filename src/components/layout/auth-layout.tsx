'use client';

import { useLocale } from '@/providers/locale-provider';
import { APP_NAME } from '@/lib/constants';
import Image from 'next/image';
import React from 'react';
import BrandPanel from '@/components/auth/brand-panel';

interface AuthLayoutProps {
  children: React.ReactNode;
  heading?: string;
  subheading?: string;
}

export function AuthLayout({ children, heading, subheading }: AuthLayoutProps) {
  const { t } = useLocale();

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <BrandPanel className="hidden md:flex md:w-1/2 bg-sidebar items-center justify-center p-12 relative overflow-hidden" />
      {/* Right Panel - Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center bg-background p-8">
        <div className="w-full max-w-md">
          <div className="md:hidden text-center mb-8 flex flex-col items-center">
            <div className="relative h-12 w-12 mb-2">
              <Image src="/logo.png" alt={APP_NAME} fill className="object-contain" sizes="48px" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">{APP_NAME}</h1>
            <p className="text-muted-foreground">
              {t('auth.tagline', 'Your personal subscription & document manager')}
            </p>
          </div>

          {(heading || subheading) && (
            <div className="mb-8">
              {heading && (
                <h2 className="text-2xl font-semibold text-foreground mb-2">{heading}</h2>
              )}
              {subheading && <p className="text-muted-foreground">{subheading}</p>}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
