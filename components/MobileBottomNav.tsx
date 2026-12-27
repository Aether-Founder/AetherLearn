'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Home,
  GraduationCap,
  CalendarDays,
  Sparkles,
  BookOpen,
  Layers,
  StickyNote,
  Users,
  Inbox,
  AlertCircle,
  CalendarRange,
  Settings,
  Sun,
  Shield,
  Search,
  LibraryBig,
  Gamepad2,
  User,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/useTranslation';
import { useNavbarPreferences, type NavPage } from '@/hooks/useNavbarPreferences';

const PAGE_ICONS: Record<NavPage, LucideIcon> = {
  dashboard: Home,
  subjects: GraduationCap,
  decks: Layers,
  notes: StickyNote,
  groups: Users,
  agenda: CalendarDays,
  artisan: Sparkles,
  inbox: Inbox,
  foutenlogboek: AlertCircle,
  planner: CalendarRange,
  settings: Settings,
  vandaag: Sun,
  admin: Shield,
  research: Search,
  books: BookOpen,
  search: Search,
  library: LibraryBig,
  games: Gamepad2,
  profile: User,
};

// Dock shows at most this many items, in this priority order.
const DOCK_PRIORITY: NavPage[] = [
  'search',
  'library',
  'games',
  'profile',
  'dashboard',
  'subjects',
  'decks',
  'notes',
  'agenda',
  'artisan',
  'books',
  'planner',
  'groups',
  'inbox',
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const isMetalBg = pathname?.startsWith('/exam/subjects') || pathname?.startsWith('/exam/study');
  const { t } = useTranslation();
  const { getVisiblePages, PAGE_LABELS, PAGE_HREFS } = useNavbarPreferences();

  const visible = new Set(getVisiblePages());
  const navItems = DOCK_PRIORITY.filter((page) => visible.has(page))
    .slice(0, 6)
    .map((page) => ({
      href: PAGE_HREFS[page],
      icon: PAGE_ICONS[page],
      label: PAGE_LABELS[page] || t('nav_home'),
      page,
    }));

  // Ensure the dock always has at least the dashboard entry
  if (navItems.length === 0) {
    navItems.push({
      href: PAGE_HREFS.dashboard,
      icon: PAGE_ICONS.dashboard,
      label: PAGE_LABELS.dashboard || t('nav_home'),
      page: 'dashboard',
    });
  }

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
              key={item.page}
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
