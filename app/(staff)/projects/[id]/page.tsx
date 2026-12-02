import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Pencil } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { archiveProjectAction, completeProjectAction, restoreProjectAction, updateProjectAction } from '@/app/actions/records';
import { PageHeader } from '@/components/page-header';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu, type MenuItem } from '@/components/more-menu';
import { ProjectFields } from '@/components/project-fields';
import { Section } from '@/components/section';
import { StageMenu } from '@/components/stage-menu';
import { ErrorNotice } from '@/components/error-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDay } from '@/lib/format';
import { DeadlinesTab } from './deadlines-tab';
import { DocumentsTab } from './documents-tab';
import { ApplyPresetDialog } from './apply-preset-dialog';
import { IntakeTab, intakeFields } from './intake-tab';
import { TasksTab } from './tasks-tab';

// Underlined page tabs, rather than the kit's default pill switcher.
const listClass = 'h-auto w-full justify-start gap-2 overflow-x-auto rounded-none border-b bg-transparent p-0';
const triggerClass = 'flex-none rounded-none border-0 border-b-2 border-transparent px-2 pb-2.5 text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none';

export default async function ProjectPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await getWorkspaceData({ projectId: id });
  if (data.error) return <ErrorNotice error={data.error} />;
  const project = data.projects.find((row) => row.id === id);
  if (!project) notFound();

  const tasks = data.tasks.filter((task) => task.project_id === id && !task.archived_at);
  const documents = data.documents.filter((doc) => doc.project_id === id);
  const deadlines = data.deadlines.filter((deadline) => deadline.project_id === id && !deadline.archived_at);
  const client = data.clients.find((row) => row.id === project.client_id);
  const staff = data.staff.filter((member) => member.is_active).map((member) => ({ value: member.id, label: member.display_name }));
  const assigned = data.projectStaff.filter((row) => row.project_id === id).map((row) => row.staff_id);
  const number = [project.office_prefix, project.project_number].filter(Boolean).join('');
  const canAdd = !project.archived_at;

  const menu: MenuItem[] = [
    ...(project.status === 'Completed' ? [] : [{
      label: 'Complete project',
      action: completeProjectAction,
      fields: { id },
      confirm: 'This checks that required intake, tasks, signed documents and deadline paperwork are done first.',
    }]),
    project.archived_at
      ? { label: 'Restore project', action: restoreProjectAction, fields: { id } }
      : { label: 'Archive project', action: archiveProjectAction, fields: { id }, confirm: 'It leaves the project list. You can restore it from the Archived tab.', danger: true },
  ];
  const details: [string, React.ReactNode][] = [
    ['Client', client && <Link href={`/clients/${client.id}`} className="hover:underline">{client.name}</Link>],
    ['Timeframe', project.timeframe],
    ['Assigned to', staff.filter((member) => assigned.includes(member.value)).map((member) => member.label).join(', ')],
    ['First contact', formatDay(project.first_contact_date)],
    ['Proposal sent', formatDay(project.proposal_sent_date)],
    ['Proposal accepted', formatDay(project.proposal_accepted_date)],
    ['Date filed', formatDay(project.filed_date)],
  ];
  const openTasks = tasks.filter((task) => task.status !== 'Completed').length;
  const openDeadlines = deadlines.filter((deadline) => !deadline.satisfied_at).length;
  // Presets that asked intake questions get a tab for the answers. Most presets ask none.
  const intake = data.presetApplications.filter((application) => application.project_id === id && intakeFields(application).length > 0);
  const tabNames = ['overview', 'tasks', 'documents', 'deadlines', ...(intake.length ? ['intake'] : [])];

  return (
    <>
      <PageHeader
        back={{ href: '/projects', label: 'Projects' }}
        title={project.title}
        description={[number, project.property_address !== project.title && project.property_address].filter(Boolean).join(' · ')}
        actions={
          <>
            {project.archived_at && <Badge variant="secondary">Archived</Badge>}
            {project.status === 'Completed' ? <Badge>Completed</Badge> : <StageMenu projectId={id} stage={project.status} />}
            <FormDialog trigger={<Button variant="outline"><Pencil />Edit</Button>} title="Edit project" action={updateProjectAction}>
              <input type="hidden" name="id" value={id} />
              <ProjectFields project={project} staff={staff} assigned={assigned} />
            </FormDialog>
            <MoreMenu items={menu} />
          </>
        }
      />

      <Tabs defaultValue={tab && tabNames.includes(tab) ? tab : 'overview'} className="gap-6">
        <TabsList className={listClass}>
          <TabsTrigger value="overview" className={triggerClass}>Overview</TabsTrigger>
          <TabsTrigger value="tasks" className={triggerClass}>Tasks{openTasks > 0 && <span className="text-xs text-muted-foreground">{openTasks}</span>}</TabsTrigger>
          <TabsTrigger value="documents" className={triggerClass}>Documents{documents.length > 0 && <span className="text-xs text-muted-foreground">{documents.length}</span>}</TabsTrigger>
          <TabsTrigger value="deadlines" className={triggerClass}>Deadlines{openDeadlines > 0 && <span className="text-xs text-muted-foreground">{openDeadlines}</span>}</TabsTrigger>
          {intake.length > 0 && <TabsTrigger value="intake" className={triggerClass}>Intake</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview">
          <Section title="Overview">
            <div className="grid gap-6 p-4 md:grid-cols-2">
              <dl className="grid content-start gap-3 text-sm sm:grid-cols-2">
                {details.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd>{value || <span className="text-muted-foreground">—</span>}</dd>
                  </div>
                ))}
              </dl>
              <div className="grid content-start gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Services</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {project.services.length
                      ? project.services.map((service) => <Badge key={service} variant="outline">{service}</Badge>)
                      : <span className="text-muted-foreground">—</span>}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Details</p>
                  <p className="whitespace-pre-line">{project.details || <span className="text-muted-foreground">—</span>}</p>
                </div>
                {project.notes && (
                  <div>
                    <p className="text-xs text-muted-foreground">Notes</p>
                    <p className="whitespace-pre-line">{project.notes}</p>
                  </div>
                )}
                {project.historical_completed_unverified && (
                  <p className="text-xs text-muted-foreground">Imported as completed. The paperwork was never checked in this app.</p>
                )}
              </div>
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="tasks">
          <TasksTab projectId={id} tasks={tasks} staff={staff} taskStaff={data.taskStaff} canAdd={canAdd} presetButton={<ApplyPresetDialog projectId={id} data={data} />} />
        </TabsContent>

        <TabsContent value="documents">
          <DocumentsTab
            projectId={id}
            documents={documents}
            versions={data.documentVersions.filter((version) => documents.some((doc) => doc.id === version.document_id))}
            requirements={data.requirements.filter((item) => item.project_id === id)}
            canUpload={canAdd}
          />
        </TabsContent>

        <TabsContent value="deadlines">
          <DeadlinesTab
            projectId={id}
            deadlines={deadlines}
            recipients={data.deadlineRecipients}
            deliveries={data.reminderDeliveries}
            staff={data.staff}
            canAdd={canAdd}
          />
        </TabsContent>

        {intake.length > 0 && (
          <TabsContent value="intake">
            <IntakeTab data={data} applied={intake} />
          </TabsContent>
        )}
      </Tabs>
    </>
  );
}
