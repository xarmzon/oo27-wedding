import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@oo27/ui/components/sidebar';
import { Link } from '@tanstack/react-router';
import { ExternalLinkIcon } from 'lucide-react';
import logo from '@/assets/oo27-plum.webp';
import { type NavItem, navGroups } from './nav.ts';

export function AdminSidebar({ current }: { current: NavItem }) {
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon">
      <nav aria-label="Admin sections" className="flex min-h-0 flex-1 flex-col">
        <SidebarHeader className="h-16 justify-center border-b px-4 group-data-[collapsible=icon]:px-1">
          <Link
            to="/admin"
            onClick={() => setOpenMobile(false)}
            className="flex min-h-11 w-fit items-center rounded-md"
          >
            <img
              src={logo}
              alt="O & O 2027, go to the dashboard"
              width={50}
              height={32}
              className="h-8 w-auto max-w-full object-contain"
            />
          </Link>
        </SidebarHeader>
        <SidebarContent>
          {navGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        isActive={item === current}
                        tooltip={item.label}
                        className="h-11 hover:bg-sidebar-accent/50 data-active:hover:bg-sidebar-accent"
                        render={
                          <Link
                            to={item.to}
                            activeOptions={{ exact: item.to === '/admin' }}
                            onClick={() => setOpenMobile(false)}
                          />
                        }
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter className="border-t">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="View site"
                className="h-11 hover:bg-sidebar-accent/50"
                render={<a href="/" target="_blank" rel="noreferrer" aria-label="View site" />}
              >
                <ExternalLinkIcon />
                <span>View site</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </nav>
    </Sidebar>
  );
}
