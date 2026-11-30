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
    <li className={cn('flex items-center gap-3 px-4 py-3', archived && 'opacity-60')}>
      <div className="min-w-0 flex-1">
        {edit(<button type="button" className="text-left text-sm font-medium hover:underline">{capitalized(name)}</button>)}
        <div className="text-xs text-muted-foreground">{details.filter(Boolean).join(' · ')}</div>
      </div>
      {archived ? <Badge variant="secondary">Archived</Badge> : menu}
    </li>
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

  return (
    <>
      <PageHeader title="Presets" description="Standard tasks and intake questions to add to projects. Editing a preset doesn’t change projects that already use it." />
      <ErrorNotice error={error} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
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
                const items = presetGroupItems.filter((item) => item.group_id === group.id);
                return (
                  <PresetRow
                    key={group.id}
                    name={group.name}
                    archived={!!group.archived_at}
                    details={[count(items.length, 'task'), questions(group.intake_fields) ? count(questions(group.intake_fields), 'question') : '']}
                    edit={(trigger) => (
                      <FormDialog wide trigger={trigger} title="Edit preset group" action={savePresetGroupAction} label="Save changes">
                        <GroupFields group={group} items={items} tasks={presetTasks} />
                      </FormDialog>
                    )}
                    menu={archiveItem(group.id, 'group')}
                  />
                );
              })}
            </ul>
          ) : (
            <p className="p-4 text-sm text-muted-foreground">No groups yet. Make task presets first, then bundle them here.</p>
          )}
        </Section>

        <Section
          title="Task presets"
          count={presetTasks.filter((task) => !task.archived_at).length}
          actions={(
            <FormDialog wide trigger={<Button variant="outline" size="sm"><Plus />New task preset</Button>} title="New task preset"
              description="One standard task, with the questions to ask and the documents it needs."
              action={savePresetTaskAction} label="Create preset">
              <TaskFields />
            </FormDialog>
          )}
        >
          {presetTasks.length ? (
            <ul className="divide-y">
              {archivedLast(presetTasks).map((task) => (
                <PresetRow
                  key={task.id}
                  name={task.name}
                  archived={!!task.archived_at}
                  details={[
                    categories[task.category],
                    task.is_required ? 'Required' : 'Optional',
                    task.requires_proposal ? 'Needs accepted proposal' : '',
                    questions(task.intake_fields) ? count(questions(task.intake_fields), 'question') : '',
                    questions(task.document_requirements) ? count(questions(task.document_requirements), 'document') : '',
                  ]}
                  edit={(trigger) => (
                    <FormDialog wide trigger={trigger} title="Edit task preset" action={savePresetTaskAction} label="Save changes">
                      <TaskFields task={task} />
                    </FormDialog>
                  )}
                  menu={archiveItem(task.id, 'task')}
                />
              ))}
            </ul>
          ) : (
            <p className="p-4 text-sm text-muted-foreground">No task presets yet.</p>
          )}
        </Section>
      </div>
    </>
  );
}
