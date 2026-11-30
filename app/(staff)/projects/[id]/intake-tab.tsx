import { Plus } from 'lucide-react';
import { applyPresetAction, updateIntakeAction } from '@/app/actions/presets';
import { ActionForm } from '@/components/action-form';
import { FormDialog } from '@/components/form-dialog';
import { IntakeAnswers, PresetSelection } from '@/components/preset-editor';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import type { WorkspaceData } from '@/lib/features/workspace';
import { formatDate } from '@/lib/format';

type IntakeField = Parameters<typeof IntakeAnswers>[0]['fields'][number];

export function IntakeTab({ projectId, data, canAdd }: {
  projectId: string;
  data: WorkspaceData;
  canAdd: boolean;
}) {
  const applied = data.presetApplications.filter((application) => application.project_id === projectId);
  const presetName = (id: string) => data.presetTasks.find((preset) => preset.id === id)?.name ?? data.presetGroups.find((preset) => preset.id === id)?.name ?? 'Preset';
  // A group's questions include the questions of each task in it.
  const presets = [
    ...data.presetTasks.filter((preset) => !preset.archived_at).map((preset) => ({
      id: preset.id, name: preset.name, type: 'task', fields: preset.intake_fields as IntakeField[],
    })),
    ...data.presetGroups.filter((group) => !group.archived_at).map((group) => ({
      id: group.id,
      name: group.name,
      type: 'group',
      fields: [
        ...(group.intake_fields as IntakeField[]),
        ...data.presetGroupItems.filter((item) => item.group_id === group.id).flatMap((item) =>
          ((data.presetTasks.find((task) => task.id === item.preset_task_id)?.intake_fields ?? []) as IntakeField[])
            .map((field) => ({ ...field, id: `${item.id}:${field.id}` }))),
      ],
    })),
  ];

  return (
    <Section
      title="Presets and intake"
      count={applied.length}
      actions={canAdd && (
        <FormDialog
          trigger={<Button variant="outline" size="sm"><Plus />Apply preset</Button>}
          title="Apply a preset"
          description="Copies the preset’s tasks and intake questions into this project."
          action={applyPresetAction}
          label="Apply preset"
        >
          <input type="hidden" name="project_id" value={projectId} />
          <PresetSelection presets={presets} />
        </FormDialog>
      )}
    >
      {applied.length ? (
        applied.map((application) => (
          <div key={application.id} className="border-t px-4 py-4 first:border-t-0">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-medium">{presetName(application.source_preset_id)}</span>
              <span className="text-xs text-muted-foreground">
                {application.preset_type === 'group' ? 'Group' : 'Task'} preset · revision {application.source_revision} · applied {formatDate(application.applied_at)}
              </span>
            </div>
            <ActionForm action={updateIntakeAction} label="Save answers">
              <input type="hidden" name="application_id" value={application.id} />
              <IntakeAnswers
                fields={((application.definition_snapshot as { intake_fields?: IntakeField[] })?.intake_fields ?? [])}
                answers={(application.intake_answers ?? {}) as Record<string, unknown>}
              />
            </ActionForm>
          </div>
        ))
      ) : (
        <p className="p-4 text-sm text-muted-foreground">No presets yet. Apply one to add its standard tasks and questions.</p>
      )}
    </Section>
  );
}
