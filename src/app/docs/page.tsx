'use client';

import dynamic from 'next/dynamic';
import 'swagger-ui-react/swagger-ui.css';
import './swagger-dark.css';

const SwaggerUI = dynamic(() => import('swagger-ui-react'), { ssr: false });

export default function DocsPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-normal text-foreground sm:text-2xl">
          API Documentation
        </h1>
        <p className="text-sm text-muted-foreground">
          API documentation is currently available in English.
        </p>
      </header>

      <section className="min-w-0 overflow-hidden rounded-sm border border-border/60 bg-background/95 p-2 shadow-xs sm:p-4">
        <SwaggerUI url="/api/docs" />
      </section>
    </main>
  );
}
