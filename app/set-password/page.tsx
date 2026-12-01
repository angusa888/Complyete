import Link from 'next/link';
import { setPasswordAction } from '@/app/actions/auth';
import { ActionForm, Field } from '@/components/action-form';

// Opened from the invite email. Nothing happens to the account until they submit a password.
export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const { token_hash: tokenHash, type } = await searchParams;
  const linkLooksRight = typeof tokenHash === 'string' && tokenHash.length > 0 && type === 'invite';
  return (
    <main className="grid min-h-svh place-items-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2 text-lg font-semibold">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground">ESE</span>
          Complyete
        </div>
        <section className="rounded-xl border bg-background p-6 shadow-sm">
          <h1 className="text-xl font-semibold">Set up your account</h1>
          <p className="mb-5 text-sm text-muted-foreground">Choose a password to finish joining the East-SouthEast staff workspace.</p>
          {linkLooksRight ? (
            <ActionForm action={setPasswordAction} label="Set password and sign in" block>
              <input type="hidden" name="token_hash" value={tokenHash} />
              <input type="hidden" name="type" value="invite" />
              <Field name="password" label="Password" type="password" required wide hint="At least 12 characters." autoComplete="new-password" />
              <Field name="confirmPassword" label="Type it again" type="password" required wide autoComplete="new-password" />
            </ActionForm>
          ) : (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
              This link is missing part of the address. Open it again from your invite email, or ask your administrator to send a new invite.
            </p>
          )}
          <p className="mt-4 text-center text-sm">
            <Link href="/login" className="text-primary hover:underline">Already set up? Sign in</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
