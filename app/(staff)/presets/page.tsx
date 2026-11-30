import { getWorkspaceData } from '@/lib/features/workspace';
import type { Tables } from '@/lib/database.types';
import { archivePresetAction, savePresetGroupAction, savePresetTaskAction } from '@/app/actions/presets';
import { Card, Empty, ErrorNotice, Heading } from '@/components/ui';
import { ActionForm, Field } from '@/components/action-form';
import { PresetEditor, TaskPresetPicker, type IntakeField, type Requirement } from '@/components/preset-editor';
import styles from '@/components/presets.module.css';

const categories = {
  fieldwork: 'Fieldwork',
  paperwork: 'Paperwork',
  other: 'Other',
};

const categoryOptions = Object.entries(categories).map(([value, label]) => ({ value, label }));

function PresetFields({ preset }: {
  preset?: Pick<Tables<'preset_tasks'>, 'id' | 'name' | 'description'>;
}) {
  return <>
    {preset && <input type="hidden" name="id" value={preset.id}/>}
    <Field name="name" label="Name" defaultValue={preset?.name} required wide/>
    <Field name="description" label="Description" type="textarea" defaultValue={preset?.description ?? ''} wide/>
  </>;
}

function TaskForm({ task }: { task?: Tables<'preset_tasks'> }) {
  return <ActionForm action={savePresetTaskAction} label={task ? 'Save changes' : 'Create preset'}>
    <PresetFields preset={task}/>
    <Field name="category" label="Category" defaultValue={task?.category} options={categoryOptions} required/>
    <div className={styles.checkboxes}>
      <label><input name="is_required" type="checkbox" defaultChecked={task?.is_required ?? true}/> Required task</label>
      <label><input name="requires_proposal" type="checkbox" defaultChecked={task?.requires_proposal}/> Requires accepted proposal</label>
    </div>
    <PresetEditor fields={task?.intake_fields as IntakeField[] | undefined} requirements={(task?.document_requirements ?? []) as Requirement[]}/>
  </ActionForm>;
}

function GroupForm({ group, items, tasks }: {
  group?: Tables<'preset_groups'>;
  items: Tables<'preset_group_items'>[];
  tasks: Tables<'preset_tasks'>[];
}) {
  return <ActionForm action={savePresetGroupAction} label={group ? 'Save changes' : 'Create group'}>
    <PresetFields preset={group}/>
    <PresetEditor fields={group?.intake_fields as IntakeField[] | undefined} items={items} tasks={tasks}/>
  </ActionForm>;
}

function PresetRow({ name, archived, children }: {
  name: string;
  archived?: boolean;
  children: React.ReactNode;
}) {
  return <details className={styles.row}>
    <summary className={styles.summary}>
      <span className={styles.summaryName}>{name}</span>
      {archived && <span className="badge">Archived</span>}
    </summary>
    <div className={styles.rowBody}>{children}</div>
  </details>;
}

function ArchiveForm({ id, type }: { id: string; type: 'task' | 'group' }) {
  return <div className={styles.archive}>
    <ActionForm action={archivePresetAction} label="Archive" confirm={type === 'group' ? 'Archive this group?' : 'Archive this preset?'}>
      <input type="hidden" name="id" value={id}/>
      <input type="hidden" name="preset_type" value={type}/>
    </ActionForm>
  </div>;
}

export default async function Presets() {
  const { error, presetTasks, presetGroups, presetGroupItems } = await getWorkspaceData();

  return <>
    <Heading title="Presets" description="Define reusable work and intake questions for future projects."/>
    <ErrorNotice error={error}/>
    <div className="notice">Preset changes affect future applications. Existing project copies keep their original definitions.</div>
    <div className={styles.library}>
      <Card title="Preset groups">
        <div className={styles.list}>
          <PresetRow name="Create group">
            <GroupForm tasks={presetTasks} items={[]}/>
          </PresetRow>
          {presetGroups.length ? presetGroups.map(group => (
            <PresetRow key={group.id} name={group.name} archived={!!group.archived_at}>
              <GroupForm group={group} tasks={presetTasks} items={presetGroupItems.filter(item => item.group_id === group.id)}/>
              {!group.archived_at && <ArchiveForm id={group.id} type="group"/>}
            </PresetRow>
          )) : <Empty>No groups yet.</Empty>}
        </div>
      </Card>
      <Card title="Task presets">
        {presetTasks.length > 0 ? (
          <TaskPresetPicker presets={presetTasks.map(task => ({
            id: task.id,
            name: task.name,
            category: categories[task.category],
            archived: !!task.archived_at,
            editor: <>
              <TaskForm task={task}/>
              {!task.archived_at && <ArchiveForm id={task.id} type="task"/>}
            </>,
          }))}/>
        ) : <Empty>No task presets yet.</Empty>}
        <div className={styles.taskCreate}>
          <PresetRow name="Create task preset"><TaskForm/></PresetRow>
        </div>
      </Card>
    </div>
  </>;
}
