import type { Tables } from '@/lib/database.types';
import { projectLabel } from '@/lib/format';

// The client and project choices for the Log call form. Archived ones are left out.
export function callOptions(clients: Tables<'clients'>[], projects: Tables<'projects'>[]) {
  const names = new Map(clients.map((client) => [client.id, client.name]));
  return {
    clients: clients.filter((client) => !client.archived_at).map((client) => ({ value: String(client.id), label: client.name })),
    projects: projects.filter((project) => !project.archived_at).map((project) => ({
      value: project.id,
      label: projectLabel(project),
      clientId: project.client_id === null ? null : String(project.client_id),
      clientName: project.client_id === null ? null : names.get(project.client_id) ?? null,
    })),
  };
}
