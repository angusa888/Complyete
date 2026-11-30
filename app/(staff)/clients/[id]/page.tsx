import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Pencil, Plus } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { archiveClientAction, createProjectAction, restoreClientAction, updateClientAction } from '@/app/actions/records';
import { PageHeader } from '@/components/page-header';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu } from '@/components/more-menu';
import { ClientFields } from '@/components/client-fields';
import { ProjectFields } from '@/components/project-fields';
import { Section } from '@/components/section';
import { ErrorNotice } from '@/components/error-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getWorkspaceData({ sections: ['clients', 'projects', 'calls', 'staff'] });
  if (data.error) return <ErrorNotice error={data.error} />;
  const client = data.clients.find((row) => String(row.id) === id);
  if (!client) notFound();

  const projects = data.projects.filter((project) => project.client_id === client.id);
  const calls = data.calls.filter((call) => call.client_id === client.id && !call.deleted_at);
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
                  staff={data.staff.filter((member) => member.is_active).map((member) => ({ value: member.id, label: member.display_name }))}
                />
              </FormDialog>
            )}
          >
            {projects.length ? (
              <ul className="divide-y">
                {projects.map((project) => (
                  <li key={project.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="w-28 shrink-0 text-muted-foreground">
                      {[project.office_prefix, project.project_number].filter(Boolean).join('') || '—'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/projects/${project.id}`} className="font-medium hover:underline">{project.title}</Link>
                      {project.property_address && <div className="truncate text-xs text-muted-foreground">{project.property_address}</div>}
                    </div>
                    {project.archived_at ? <Badge variant="outline">Archived</Badge> : <Badge variant="secondary">{project.status}</Badge>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">No projects yet.</p>
            )}
          </Section>

          <Section title="Calls" count={calls.length}>
            {calls.length ? (
              <ul className="divide-y">
                {calls.map((call) => (
                  <li key={call.id} className="grid gap-0.5 px-4 py-3 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="font-medium">{call.caller_name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{formatDate(call.called_at)}</span>
                    </div>
                    <p className="line-clamp-2 text-muted-foreground">{call.summary}</p>
                  </li>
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
