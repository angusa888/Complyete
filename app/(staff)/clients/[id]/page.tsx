import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Pencil, Phone, Plus } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { archiveClientAction, createCallAction, createProjectAction, restoreClientAction, updateClientAction } from '@/app/actions/records';
import { PageHeader } from '@/components/page-header';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu } from '@/components/more-menu';
import { AddTaskDialog } from '@/components/add-task-dialog';
import { CallFields } from '@/components/call-fields';
import { CallItem } from '@/components/call-item';
import { ClientFields } from '@/components/client-fields';
import { ProjectFields } from '@/components/project-fields';
import { Section } from '@/components/section';
import { TaskRow } from '@/components/task-row';
import { ErrorNotice } from '@/components/error-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { callOptions } from '@/lib/call-options';
import { projectLabel, projectNumber } from '@/lib/format';

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getWorkspaceData({ sections: ['clients', 'projects', 'calls', 'callUpdates', 'tasks', 'taskStaff', 'staff'] });
  if (data.error) return <ErrorNotice error={data.error} />;
  const client = data.clients.find((row) => String(row.id) === id);
  if (!client) notFound();

  const projects = data.projects.filter((project) => project.client_id === client.id);
  const calls = data.calls.filter((call) => call.client_id === client.id && !call.deleted_at);
  const staffNames = Object.fromEntries(data.staff.map((member) => [member.id, member.display_name]));
  const staff = data.staff.filter((member) => member.is_active).map((member) => ({ value: member.id, label: member.display_name }));
  const openProjects = projects.filter((project) => !project.archived_at);
  // Open work across all of this client's projects, soonest first.
  const tasks = data.tasks
    .filter((task) => !task.archived_at && task.status !== 'Completed' && openProjects.some((project) => project.id === task.project_id))
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
  const details: [string, React.ReactNode][] = [
    ['Phone', client.phone && <a href={`tel:${client.phone}`} className="hover:underline">{client.phone}</a>],
    ['Cell phone', client.cell_phone && <a href={`tel:${client.cell_phone}`} className="hover:underline">{client.cell_phone}</a>],
    ['Email', client.email && <a href={`mailto:${client.email}`} className="break-all hover:underline">{client.email}</a>],
    ['Billing address', client.billing_address],
    ['Client number', client.office_client_number],
    ['How they found us', client.referral_source],
    ['Notes', client.contact_notes],
  ];

  return (
    <>
      <PageHeader
        back={{ href: '/clients', label: 'Clients' }}
        title={client.name}
        description={client.company}
        actions={
          <>
            {client.archived_at && <Badge variant="secondary">Archived</Badge>}
            <FormDialog trigger={<Button variant="outline"><Pencil />Edit</Button>} title="Edit client" action={updateClientAction}>
              <input type="hidden" name="id" value={client.id} />
              <ClientFields client={client} />
            </FormDialog>
            <MoreMenu
              items={[
                client.archived_at
                  ? { label: 'Restore client', action: restoreClientAction, fields: { id: String(client.id) } }
                  : {
                      label: 'Archive client',
                      action: archiveClientAction,
                      fields: { id: String(client.id) },
                      confirm: 'It leaves the client list. Its projects and calls stay as they are, and you can restore it from the Archived tab.',
                      danger: true,
                    },
              ]}
            />
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Section title="Contact">
          <dl className="grid gap-3 p-4 text-sm">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="whitespace-pre-line">{value || <span className="text-muted-foreground">—</span>}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <div className="grid grid-cols-1 gap-6">
          <Section
            title="Projects"
            count={projects.length}
            actions={!client.archived_at && (
              <FormDialog trigger={<Button variant="outline" size="sm"><Plus />New project</Button>} title="New project" action={createProjectAction} label="Create project">
                <ProjectFields
                  clients={[{ value: String(client.id), label: client.name }]}
                  clientId={String(client.id)}
                  staff={staff}
                />
              </FormDialog>
            )}
          >
            {projects.length ? (
              <ul className="divide-y">
                {projects.map((project) => (
                  <li key={project.id}>
                    <Link href={`/projects/${project.id}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted/50">
                      <span className="w-28 shrink-0 text-muted-foreground">{projectNumber(project) || '—'}</span>
                      <div className="min-w-0 flex-1">
                        <div className="font-medium">{project.title}</div>
                        {project.property_address && project.property_address !== project.title && <div className="truncate text-xs text-muted-foreground">{project.property_address}</div>}
                      </div>
                      {project.archived_at ? <Badge variant="outline">Archived</Badge> : <Badge variant="secondary">{project.status}</Badge>}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">No projects yet.</p>
            )}
          </Section>

          <Section
            title="Open tasks"
            count={tasks.length}
            actions={openProjects.length > 0 && (
              <AddTaskDialog staff={staff} projects={openProjects.map((project) => ({ value: project.id, label: projectLabel(project) }))} />
            )}
          >
            {tasks.length ? (
              <ul className="divide-y">
                {tasks.map((task) => {
                  const project = openProjects.find((row) => row.id === task.project_id)!;
                  return (
                    <TaskRow
                      key={task.id}
                      task={task}
                      staff={staff}
                      assigned={data.taskStaff.filter((link) => link.task_id === task.id).map((link) => link.staff_id)}
                      project={{ id: project.id, title: projectNumber(project) || project.title }}
                    />
                  );
                })}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">{openProjects.length ? 'Nothing open for this client.' : 'Tasks belong to a project. Add a project first.'}</p>
            )}
          </Section>

          <Section
            title="Calls"
            count={calls.length}
            actions={!client.archived_at && (
              <FormDialog trigger={<Button variant="outline" size="sm"><Phone />Log call</Button>} title="Log a call" action={createCallAction} label="Save call">
                <CallFields {...callOptions([client], projects)} clientId={String(client.id)} />
              </FormDialog>
            )}
          >
            {calls.length ? (
              <ul className="divide-y">
                {calls.map((call) => (
                  <CallItem
                    key={call.id}
                    call={call}
                    updates={data.callUpdates.filter((update) => update.call_log_id === call.id)}
                    client={client}
                    project={projects.find((project) => project.id === call.project_id)}
                    staffNames={staffNames}
                  />
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">No calls logged.</p>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
