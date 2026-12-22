import {
  Sidebar,
  SidebarContent,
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
import { type NavItem, navGroups } from './nav.ts';

export function AdminSidebar({ current }: { current: NavItem }) {
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b px-4 group-data-[collapsible=icon]:px-0">
        <p className="truncate font-bold text-lg tracking-tight group-data-[collapsible=icon]:text-center group-data-[collapsible=icon]:text-sm">
          O & O
        </p>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Admin sections">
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
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
