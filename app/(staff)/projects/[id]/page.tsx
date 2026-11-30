import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Pencil } from 'lucide-react';
import { getWorkspaceData } from '@/lib/features/workspace';
import { updateProjectAction, archiveProjectAction, restoreProjectAction, completeProjectAction, createTaskAction, updateTaskAction } from '@/app/actions/records';
import { applyPresetAction, updateIntakeAction } from '@/app/actions/presets';
import { saveDeadlineAction, verifyRequirementAction, reopenDeadlineAction, previewRemindersAction } from '@/app/actions/deadlines';
import { PageHeader } from '@/components/page-header';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu, type MenuItem } from '@/components/more-menu';
import { ProjectFields } from '@/components/project-fields';
import { Section } from '@/components/section';
import { StageMenu } from '@/components/stage-menu';
import { Card, Empty, ErrorNotice } from '@/components/ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ActionForm, Field } from '@/components/action-form';
import { formatDay } from '@/lib/format';
import { DocumentUpload, Download } from '@/components/document-upload';
import { IntakeAnswers, PresetSelection } from '@/components/preset-editor';

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getWorkspaceData({ projectId: id });
  if (d.error) return <ErrorNotice error={d.error} />;
  const p = d.projects.find((x) => x.id === id);
  if (!p) notFound();
  const tasks = d.tasks.filter((x) => x.project_id === id && !x.archived_at);
  const docs = d.documents.filter((x) => x.project_id === id);
  const deadlines = d.deadlines.filter((x) => x.project_id === id && !x.archived_at);
  const reqs = d.requirements.filter((x) => x.project_id === id);
  const apps = d.presetApplications.filter((x) => x.project_id === id);

  const client = d.clients.find((x) => x.id === p.client_id);
  const activeStaff = d.staff.filter((s) => s.is_active);
  const assigned = d.projectStaff.filter((x) => x.project_id === id).map((x) => x.staff_id);
  const number = [p.office_prefix, p.project_number].filter(Boolean).join('');
  const menu: MenuItem[] = [
    ...(p.status === 'Completed' ? [] : [{
      label: 'Complete project',
      action: completeProjectAction,
      fields: { id },
      confirm: 'This checks that required intake, tasks, signed documents and deadline paperwork are done first.',
    }]),
    p.archived_at
      ? { label: 'Restore project', action: restoreProjectAction, fields: { id } }
      : { label: 'Archive project', action: archiveProjectAction, fields: { id }, confirm: 'It leaves the project list. You can restore it from the Archived tab.', danger: true },
  ];
  const details: [string, React.ReactNode][] = [
    ['Client', client && <Link href={`/clients/${client.id}`} className="hover:underline">{client.name}</Link>],
    ['Timeframe', p.timeframe],
    ['Assigned to', activeStaff.filter((s) => assigned.includes(s.id)).map((s) => s.display_name).join(', ')],
    ['First contact', formatDay(p.first_contact_date)],
    ['Proposal sent', formatDay(p.proposal_sent_date)],
    ['Proposal accepted', formatDay(p.proposal_accepted_date)],
    ['Date filed', formatDay(p.filed_date)],
  ];

  return (
    <>
      <PageHeader
        back={{ href: '/projects', label: 'Projects' }}
        title={p.title}
        description={[number, p.property_address !== p.title && p.property_address].filter(Boolean).join(' · ')}
        actions={
          <>
            {p.archived_at && <Badge variant="secondary">Archived</Badge>}
            {p.status === 'Completed' ? <Badge>Completed</Badge> : <StageMenu projectId={id} stage={p.status} />}
            <FormDialog trigger={<Button variant="outline"><Pencil />Edit</Button>} title="Edit project" action={updateProjectAction}>
              <input type="hidden" name="id" value={id} />
              <ProjectFields
                project={p}
                staff={activeStaff.map((s) => ({ value: s.id, label: s.display_name }))}
                assigned={assigned}
              />
            </FormDialog>
            <MoreMenu items={menu} />
          </>
        }
      />

      <Section title="Overview">
        <div className="grid gap-6 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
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
                {p.services.length ? p.services.map((service) => <Badge key={service} variant="outline">{service}</Badge>) : <span className="text-muted-foreground">—</span>}
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Details</p>
              <p className="whitespace-pre-line">{p.details || <span className="text-muted-foreground">—</span>}</p>
            </div>
            {p.notes && (
              <div>
                <p className="text-xs text-muted-foreground">Notes</p>
                <p className="whitespace-pre-line">{p.notes}</p>
              </div>
            )}
            {p.historical_completed_unverified && <p className="text-xs text-muted-foreground">Imported as completed. The paperwork was never checked in this app.</p>}
          </div>
        </div>
      </Section>

      {/* Step 6 turns these into tabs. */}
      <div className="stack mt-6">
<Card title="Intake & presets" id="intake"><div className="split"><div>{apps.length?apps.map(a=><div className="details" key={a.id}><strong>{a.preset_type} preset · revision {a.source_revision}</strong><p className="muted">Applied {new Date(a.applied_at).toLocaleDateString()}</p><ActionForm action={updateIntakeAction} label="Save intake"><input type="hidden" name="application_id" value={a.id}/><IntakeAnswers fields={((a.definition_snapshot as {intake_fields?: never[]})?.intake_fields||[])} answers={(a.intake_answers||{}) as Record<string,unknown>}/></ActionForm></div>):<Empty>No preset applications yet.</Empty>}</div><div><h3>Apply a preset</h3><p className="muted">Copies the current definition into this project.</p><ActionForm action={applyPresetAction} label="Apply preset"><input type="hidden" name="project_id" value={id}/><PresetSelection presets={[...d.presetTasks.filter(x=>!x.archived_at).map(x=>({id:x.id,name:x.name,type:'task',fields:x.intake_fields as never})),...d.presetGroups.filter(x=>!x.archived_at).map(x=>({id:x.id,name:x.name,type:'group',fields:[...(x.intake_fields as never[]),...d.presetGroupItems.filter(i=>i.group_id===x.id).flatMap(i=>((d.presetTasks.find(t=>t.id===i.preset_task_id)?.intake_fields||[]) as {id:string}[]).map(f=>({...f,id:i.id+':'+f.id}))) ] as never}))]}/></ActionForm></div></div></Card><Card title="Tasks" id="tasks"><div className="split"><div>{tasks.length?tasks.map(t=><details className="details" key={t.id}><summary>{t.parent_task_id?'↳ ':''}{t.title} · {t.status}</summary><ActionForm action={updateTaskAction}><input type="hidden" name="id" value={t.id}/><Field name="title" label="Title" defaultValue={t.title} required/><Field name="description" label="Description" type="textarea" defaultValue={t.description||''}/><Field name="status" label="Status" defaultValue={t.status} options={['To do','In progress','Blocked','Awaiting paperwork','Completed'].map(x=>({value:x,label:x}))}/><Field name="category" label="Category" defaultValue={t.category} options={['fieldwork','paperwork','other'].map(x=>({value:x,label:x}))}/><Field name="due_date" label="Due date" type="date" defaultValue={t.due_date||''}/><label className="field">Assigned staff<input type="hidden" name="staff_ids_present" value="1"/><select name="staff_ids" multiple defaultValue={d.taskStaff.filter(x=>x.task_id===t.id).map(x=>x.staff_id)}>{d.staff.filter(s=>s.is_active).map(s=><option key={s.id} value={s.id}>{s.display_name}</option>)}</select></label></ActionForm></details>):<Empty>No tasks on this project.</Empty>}</div><div><h3>Add task</h3><ActionForm action={createTaskAction} label="Add task"><input type="hidden" name="project_id" value={id}/><Field name="title" label="Title" required/><Field name="category" label="Category" required options={['fieldwork','paperwork','other'].map(x=>({value:x,label:x}))}/><Field name="parent_task_id" label="Parent task (optional)" options={tasks.filter(x=>!x.parent_task_id).map(x=>({value:x.id,label:x.title}))}/><Field name="due_date" label="Due date" type="date"/><Field name="description" label="Description" type="textarea" wide/><label className="field wide">Assigned staff<input type="hidden" name="staff_ids_present" value="1"/><select name="staff_ids" multiple>{d.staff.filter(s=>s.is_active).map(s=><option key={s.id} value={s.id}>{s.display_name}</option>)}</select></label></ActionForm></div></div></Card><Card title="Documents & verification" id="documents"><div className="split"><div>{docs.length?docs.map(doc=><div className="details" key={doc.id}><strong>{doc.title}</strong> · {doc.category} {doc.archived_at?'(archived)':''}{d.documentVersions.filter(v=>v.document_id===doc.id).map(v=><p key={v.id}>{v.original_filename} · {v.upload_state} {v.upload_state==='available'&&<Download id={v.id}/>}</p>)}</div>):<Empty>No documents uploaded.</Empty>}<h3>Required evidence</h3>{reqs.map(r=><div className="details" key={r.id}><strong>{r.label}</strong> · {r.verified_at?'Verified':'Needs verification'}{!r.verified_at&&<ActionForm action={verifyRequirementAction} label="Attest and verify"><input type="hidden" name="requirement_id" value={r.id}/><Field name="document_version_id" label="Available document version" required options={d.documentVersions.filter(v=>v.upload_state==='available'&&docs.some(doc=>doc.id===v.document_id&&!doc.archived_at)).map(v=>({value:v.id,label:v.original_filename}))}/></ActionForm>}</div>)}</div><div><h3>Upload document</h3><DocumentUpload projectId={id} documents={docs.filter(doc=>!doc.archived_at).map(doc=>({id:doc.id,title:doc.title,category:doc.category,subtype:doc.subtype}))}/></div></div></Card><Card title="Deadlines & reminders" id="deadlines"><div className="split"><div>{deadlines.length?deadlines.map(x=><div className="details" key={x.id}><strong>{x.label}</strong> · <span className="badge">{x.due_date}</span><p className="muted">{x.kind} · {x.satisfied_at?'Satisfied':'Open'} · notice offsets {x.notice_offsets.join(', ')} days</p><details><summary>Edit deadline</summary><ActionForm action={saveDeadlineAction}><input type="hidden" name="id" value={x.id}/><input type="hidden" name="project_id" value={id}/><Field name="label" label="Label" defaultValue={x.label} required/><Field name="kind" label="Type" defaultValue={x.kind} options={[{value:'permit',label:'Permit'},{value:'final_sign_off',label:'Final sign-off'}]}/><Field name="due_date" label="Due date" type="date" defaultValue={x.due_date} required/><Field name="notice_offsets" label="Notice offsets (days, comma-separated)" defaultValue={x.notice_offsets.join(',')}/><label className="field wide">Recipients<input type="hidden" name="recipient_ids_present" value="1"/><select name="recipient_ids" multiple defaultValue={d.deadlineRecipients.filter(r=>r.deadline_id===x.id).map(r=>r.staff_id)}>{d.staff.filter(s=>s.is_active&&s.email).map(s=><option value={s.id} key={s.id}>{s.display_name} · {s.email}</option>)}</select></label></ActionForm></details>{x.satisfied_at&&<ActionForm action={reopenDeadlineAction} label="Reopen deadline"><input type="hidden" name="id" value={x.id}/></ActionForm>}<ActionForm action={previewRemindersAction} label="Preview reminders"><input type="hidden" name="id" value={x.id}/></ActionForm>{d.reminderDeliveries.filter(r=>r.deadline_id===x.id).map(r=><p key={r.id}><span className="badge">{r.state}</span> {r.recipient_email} · {r.stage} {r.last_error||''}</p>)}</div>):<Empty>No deadlines yet.</Empty>}</div><div><h3>Add deadline</h3><p className="muted">Reminders default to 30, 14 and 3 days before the due date, then daily overdue at 9 AM Eastern.</p><ActionForm action={saveDeadlineAction} label="Add deadline"><input type="hidden" name="project_id" value={id}/><Field name="label" label="Label" required/><Field name="kind" label="Type" required options={[{value:'permit',label:'Permit'},{value:'final_sign_off',label:'Final sign-off'}]}/><Field name="due_date" label="Due date" type="date" required/><Field name="notice_offsets" label="Notice offsets (days, comma-separated)" defaultValue="30,14,3"/><label className="field wide">Recipients<input type="hidden" name="recipient_ids_present" value="1"/><select name="recipient_ids" multiple>{d.staff.filter(s=>s.is_active&&s.email).map(s=><option value={s.id} key={s.id}>{s.display_name} · {s.email}</option>)}</select></label></ActionForm></div></div></Card>
      </div>
    </>
  );
}
