import { updateIntakeAction } from '@/app/actions/presets';
import { ActionForm } from '@/components/action-form';
import { IntakeAnswers, type IntakeField } from '@/components/preset-editor';
import { Section } from '@/components/section';
import type { WorkspaceData } from '@/lib/features/workspace';
import { formatDate } from '@/lib/format';

type Application = WorkspaceData['presetApplications'][number];

export const intakeFields = (application: Application) =>
  (application.definition_snapshot as { intake_fields?: IntakeField[] })?.intake_fields ?? [];

// Answers to the questions that came with this project's presets. The tab only shows when a preset asked something.
export function IntakeTab({ data, applied }: { data: WorkspaceData; applied: Application[] }) {
  const presetName = (id: string) => data.presetTasks.find((preset) => preset.id === id)?.name ?? data.presetGroups.find((preset) => preset.id === id)?.name ?? 'Preset';

  return (
    <Section title="Intake questions" count={applied.length}>
      {applied.map((application) => (
        <div key={application.id} className="border-t px-4 py-4 first:border-t-0">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-medium">{presetName(application.source_preset_id)}</span>
            <span className="text-xs text-muted-foreground">Added {formatDate(application.applied_at)}</span>
          </div>
          <ActionForm action={updateIntakeAction} label="Save answers">
            <input type="hidden" name="application_id" value={application.id} />
            <IntakeAnswers fields={intakeFields(application)} answers={(application.intake_answers ?? {}) as Record<string, unknown>} />
          </ActionForm>
        </div>
      ))}
    </Section>
  );
}
