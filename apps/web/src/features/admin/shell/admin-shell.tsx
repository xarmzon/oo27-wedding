import { buttonVariants } from '@oo27/ui/components/button';
import { SidebarProvider, SidebarTrigger } from '@oo27/ui/components/sidebar';
import { Toaster } from '@oo27/ui/components/sonner';
import { TooltipProvider } from '@oo27/ui/components/tooltip';
import { Link, Outlet, useLocation } from '@tanstack/react-router';
import { RocketIcon } from 'lucide-react';
import { useEffect } from 'react';
import { rememberAdmin } from '../remember-admin.ts';
import { AdminSidebar } from './admin-sidebar.tsx';
import { findNavItem } from './nav.ts';
import { TabBar } from './tab-bar.tsx';
import { UserMenu } from './user-menu.tsx';

/** The frame around every admin page: menu, page title, publish, account and phone tabs. */
export function AdminShell({ email }: { email: string }) {
  const current = findNavItem(useLocation({ select: (location) => location.pathname }));
  useEffect(() => rememberAdmin(true), []);

  return (
    <TooltipProvider>
      {/* The sidebar saves whether it is open in this cookie. */}
      <SidebarProvider defaultOpen={!document.cookie.includes('sidebar_state=false')}>
        <a
          href="#content"
          className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <AdminSidebar current={current} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-16 items-center gap-2 border-b bg-background px-4 md:px-6">
            <SidebarTrigger className="-ml-2 hidden size-11 md:inline-flex" />
            <h1 className="min-w-0 flex-1 truncate font-bold text-xl tracking-tight">
              {current.label}
            </h1>
            <Link to="/admin/publish" className={buttonVariants()}>
              <RocketIcon data-icon="inline-start" />
              Publish
            </Link>
            <UserMenu email={email} />
          </header>
          {/* The phone tab bar covers the bottom, so leave room to scroll past it. */}
          <main id="content" tabIndex={-1} className="flex-1 p-4 pb-24 outline-none md:p-6">
            <Outlet />
          </main>
        </div>
        <TabBar current={current} />
        {/* At the bottom, a message would cover the Save button of an open drawer. */}
        <Toaster position="top-center" />
      </SidebarProvider>
    </TooltipProvider>
  );
}
