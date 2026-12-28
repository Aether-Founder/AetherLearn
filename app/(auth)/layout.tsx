/**
 * Auth Layout
 *
 * Layout for authentication pages (login, register, reset password)
 * Simple, centered layout without navigation
 */

import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Authenticatie | Aether',
  description: 'Log in or create an account for the Aether Study Platform',
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter />
    </div>
  );
}
