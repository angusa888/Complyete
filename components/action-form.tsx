'use client';

import { createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export type ActionState = { error?: string; success?: string; data?: unknown };
export type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

// The CSRF token from proxy.ts, put into every form by the root layout.
const CsrfContext = createContext('');

export function CsrfProvider({ token, children }: { token: string; children: React.ReactNode }) {
  return <CsrfContext.Provider value={token}>{children}</CsrfContext.Provider>;
}

// What the form currently holds, so we can tell whether anything changed.
function snapshot(form: HTMLFormElement) {
  return JSON.stringify([...new FormData(form)].map(([key, value]) => [key, typeof value === 'string' ? value : value.name]));
}

export function ActionForm({ action, children, label = 'Save', confirm, requireChange = true, block = false, onSuccess, onCancel, onDirtyChange }: {
  action: Action;
  children: React.ReactNode;
  label?: string;
  confirm?: string; // ask this before submitting
  requireChange?: boolean; // false where browsers fill the fields (sign-in), which a page can't always see
  block?: boolean; // full-width button, for the sign-in card
  onSuccess?: () => void;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void; // tells a dialog there's unsaved typing, so it doesn't close by accident
}) {
  const csrfToken = useContext(CsrfContext);
  const [state, formAction, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  const saved = useRef('');
  const [changed, setChanged] = useState(false);
  const [hasFields, setHasFields] = useState(false);
  const [hasRequired, setHasRequired] = useState(false);
  const [asking, setAsking] = useState(false);
  const confirmed = useRef(false);

  // Remember the starting values; forms with nothing to edit (just a button) are always enabled.
  useEffect(() => {
    if (!form.current) return;
    saved.current = snapshot(form.current);
    setHasFields(!!form.current.querySelector('input:not([type=hidden]), select, textarea'));
    setHasRequired(!!form.current.querySelector('[required]'));
  }, []);

  // After a save: show a toast, clear fields that add something new, treat the values as saved, and let the caller close a dialog.
  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      form.current?.reset();
      requestAnimationFrame(() => {
        if (form.current) saved.current = snapshot(form.current);
        setChanged(false);
      });
      onSuccess?.();
    }
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => onDirtyChange?.(changed), [changed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Wait a frame so fields that copy their value into a hidden input (intake answers) have updated.
  const check = () => requestAnimationFrame(() => form.current && setChanged(snapshot(form.current) !== saved.current));

  return (
    // Submitted by hand, not with action={...}: React resets an action form even when the save fails, which loses what was typed.
    // method="post" keeps a submit before the page has loaded (say, a password) out of the URL. onClick catches buttons that change a list.
    <form ref={form} method="post" onInput={check} onChange={check} onClick={check} className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !confirmed.current) { setAsking(true); return; }
        confirmed.current = false;
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}>
      <input type="hidden" name="csrf_token" value={csrfToken} />
      {hasFields && <div className="grid gap-4 sm:grid-cols-2">{children}</div>}
      {!hasFields && children}
      {state.error && <p className="text-sm text-destructive" role="alert">{state.error}</p>}
      {state.data != null && (
        <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">
          {typeof state.data === 'string' ? state.data : JSON.stringify(state.data, null, 2)}
        </pre>
      )}
      <div className="flex items-center gap-2">
        {hasRequired && !block && <span className="mr-auto text-xs text-muted-foreground"><span className="text-destructive">*</span> Required</span>}
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button className={cn(block && 'w-full')} disabled={pending || (requireChange && hasFields && !changed)}>{pending && <Loader2 className="animate-spin" />}{label}</Button>
      </div>
      {confirm && (
        <AlertDialog open={asking} onOpenChange={setAsking}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{label}?</AlertDialogTitle>
              <AlertDialogDescription>{confirm}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => { confirmed.current = true; form.current?.requestSubmit(); }}>{label}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </form>
  );
}

// Native dropdowns, sized and rounded to match the shadcn Input next to them.
export const selectClass = 'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 md:text-sm';

export function Field({ name, label, type = 'text', required = false, defaultValue, options, wide = false, hint, placeholder, pattern, autoComplete }: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  options?: { value: string; label: string }[];
  wide?: boolean;
  hint?: string;
  placeholder?: string;
  pattern?: string; // checked by the browser; say the format in the hint
  autoComplete?: string;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={cn('grid content-start gap-1.5', (wide || type === 'textarea') && 'sm:col-span-2')}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="-ml-1 text-destructive" aria-hidden="true">*</span>}
      </Label>
      {options ? (
        <select data-slot="native-select" id={id} name={name} defaultValue={defaultValue ?? ''} required={required} aria-describedby={hintId} className={selectClass}>
          {!defaultValue && <option value="">Select…</option>}
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <Textarea id={id} name={name} defaultValue={defaultValue} required={required} placeholder={placeholder} aria-describedby={hintId} />
      ) : (
        <Input id={id} name={name} type={type} defaultValue={defaultValue} required={required} placeholder={placeholder} pattern={pattern} title={pattern ? hint : undefined} autoComplete={autoComplete} aria-describedby={hintId} />
      )}
      {hint && <p id={hintId} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

// A set of checkboxes that submits every ticked value under one name.
export function CheckboxGroup({ name, label, options, defaultValue = [] }: {
  name: string;
  label: string;
  options: readonly string[] | { value: string; label: string }[];
  defaultValue?: string[];
}) {
  const items = options.map((option) => (typeof option === 'string' ? { value: option, label: option } : option));
  return (
    <fieldset className="sm:col-span-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
        {items.map((item) => (
          <label key={item.value} className="flex items-center gap-2 text-sm">
            <Checkbox name={name} value={item.value} defaultChecked={defaultValue.includes(item.value)} />
            {item.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// Fields people rarely fill, folded away. They still submit while closed.
export function MoreDetails({ summary, children }: { summary: string; children: React.ReactNode }) {
  return (
    <details className="group sm:col-span-2">
      <summary className="cursor-pointer text-sm font-medium text-primary">More details <span className="font-normal text-muted-foreground">{summary}</span></summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </details>
  );
}
