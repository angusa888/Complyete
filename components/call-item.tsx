import Link from 'next/link';
import { addCallUpdateAction, deleteCallAction, deleteCallUpdateAction } from '@/app/actions/records';
import { ActionForm, Field } from '@/components/action-form';
import { MoreMenu } from '@/components/more-menu';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { Tables } from '@/lib/database.types';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

// One call in a list: caller, when, what it was about. Click it to read the whole call and add notes.
// Used on Calls, Home and the client page, so a call looks and opens the same everywhere.
export function CallItem({ call, updates, client, project, staffNames }: {
  call: Tables<'call_logs'>;
  updates: Tables<'call_updates'>[];
  client?: Pick<Tables<'clients'>, 'id' | 'name'>;
  project?: Pick<Tables<'projects'>, 'id' | 'title'>;
  staffNames: Record<string, string>;
}) {
  const name = (staffId: string | null) => (staffId && staffNames[staffId]) || 'Staff';
  // What the call was about, plus the client when someone else called for them.
  const regarding = call.regarding ?? project?.title;
  const about = [regarding && `Re: ${regarding}`, client && client.name !== call.caller_name && client.name].filter(Boolean).join(' · ');

  return (
    <li>
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className={cn('grid w-full gap-0.5 px-4 py-3 text-left text-sm hover:bg-muted/50', call.deleted_at && 'opacity-60')}>
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-medium">{call.caller_name}{call.deleted_at && <Badge variant="secondary" className="ml-2">Deleted</Badge>}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(call.called_at)}</span>
            </span>
            {about && <span className="text-xs text-muted-foreground">{about}</span>}
            <span className="line-clamp-2 text-muted-foreground">{call.summary}</span>
            {updates.length > 0 && <span className="text-xs text-primary">{updates.length} {updates.length === 1 ? 'note' : 'notes'}</span>}
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
          <div className="flex items-start gap-2 pr-8">
            <DialogHeader className="min-w-0 flex-1">
              <DialogTitle>{call.caller_name}</DialogTitle>
              <DialogDescription>
                {formatDateTime(call.called_at)} · logged by {name(call.recorded_by)}
                {call.deleted_at && ` · deleted ${formatDateTime(call.deleted_at)} by ${name(call.deleted_by)}`}
              </DialogDescription>
            </DialogHeader>
            {!call.deleted_at && (
              <MoreMenu items={[{ label: 'Delete call', action: deleteCallAction, fields: { id: call.id }, confirm: 'The conversation and its notes stay on record, marked as deleted.', danger: true }]} />
            )}
          </div>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {([
              ['Phone', call.phone && <a href={`tel:${call.phone}`} className="hover:underline">{call.phone}</a>],
              ['Email', call.email && <a href={`mailto:${call.email}`} className="break-all hover:underline">{call.email}</a>],
              ['Regarding', call.regarding],
              ['Client', client && <Link href={`/clients/${client.id}`} className="hover:underline">{client.name}</Link>],
              ['Project', project && <Link href={`/projects/${project.id}`} className="hover:underline">{project.title}</Link>],
            ] as [string, React.ReactNode][]).filter(([, value]) => value).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm whitespace-pre-line">{call.summary}</p>

          {updates.length > 0 && (
            <ul className="grid gap-2 border-t pt-3">
              {updates.map((update) => (
                <li key={update.id} className={cn('flex items-start gap-2 text-sm', update.deleted_at && 'opacity-60')}>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(update.created_at)} · {name(update.author_id)}
                      {update.deleted_at && ` · deleted by ${name(update.deleted_by)}`}
                    </p>
                    <p className="whitespace-pre-line">{update.body}</p>
                  </div>
                  {!update.deleted_at && !call.deleted_at && (
                    <MoreMenu items={[{ label: 'Delete note', action: deleteCallUpdateAction, fields: { id: update.id }, confirm: 'The text stays on record, marked as deleted.', danger: true }]} />
                  )}
                </li>
              ))}
            </ul>
          )}

          {!call.deleted_at && (
            <div className="border-t pt-3">
              <ActionForm action={addCallUpdateAction} label="Add note">
                <input type="hidden" name="call_log_id" value={call.id} />
                <Field name="body" label="Add a note" type="textarea" required hint="Anything that happened after the call, like “Called back, left a message.” It’s saved with your name and the time." />
              </ActionForm>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </li>
  );
}
