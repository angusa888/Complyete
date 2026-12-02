import { Plus } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { createClientAction } from '@/app/actions/records';
import { PageHeader } from '@/components/page-header';
import { FormDialog } from '@/components/form-dialog';
import { ClientFields } from '@/components/client-fields';
import { ErrorNotice } from '@/components/error-notice';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { ClientsTable } from './clients-table';

export default async function ClientsPage() {
  const data = await getWorkspaceData({ sections: ['clients', 'projects', 'calls'] });
  const rows = data.clients.map((client) => {
    // Calls come newest first, so the first match is the latest.
    const lastCall = data.calls.find((call) => call.client_id === client.id && !call.deleted_at);
    return {
      id: client.id,
      name: client.name,
      company: client.company,
      phone: client.phone || client.cell_phone,
      email: client.email,
      clientNumber: client.office_client_number,
      projects: data.projects.filter((project) => project.client_id === client.id && !project.archived_at).length,
      lastCall: lastCall ? formatDate(lastCall.called_at) : null,
      lastCallAt: lastCall?.called_at ?? null,
      archived: !!client.archived_at,
    };
  });

  return (
    <>
      <PageHeader
        title="Clients"
        description="Everyone ESE works for, people and companies."
        actions={
          <FormDialog
            trigger={<Button><Plus />New client</Button>}
            title="New client"
            description="A person or a company. You can add projects after."
            action={createClientAction}
            label="Create client"
          >
            <ClientFields />
          </FormDialog>
        }
      />
      <ErrorNotice error={data.error} />
      <ClientsTable clients={rows} />
    </>
  );
}
