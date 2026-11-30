import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';
import { StaffNavigation } from '@/components/staff-navigation';
import { requireActiveStaff } from '@/lib/supabase/auth';

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { staff } = await requireActiveStaff();

  return <div className="shell">
    <aside className="sidebar">
      <Link className="brand" href="/">
        <span className="brandmark" aria-hidden="true">C</span>
        <span>Complyete<small>ESE staff workspace</small></span>
      </Link>
      <StaffNavigation/>
      <div className="sidebar-foot">ESE workspace<br/>Staff access only</div>
    </aside>
    <div className="main">
      <header className="topbar">
        <div><div className="eyebrow">ESE workspace</div><strong>Project operations</strong></div>
        <div className="topbar-account">
          <span>{staff.display_name}</span>
          <form action={logoutAction}><button className="button secondary">Sign out</button></form>
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
  </div>;
}
