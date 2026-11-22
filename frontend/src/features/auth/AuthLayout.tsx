import type { ReactNode } from 'react';
import { BackBar } from '@/components/layout/AppHeader';

export function AuthLayout({ label, onBack, children }: { label: string; onBack?: () => void; children: ReactNode }) {
  return (
    <div className="safe-top mx-auto flex min-h-dvh w-full max-w-lg flex-col px-6 pb-8 pt-6">
      <BackBar label={label} onBack={onBack} />
      {children}
    </div>
  );
}
