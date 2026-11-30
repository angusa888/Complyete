import { Plus } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { createProjectAction } from '@/app/actions/records';
import { PageHeader } from '@/components/page-header';
import { FormDialog } from '@/components/form-dialog';
import { ProjectFields } from '@/components/project-fields';
import { ErrorNotice } from '@/components/error-notice';
import { Button } from '@/components/ui/button';
import { ProjectsTable } from './projects-table';

export default async function ProjectsPage() {
  const data = await getWorkspaceData({ sections: ['projects', 'clients', 'staff'] });
  const clientNames = new Map(data.clients.map((client) => [client.id, client.name]));
  const rows = data.projects.map((project) => ({
    id: project.id,
    number: [project.office_prefix, project.project_number].filter(Boolean).join(''),
    title: project.title,
    address: project.property_address,
    clientId: project.client_id,
    clientName: project.client_id ? clientNames.get(project.client_id) ?? null : null,
    stage: project.status,
    services: project.services,
    archived: !!project.archived_at,
  }));

  return (
    <>
      <PageHeader
        title="Projects"
        description="Every job, from first call to filed plan."
        actions={
          <FormDialog trigger={<Button><Plus />New project</Button>} title="New project" action={createProjectAction} label="Create project">
            <ProjectFields
              clients={data.clients.filter((client) => !client.archived_at).map((client) => ({ value: String(client.id), label: client.name }))}
              staff={data.staff.filter((member) => member.is_active).map((member) => ({ value: member.id, label: member.display_name }))}
            />
          </FormDialog>
        }
      />
      <ErrorNotice error={data.error} />
      <ProjectsTable projects={rows} />
    </>
  );
}
