import Link from 'next/link';
import { Phone, Search } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { addCallUpdateAction, createCallAction, deleteCallAction, deleteCallUpdateAction } from '@/app/actions/records';
import { ActionForm, Field } from '@/components/action-form';
import { CallFields } from '@/components/call-fields';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu } from '@/components/more-menu';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { ErrorNotice } from '@/components/error-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

export default async function CallsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const data = await getWorkspaceData({ sections: ['calls', 'callUpdates', 'clients', 'projects', 'staff'] });
  const clients = new Map(data.clients.map((client) => [client.id, client]));
  const projects = new Map(data.projects.map((project) => [project.id, project]));
  const name = (staffId: string | null) => data.staff.find((member) => member.id === staffId)?.display_name ?? 'Staff';
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const calls = data.calls.filter((call) => {
    const text = [call.caller_name, call.phone, call.email, call.regarding, call.summary,
      call.client_id && clients.get(call.client_id)?.name, call.project_id && projects.get(call.project_id)?.title].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <>
      <PageHeader
        title="Calls"
        description="Every phone call, with its follow-ups."
        actions={
          <FormDialog trigger={<Button><Phone />Log call</Button>} title="Log a call" action={createCallAction} label="Save call">
            <CallFields
              clients={data.clients.filter((client) => !client.archived_at).map((client) => ({ value: String(client.id), label: client.name }))}
              projects={data.projects.filter((project) => !project.archived_at).map((project) => ({ value: project.id, label: [project.project_number, project.title].filter(Boolean).join(' · ') }))}
            />
          </FormDialog>
        }
      />
      <ErrorNotice error={data.error} />
      <form className="relative mb-4 max-w-xs">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" name="q" defaultValue={q} placeholder="Search calls, then press Enter" aria-label="Search calls" className="pl-8" />
      </form>

      <Section title={words.length ? 'Matching calls' : 'All calls'} count={calls.length}>
        {calls.length ? (
          <ul className="divide-y">
            {calls.map((call) => {
              const updates = data.callUpdates.filter((update) => update.call_log_id === call.id);
              const client = call.client_id ? clients.get(call.client_id) : undefined;
              const project = call.project_id ? projects.get(call.project_id) : undefined;
              // What the call was about, plus the client when someone else called for them.
              const regarding = call.regarding ?? project?.title;
              const about = [regarding && `Re: ${regarding}`, client && client.name !== call.caller_name && client.name].filter(Boolean).join(' · ');
              return (
                <li key={call.id}>
                  <Dialog>
                    <DialogTrigger asChild>
                      <button type="button" className={cn('grid w-full gap-0.5 px-4 py-3 text-left text-sm hover:bg-muted/50', call.deleted_at && 'opacity-60')}>
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="font-medium">{call.caller_name}{call.deleted_at && <Badge variant="secondary" className="ml-2">Deleted</Badge>}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(call.called_at)}</span>
                        </span>
                        {about && <span className="text-xs text-muted-foreground">{about}</span>}
                        <span className="line-clamp-2 text-muted-foreground">{call.summary}</span>
                        {updates.length > 0 && <span className="text-xs text-primary">{updates.length} {updates.length === 1 ? 'follow-up' : 'follow-ups'}</span>}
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
                          <MoreMenu items={[{ label: 'Delete call', action: deleteCallAction, fields: { id: call.id }, confirm: 'The conversation and its follow-ups stay on record, marked as deleted.', danger: true }]} />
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
                                <MoreMenu items={[{ label: 'Delete follow-up', action: deleteCallUpdateAction, fields: { id: update.id }, confirm: 'The text stays on record, marked as deleted.', danger: true }]} />
                              )}
                            </li>
                          ))}
                        </ul>
                      )}

                      {!call.deleted_at && (
                        <div className="border-t pt-3">
                          <ActionForm action={addCallUpdateAction} label="Add follow-up">
                            <input type="hidden" name="call_log_id" value={call.id} />
                            <Field name="body" label="Follow-up" type="textarea" required />
                          </ActionForm>
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="p-4 text-sm text-muted-foreground">{words.length ? 'No calls match your search.' : 'No calls logged yet.'}</p>
        )}
      </Section>
    </>
  );
}
