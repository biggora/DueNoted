'use client';

import React from 'react';
import { AuthListener } from '@/components/auth/auth-listener';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AuthListener />
      {children}
    </>
  );
}
