import { CheckboxGroup, Field, MoreDetails } from '@/components/action-form';
import type { Tables } from '@/lib/database.types';
import { officePrefixes, projectServices } from '@/lib/project-options';
import { projectStages } from '@/lib/project-stages';

type Option = { value: string; label: string };

// Used by New project and Edit project. New folds the dates and notes away; Edit shows everything.
export function ProjectFields({ project, clients = [], staff, assigned = [], clientId }: {
  project?: Tables<'projects'>;
  clients?: Option[];
  staff: Option[];
  assigned?: string[];
  clientId?: string; // preselect, e.g. when starting from a client's page
}) {
  // Keep an old prefix that isn't a known town, so saving doesn't drop it.
  const prefixes = project?.office_prefix && !officePrefixes.some((prefix) => prefix.value === project.office_prefix)
    ? [...officePrefixes, { value: project.office_prefix, label: project.office_prefix }]
    : officePrefixes;
  const later = (
    <>
      <Field name="first_contact_date" label="First contact" type="date" defaultValue={project?.first_contact_date ?? ''} />
      <Field name="proposal_sent_date" label="Proposal sent" type="date" defaultValue={project?.proposal_sent_date ?? ''} />
      <Field name="proposal_accepted_date" label="Proposal accepted" type="date" defaultValue={project?.proposal_accepted_date ?? ''} />
      <Field name="filed_date" label="Date filed" type="date" defaultValue={project?.filed_date ?? ''} />
      <Field name="details" label="Details" type="textarea" defaultValue={project?.details ?? ''} />
      <Field name="notes" label="Notes" type="textarea" defaultValue={project?.notes ?? ''} />
    </>
  );

  return (
    <>
      {/* Saving an edit doesn't change the client, so only New project asks. */}
      {!project && <Field name="client_id" label="Client" required wide options={clients} defaultValue={clientId} />}
      <Field name="office_prefix" label="Town" options={prefixes} defaultValue={project ? project.office_prefix ?? '' : 'C-'} />
      <Field
        name="project_number"
        label="Project number"
        placeholder="0000-00.0"
        defaultValue={project?.project_number ?? ''}
        pattern={project ? undefined : '\\d{4}-\\d{2}\\.\\d'}
        hint={project ? undefined : 'Format 0000-00.0'}
      />
      <Field name="property_address" label="Property address" wide defaultValue={project?.property_address ?? ''} />
      <Field name="title" label="Name" wide defaultValue={project?.title ?? ''} hint="Optional. Leave blank to use the address." />
      {project ? (
        <input type="hidden" name="status" value={project.status} />
      ) : (
        <Field name="status" label="Stage" options={projectStages.filter((stage) => stage !== 'Completed').map((stage) => ({ value: stage, label: stage }))} defaultValue="Waiting" />
      )}
      <Field name="timeframe" label="Timeframe" defaultValue={project?.timeframe ?? ''} placeholder="e.g. before closing in March" wide={!!project} />
      <CheckboxGroup name="services" label="Services" options={projectServices} defaultValue={project?.services} />
      {staff.length > 0 && (
        <>
          <input type="hidden" name="staff_ids_present" value="1" />
          <CheckboxGroup name="staff_ids" label="Assigned to" options={staff} defaultValue={assigned} />
        </>
      )}
      {project ? later : <MoreDetails summary="Dates, details, notes">{later}</MoreDetails>}
    </>
  );
}
