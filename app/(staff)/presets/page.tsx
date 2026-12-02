import { Plus } from 'lucide-react';
import { archivePresetAction, savePresetGroupAction, savePresetTaskAction } from '@/app/actions/presets';
import { Field } from '@/components/action-form';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu } from '@/components/more-menu';
import { PageHeader } from '@/components/page-header';
import { PresetEditor, type IntakeField, type Requirement } from '@/components/preset-editor';
import { Section } from '@/components/section';
import { ErrorNotice } from '@/components/error-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { Tables } from '@/lib/database.types';
import { getWorkspaceData } from '@/lib/features/workspace';
import { cn } from '@/lib/utils';

type PresetTask = Tables<'preset_tasks'>;
type PresetGroup = Tables<'preset_groups'>;

const categories = { fieldwork: 'Fieldwork', paperwork: 'Paperwork', other: 'Other' };
const categoryOptions = Object.entries(categories).map(([value, label]) => ({ value, label }));
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const capitalized = (name: string) => name.replace(/\p{L}/u, (letter) => letter.toLocaleUpperCase()); // some imported names are lowercase

function TaskFields({ task }: { task?: PresetTask }) {
  return <>
    {task && <input type="hidden" name="id" value={task.id} />}
    <Field name="name" label="Name" defaultValue={task?.name} required />
    <Field name="category" label="Category" defaultValue={task?.category ?? 'fieldwork'} options={categoryOptions} required />
    <Field name="description" label="Description" type="textarea" defaultValue={task?.description ?? ''} />
    <fieldset className="grid gap-2 sm:col-span-2">
      <legend className="mb-2 text-sm font-medium">On a project</legend>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox name="is_required" defaultChecked={task?.is_required ?? true} />Must be done before the project can be completed
      </label>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox name="requires_proposal" defaultChecked={task?.requires_proposal ?? false} />Can’t start until the proposal is accepted
      </label>
    </fieldset>
    <PresetEditor fields={task?.intake_fields as IntakeField[] | undefined} requirements={(task?.document_requirements ?? []) as Requirement[]} />
  </>;
}

function GroupFields({ group, items, tasks }: { group?: PresetGroup; items: Tables<'preset_group_items'>[]; tasks: PresetTask[] }) {
  return <>
    {group && <input type="hidden" name="id" value={group.id} />}
    <Field name="name" label="Name" defaultValue={group?.name} required wide />
    <Field name="description" label="Description" type="textarea" defaultValue={group?.description ?? ''} />
    <PresetEditor fields={group?.intake_fields as IntakeField[] | undefined} items={items} tasks={tasks} />
  </>;
}

function PresetRow({ name, details, archived, edit, menu }: {
  name: string;
  details: string[];
  archived: boolean;
  edit: (trigger: React.ReactNode) => React.ReactNode;
  menu?: React.ReactNode;
}) {
  return (
    <div className={cn('flex items-center gap-3 px-4 py-3', archived && 'opacity-60')}>
      <div className="min-w-0 flex-1">
        {edit(<button type="button" className="text-left text-sm font-medium hover:underline">{capitalized(name)}</button>)}
        <div className="text-xs text-muted-foreground">{details.filter(Boolean).join(' · ')}</div>
      </div>
      {archived ? <Badge variant="secondary">Archived</Badge> : menu}
    </div>
  );
}

