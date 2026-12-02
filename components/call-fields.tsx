'use client';

import { useId, useState } from 'react';
import { Field, selectClass } from '@/components/action-form';
import { Label } from '@/components/ui/label';
import { officeNow } from '@/lib/format';

type Option = { value: string; label: string };
export type CallProject = Option & { clientId: string | null; clientName: string | null };

// The Log call form. Thadd's paper log is date, caller, "Re:", phone and notes.
// The project list follows the client: pick a client and only their projects are offered;
// pick a project first and its client fills in. So the two can't disagree.
export function CallFields({ clients, projects, clientId = '' }: { clients: Option[]; projects: CallProject[]; clientId?: string }) {
  const id = useId();
  const [client, setClient] = useState(clientId);
  const [project, setProject] = useState('');
  const offered = client ? projects.filter((option) => option.clientId === client) : projects;

  const pickClient = (next: string) => {
    setClient(next);
    if (project && projects.find((option) => option.value === project)?.clientId !== next) setProject('');
  };
  const pickProject = (next: string) => {
    setProject(next);
    const owner = projects.find((option) => option.value === next)?.clientId;
    if (owner) setClient(owner);
  };

  return (
    <>
      <Field name="caller_name" label="Caller" required />
      {/* The form only renders when the dialog opens, so this is the time you opened it. */}
      <Field name="called_at" label="When" type="datetime-local" required defaultValue={officeNow()} />
      <Field name="phone" label="Phone" type="tel" />
      <Field name="email" label="Email" type="email" />
      <Field name="regarding" label="Regarding" wide placeholder="e.g. 12 Old Harbor Rd" hint="The property or job, even if it isn’t in Complyete yet." />
      <div className="grid content-start gap-1.5">
        <Label htmlFor={`${id}-client`}>Client</Label>
        <select data-slot="native-select" id={`${id}-client`} name="client_id" value={client} onChange={(event) => pickClient(event.target.value)} className={selectClass}>
          <option value="">None yet</option>
          {clients.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <div className="grid content-start gap-1.5">
        <Label htmlFor={`${id}-project`}>Project</Label>
        <select data-slot="native-select" id={`${id}-project`} name="project_id" value={project} onChange={(event) => pickProject(event.target.value)} className={selectClass}>
          <option value="">{client && !offered.length ? 'This client has no projects' : 'None'}</option>
          {offered.map((option) => (
            <option key={option.value} value={option.value}>
              {client || !option.clientName ? option.label : `${option.label} (${option.clientName})`}
            </option>
          ))}
        </select>
      </div>
      <Field name="summary" label="Conversation" type="textarea" required />
    </>
  );
}
