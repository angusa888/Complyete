import { Field } from '@/components/action-form';
import { officeNow } from '@/lib/format';

type Option = { value: string; label: string };

// The Log call form. Thadd's paper log is date, caller, "Re:", phone and notes.
export function CallFields({ clients, projects, clientId }: { clients: Option[]; projects: Option[]; clientId?: string }) {
  return (
    <>
      <Field name="caller_name" label="Caller" required />
      <Field name="called_at" label="When" type="datetime-local" required defaultValue={officeNow()} />
      <Field name="phone" label="Phone" type="tel" />
      <Field name="email" label="Email" type="email" />
      <Field name="regarding" label="Regarding" wide placeholder="e.g. 12 Old Harbor Rd" hint="The property or job, even if it isn’t in Complyete yet." />
      <Field name="client_id" label="Client" options={clients} defaultValue={clientId} />
      <Field name="project_id" label="Project" options={projects} />
      <Field name="summary" label="Conversation" type="textarea" required />
    </>
  );
}
