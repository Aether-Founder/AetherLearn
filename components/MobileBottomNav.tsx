'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, GraduationCap, FileText, CalendarDays, Sparkles, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/useTranslation';

export function MobileBottomNav() {
  const pathname = usePathname();
  const isMetalBg = pathname?.startsWith('/exam/subjects') || pathname?.startsWith('/exam/study');
  const { t } = useTranslation();

  const navItems = [
    { href: '/', icon: Home, label: t('nav_home') },
    { href: '/subjects', icon: GraduationCap, label: t('nav_subjects') },
    { href: '/notes', icon: FileText, label: t('nav_notes') },
    { href: '/agenda', icon: CalendarDays, label: t('nav_agenda') },
    { href: '/artisan', icon: Sparkles, label: t('nav_artisan') },
    { href: '/books', icon: BookOpen, label: t('nav_books') },
  ];

  return (
    <nav className={cn('fixed bottom-0 left-0 right-0 z-50 border-t border-border md:hidden', isMetalBg ? 'bg-transparent' : 'bg-background/90 backdrop-blur-lg')}>
      <div className="flex items-center justify-around h-16 px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          // /calendar permanently redirects to /agenda — treat them as the same page
          const effectiveHref = item.href === '/calendar' ? '/agenda' : item.href;
          const isActive = effectiveHref === '/'
            ? pathname === '/'
            : pathname === effectiveHref || pathname.startsWith(effectiveHref + '/');

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 rounded-lg transition-all duration-200 min-w-0',
                isActive
                  ? 'text-primary bg-primary/10'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              )}
            >
              <Icon className={cn('h-5 w-5 transition-transform', isActive && 'scale-110')} />
              <span className="text-[10px] font-medium truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </div>
      {/* Safe area for iPhone home indicator */}
      <div className={cn('h-[env(safe-area-inset-bottom)]', !isMetalBg && 'bg-background')} />
    </nav>
  );
}
