'use client';

import { AuthProvider } from '@/contexts/AuthContext';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className="flex min-h-screen items-center justify-center bg-muted/40">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </AuthProvider>
  );
}