export default async function PresetsPage() {
  const { error, presetTasks, presetGroups, presetGroupItems } = await getWorkspaceData({ sections: ['presetTasks', 'presetGroups', 'presetGroupItems'] });
  const archivedLast = <T extends { archived_at: string | null; name: string }>(list: T[]) =>
    [...list].sort((a, b) => Number(!!a.archived_at) - Number(!!b.archived_at) || a.name.localeCompare(b.name));
  const questions = (fields: unknown) => (Array.isArray(fields) ? fields.length : 0);
  const archiveItem = (id: string, type: 'task' | 'group') => (
    <MoreMenu items={[{
      label: type === 'group' ? 'Archive group' : 'Archive preset',
      action: archivePresetAction,
      fields: { id, preset_type: type },
      confirm: 'It won’t be offered for new projects. Projects that already use it keep their copy.',
      danger: true,
    }]} />
  );

  const editTask = (task: PresetTask, trigger: React.ReactNode) => (
    <FormDialog wide trigger={trigger} title="Edit task preset" action={savePresetTaskAction} label="Save changes">
      <TaskFields task={task} />
    </FormDialog>
  );
  const taskById = new Map(presetTasks.map((task) => [task.id, task]));
  const inAGroup = new Set(presetGroupItems.map((item) => item.preset_task_id));
  const singles = presetTasks.filter((task) => !inAGroup.has(task.id));

  return (
    <>
      <PageHeader
        title="Presets"
        description="Ready-made task lists for common jobs. On a project’s Tasks tab, Add from preset copies one in. Editing a preset here doesn’t change projects that already used it."
      />
      <ErrorNotice error={error} />
      <div className="grid grid-cols-1 gap-6">
        <Section
          title="Preset groups"
          count={presetGroups.filter((group) => !group.archived_at).length}
          actions={(
            <FormDialog wide trigger={<Button variant="outline" size="sm"><Plus />New group</Button>} title="New preset group"
              description="A set of task presets added to a project together, like everything a septic plan needs."
              action={savePresetGroupAction} label="Create group">
              <GroupFields items={[]} tasks={presetTasks} />
            </FormDialog>
          )}
        >
          {presetGroups.length ? (
            <ul className="divide-y">
              {archivedLast(presetGroups).map((group) => {
                const items = presetGroupItems.filter((item) => item.group_id === group.id).sort((a, b) => a.position - b.position);
                const steps = items.filter((item) => !item.parent_item_id);
                return (
                  <li key={group.id}>
                    <PresetRow
                      name={group.name}
                      archived={!!group.archived_at}
                      details={[count(steps.length, 'step'), count(items.length, 'task'), questions(group.intake_fields) ? count(questions(group.intake_fields), 'question') : '']}
                      edit={(trigger) => (
                        <FormDialog wide trigger={trigger} title="Edit preset group" action={savePresetGroupAction} label="Save changes">
                          <GroupFields group={group} items={items} tasks={presetTasks} />
                        </FormDialog>
                      )}
                      menu={archiveItem(group.id, 'group')}
                    />
                    {/* What a project gets when this group is added: each step with its subtasks under it. Click one to edit it. */}
                    {items.length > 0 && (
                      <details className="border-t">
                        <summary className="cursor-pointer px-4 py-2 text-sm text-primary">Show the tasks it adds</summary>
                        <ol className="grid gap-1 px-4 pb-3 text-sm">
                          {steps.map((step) => {
                            const task = taskById.get(step.preset_task_id);
                            return (
                              <li key={step.id}>
                                {task ? editTask(task, <button type="button" className="font-medium hover:underline">{capitalized(task.name)}</button>) : 'Missing task'}
                                <ul className="grid gap-0.5 pl-5 text-muted-foreground">
                                  {items.filter((child) => child.parent_item_id === step.id).map((child) => {
                                    const sub = taskById.get(child.preset_task_id);
                                    return <li key={child.id}>{sub ? editTask(sub, <button type="button" className="text-left hover:underline">{capitalized(sub.name)}</button>) : 'Missing task'}</li>;
                                  })}
                                </ul>
                              </li>
                            );
                          })}
                        </ol>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="p-4 text-sm text-muted-foreground">No groups yet. Make task presets first, then bundle them here.</p>
          )}
        </Section>

        <Section
          title="Single task presets"
          count={singles.filter((task) => !task.archived_at).length}
          actions={(
            <FormDialog wide trigger={<Button variant="outline" size="sm"><Plus />New task preset</Button>} title="New task preset"
              description="One standard task, with the questions to ask and the documents it needs."
              action={savePresetTaskAction} label="Create preset">
              <TaskFields />
            </FormDialog>
          )}
        >
          {singles.length ? (
            <ul className="divide-y">
              {archivedLast(singles).map((task) => (
                <li key={task.id}>
                  <PresetRow
                    name={task.name}
                    archived={!!task.archived_at}
                    details={[
                      categories[task.category],
                      task.is_required ? 'Required' : 'Optional',
                      task.requires_proposal ? 'Needs accepted proposal' : '',
                      questions(task.intake_fields) ? count(questions(task.intake_fields), 'question') : '',
                      questions(task.document_requirements) ? count(questions(task.document_requirements), 'document') : '',
                    ]}
                    edit={(trigger) => editTask(task, trigger)}
                    menu={archiveItem(task.id, 'task')}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-4 text-sm text-muted-foreground">None yet. Tasks that belong to a group are listed under that group.</p>
          )}
        </Section>
      </div>
    </>
  );
}
