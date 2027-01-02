import scripts from 'virtual:userscripts';
import { BookOpen, CircleAlert, CodeXml, LayoutGrid } from 'lucide-react';
import type * as React from 'react';
import { Link, useLocation } from 'react-router';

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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { HOME, pageAt, SETUP } from '@/lib/page';
import { href, pagePath, REPO } from '@/lib/site';

export function AppSidebar() {
  const { setOpenMobile } = useSidebar();
  const current = pageAt(useLocation().pathname);
  const close = () => setOpenMobile(false);
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/" onClick={close}>
                <img
                  src={href('favicon.svg')}
                  alt=""
                  width={32}
                  height={32}
                  className="size-8 shrink-0"
                />
                <span className="grid leading-tight">
                  <span className="truncate font-medium">userscripts</span>
                  <span className="truncate text-xs text-muted-foreground">
                    For Safari on iPhone
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={current === HOME}
                  tooltip="Scripts"
                >
                  <Link to="/" onClick={close}>
                    <LayoutGrid />
                    <span>Scripts</span>
                  </Link>
                </SidebarMenuButton>
                <SidebarMenuSub>
                  {scripts.map((script) => (
                    <SidebarMenuSubItem key={script.slug}>
                      <SidebarMenuSubButton
                        asChild
                        isActive={current.path === pagePath(script)}
                      >
                        <Link to={`/${pagePath(script)}`} onClick={close}>
                          <span>{script.name}</span>
                        </Link>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  ))}
                </SidebarMenuSub>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={current === SETUP}
                  tooltip="Set up"
                >
                  <Link to="/setup" onClick={close}>
                    <BookOpen />
                    <span>Set up</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <SidebarGroupLabel>On GitHub</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <OutsideLink href={REPO} icon={<CodeXml />}>
                Repository
              </OutsideLink>
              <OutsideLink href={`${REPO}/issues`} icon={<CircleAlert />}>
                Report a problem
              </OutsideLink>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="pb-[env(safe-area-inset-bottom)]" />
      <SidebarRail />
    </Sidebar>
  );
}

function OutsideLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: string;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild tooltip={children}>
        <a href={href}>
          {icon}
          <span>{children}</span>
        </a>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
