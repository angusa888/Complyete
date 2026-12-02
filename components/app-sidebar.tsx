'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckSquare, FileText, Folder, House, Layers, LogOut, Phone, User, UserCog, Users, type LucideIcon } from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';
import { cn } from '@/lib/utils';

type NavItem = { href: string; label: string; icon: LucideIcon };

const mainLinks: NavItem[] = [
  { href: '/', label: 'Home', icon: House },
  { href: '/clients', label: 'Clients', icon: Users },
  { href: '/projects', label: 'Projects', icon: Folder },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/calls', label: 'Calls', icon: Phone },
  { href: '/documents', label: 'Documents', icon: FileText },
];

const settingsLinks = (isAdmin: boolean): NavItem[] => [
  { href: '/presets', label: 'Presets', icon: Layers },
  ...(isAdmin ? [{ href: '/team', label: 'Team', icon: UserCog }] : []),
  { href: '/account', label: 'Account', icon: User },
];

function NavLink({ href, label, icon: Icon }: NavItem) {
  const pathname = usePathname() ?? '/';
  const active = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex shrink-0 items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium text-foreground/80 hover:bg-black/5',
        active && 'bg-background text-primary shadow-xs ring-1 ring-border hover:bg-background',
      )}
    >
      <Icon className="size-4" />
      {label}
    </Link>
  );
}

export function AppSidebar({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const settings = settingsLinks(isAdmin);
  const phoneNav = useRef<HTMLElement>(null);
  // On phones the links scroll sideways, so bring the current page's link into view.
  useEffect(() => {
    const nav = phoneNav.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && link) nav.scrollLeft += link.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - link.offsetWidth) / 2;
  }, [pathname]);

  return (
    <>
      {/* Phones and narrow windows: one scrolling row of links, pinned to the top */}
      <nav ref={phoneNav} className="sticky top-0 z-40 flex gap-1 overflow-x-auto border-b bg-sidebar p-2 md:hidden" aria-label="Main">
        {[...mainLinks, ...settings].map((link) => <NavLink key={link.href} {...link} />)}
        <form action={logoutAction} className="shrink-0">
          <button className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium text-foreground/80 hover:bg-black/5">
            <LogOut className="size-4" />
            Sign out
          </button>
        </form>
      </nav>

      {/* Desktop: fixed sidebar, only the page scrolls */}
      <aside className="sticky top-0 hidden h-svh w-56 shrink-0 flex-col gap-4 border-r bg-sidebar p-3 md:flex">
        <Link href="/" className="flex items-center gap-2 px-2 py-1 font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground">ESE</span>
          Complyete
        </Link>
        <nav className="grid grid-cols-1 gap-0.5" aria-label="Main">
          {mainLinks.map((link) => <NavLink key={link.href} {...link} />)}
        </nav>
        <div className="mt-auto grid grid-cols-1 gap-0.5">
          <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">Settings</p>
          {settings.map((link) => <NavLink key={link.href} {...link} />)}
          <form action={logoutAction} className="mt-2 flex items-center gap-2 border-t px-2 pt-3">
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
            <button className="rounded-md p-1 text-muted-foreground hover:bg-black/5 hover:text-foreground" aria-label="Sign out" title="Sign out">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
