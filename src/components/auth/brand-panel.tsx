'use client';

import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useLocale } from '@/providers/locale-provider';

interface BrandPanelProps {
  className?: string;
}

export default function BrandPanel({ className }: BrandPanelProps) {
  const { t } = useLocale();

  return (
    <div
      className={cn(
        'hidden md:flex md:w-1/2 bg-sidebar items-center justify-center p-12 relative overflow-hidden',
        className
      )}
    >
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-10 left-10 w-32 h-32 bg-white rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 right-10 w-40 h-40 bg-white rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10">
        <Link href="/" className="flex items-center gap-3 mb-12">
          <Image
            src="/logo.png"
            alt="DueNoted Logo"
            className="object-contain"
            width={24}
            height={24}
          />
          <span className="text-3xl font-bold">DueNoted</span>
        </Link>

        <h1 className="text-4xl lg:text-5xl font-bold mb-6 leading-tight">
          {t('auth.brand.headingLine1')}
          <br />
          {t('auth.brand.headingLine2')}
          <br />
          {t('auth.brand.headingLine3')}
        </h1>

        <p className="text-lg text-white/90 mb-8 leading-relaxed">{t('auth.brand.description')}</p>

        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
              <i className="ri-lock-line text-sm"></i>
            </div>
            <div>
              <h3 className="font-semibold mb-1">{t('auth.brand.privacyTitle')}</h3>
              <p className="text-sm text-white/80">{t('auth.brand.privacyDescription')}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
              <i className="ri-flashlight-line text-sm"></i>
            </div>
            <div>
              <h3 className="font-semibold mb-1">{t('auth.brand.speedTitle')}</h3>
              <p className="text-sm text-white/80">{t('auth.brand.speedDescription')}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
              <i className="ri-alarm-warning-line text-sm"></i>
            </div>
            <div>
              <h3 className="font-semibold mb-1">{t('auth.brand.deadlineTitle')}</h3>
              <p className="text-sm text-white/80">{t('auth.brand.deadlineDescription')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
