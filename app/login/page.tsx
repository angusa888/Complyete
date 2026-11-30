import { redirect } from 'next/navigation';
import { loginAction, resetPasswordAction } from '@/app/actions/auth';
import { ActionForm, Field } from '@/components/action-form';
import { FormDialog } from '@/components/form-dialog';
import { getActiveStaff } from '@/lib/supabase/auth';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export default async function LoginPage() {
  if (await getActiveStaff()) redirect('/');
  const configured = await getSupabaseServerClient();
  return (
    <main className="grid min-h-svh place-items-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2 text-lg font-semibold">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground">ESE</span>
          Complyete
        </div>
        <section className="rounded-xl border bg-background p-6 shadow-sm">
          <h1 className="text-xl font-semibold">Sign in</h1>
          <p className="mb-5 text-sm text-muted-foreground">East-SouthEast staff workspace</p>
          {configured ? (
            <>
              <ActionForm action={loginAction} label="Sign in" requireChange={false} block>
                <Field name="email" label="Email" type="email" wide autoComplete="username" />
                <Field name="password" label="Password" type="password" wide autoComplete="current-password" />
              </ActionForm>
              <div className="mt-4 text-center">
                <FormDialog
                  trigger={<button type="button" className="text-sm text-primary hover:underline">Forgot your password?</button>}
                  title="Reset your password"
                  description="We’ll email you a link to set a new one."
                  action={resetPasswordAction}
                  label="Send reset link"
                >
                  <Field name="email" label="Email" type="email" required wide />
                </FormDialog>
              </div>
            </>
          ) : (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
              Sign-in isn’t set up yet: the workspace needs its Supabase settings. Ask your administrator.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
