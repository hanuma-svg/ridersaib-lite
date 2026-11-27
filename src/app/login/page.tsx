import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoginFormClient } from '@/components/auth/LoginFormClient';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f6f5f2] text-sm text-[#57534e]">
          Loading sign in...
        </div>
      }
    >
      <LoginFormClient />
    </Suspense>
  );
}
