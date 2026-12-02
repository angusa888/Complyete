import { Phone } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { createCallAction } from '@/app/actions/records';
import { CallFields } from '@/components/call-fields';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/page-header';
import { ErrorNotice } from '@/components/error-notice';
import { Button } from '@/components/ui/button';
import { callOptions } from '@/lib/call-options';
import { CallsList } from './calls-list';

export default async function CallsPage() {
  const data = await getWorkspaceData({ sections: ['calls', 'callUpdates', 'clients', 'projects', 'staff'] });

  return (
    <>
      <PageHeader
        title="Calls"
        description="Every phone call, with notes added after."
        actions={
          <FormDialog trigger={<Button><Phone />Log call</Button>} title="Log a call" action={createCallAction} label="Save call">
            <CallFields {...callOptions(data.clients, data.projects)} />
          </FormDialog>
        }
      />
      <ErrorNotice error={data.error} />
      <CallsList
        calls={data.calls}
        updates={data.callUpdates}
        clients={data.clients.map(({ id, name }) => ({ id, name }))}
        projects={data.projects.map(({ id, title }) => ({ id, title }))}
        staffNames={Object.fromEntries(data.staff.map((member) => [member.id, member.display_name]))}
      />
    </>
  );
}
