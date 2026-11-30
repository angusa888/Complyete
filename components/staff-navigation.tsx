'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  ['/', 'Overview'],
  ['/clients', 'Clients'],
  ['/projects', 'Projects'],
  ['/tasks', 'Tasks'],
  ['/documents', 'Documents'],
  ['/calls', 'Call log'],
  ['/presets', 'Presets'],
  ['/account', 'Account'],
];

export function StaffNavigation() {
  const pathname = usePathname();

  return <nav className="nav" aria-label="Main navigation">
    <div className="nav-label">Workspace</div>
    {links.map(([href, label]) => {
      const current = pathname === href;
      const inSection = current || (href !== '/' && pathname?.startsWith(`${href}/`));
      return <Link key={href} href={href} aria-current={current ? 'page' : undefined} className={inSection ? 'nav-active' : undefined}>
        {label}
      </Link>;
    })}
  </nav>;
}
