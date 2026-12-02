import { Layers } from 'lucide-react';
import { applyPresetAction } from '@/app/actions/presets';
import { FormDialog } from '@/components/form-dialog';
import { PresetSelection, type IntakeField } from '@/components/preset-editor';
import { Button } from '@/components/ui/button';
import type { WorkspaceData } from '@/lib/features/workspace';

// "Add from preset" on a project's Tasks tab: copies a preset's tasks (and any intake questions) into the project.
export function ApplyPresetDialog({ projectId, data }: { projectId: string; data: WorkspaceData }) {
  // A group's questions include the questions of each task in it.
  const presets = [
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
    ...data.presetTasks.filter((preset) => !preset.archived_at).map((preset) => ({
      id: preset.id, name: preset.name, type: 'task', fields: preset.intake_fields as IntakeField[],
    })),
  ];

  return (
    <FormDialog
      trigger={<Button variant="outline" size="sm"><Layers />Add from preset</Button>}
      title="Add tasks from a preset"
      description="Copies the preset’s tasks into this project, in order. You can edit or remove them afterward, and changing the preset later won’t touch them."
      action={applyPresetAction}
      label="Add tasks"
    >
      <input type="hidden" name="project_id" value={projectId} />
      <PresetSelection presets={presets} />
    </FormDialog>
  );
}
