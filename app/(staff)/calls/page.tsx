import { Phone, Search } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { createCallAction } from '@/app/actions/records';
import { CallFields } from '@/components/call-fields';
import { CallItem } from '@/components/call-item';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { ErrorNotice } from '@/components/error-notice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { callOptions } from '@/lib/call-options';

export default async function CallsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const data = await getWorkspaceData({ sections: ['calls', 'callUpdates', 'clients', 'projects', 'staff'] });
  const clients = new Map(data.clients.map((client) => [client.id, client]));
  const projects = new Map(data.projects.map((project) => [project.id, project]));
  const staffNames = Object.fromEntries(data.staff.map((member) => [member.id, member.display_name]));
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
            <CallFields {...callOptions(data.clients, data.projects)} />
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
            {calls.map((call) => (
              <CallItem
                key={call.id}
                call={call}
                updates={data.callUpdates.filter((update) => update.call_log_id === call.id)}
                client={call.client_id ? clients.get(call.client_id) : undefined}
                project={call.project_id ? projects.get(call.project_id) : undefined}
                staffNames={staffNames}
              />
            ))}
          </ul>
        ) : (
          <p className="p-4 text-sm text-muted-foreground">{words.length ? 'No calls match your search.' : 'No calls logged yet.'}</p>
        )}
      </Section>
    </>
  );
}
