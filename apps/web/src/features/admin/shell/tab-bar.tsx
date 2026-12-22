import { useSidebar } from '@oo27/ui/components/sidebar';
import { cn } from '@oo27/ui/lib/utils';
import { Link } from '@tanstack/react-router';
import { MenuIcon } from 'lucide-react';
import { type NavItem, tabItems } from './nav.ts';

const tab =
  'flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset';
const active = 'font-semibold text-primary';

export function TabBar({ current }: { current: NavItem }) {
  const { openMobile, setOpenMobile } = useSidebar();

  return (
    <nav
      aria-label="Main sections"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t bg-card md:hidden"
    >
      {tabItems.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.to === '/admin' }}
          className={cn(tab, item === current && active)}
        >
          <item.icon className="size-5" />
          {item.label}
        </Link>
      ))}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={openMobile}
        onClick={() => setOpenMobile(true)}
        className={cn(tab, !tabItems.includes(current) && active)}
      >
        <MenuIcon className="size-5" />
        More
      </button>
    </nav>
  );
}
