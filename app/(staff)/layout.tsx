import { AppSidebar } from '@/components/app-sidebar';
import { requireActiveStaff } from '@/lib/supabase/auth';

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { staff } = await requireActiveStaff();

  return (
    <div className="min-h-svh bg-background md:flex">
      <AppSidebar name={staff.display_name} isAdmin={staff.is_admin} />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}
