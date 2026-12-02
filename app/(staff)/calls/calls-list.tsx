'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { selectClass } from '@/components/action-form';
import { CallItem } from '@/components/call-item';
import { Section } from '@/components/section';
import { Input } from '@/components/ui/input';
import type { Tables } from '@/lib/database.types';
import { cn } from '@/lib/utils';

type Call = Tables<'call_logs'>;

// Filtering happens in the browser, so results show as you type, like Clients and Projects.
export function CallsList({ calls, updates, clients, projects, staffNames }: {
  calls: Call[];
  updates: Tables<'call_updates'>[];
  clients: Pick<Tables<'clients'>, 'id' | 'name'>[];
  projects: Pick<Tables<'projects'>, 'id' | 'title'>[];
  staffNames: Record<string, string>;
}) {
  const [query, setQuery] = useState('');
  const [client, setClient] = useState(''); // a client id, 'none' for calls not tied to a client, or '' for all
  const [oldestFirst, setOldestFirst] = useState(false);
  const clientById = new Map(clients.map((row) => [row.id, row]));
  const projectById = new Map(projects.map((row) => [row.id, row]));
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = calls
    .filter((call) => !client || (client === 'none' ? call.client_id === null : String(call.client_id) === client))
    .filter((call) => {
      const text = [call.caller_name, call.phone, call.email, call.regarding, call.summary,
        call.client_id && clientById.get(call.client_id)?.name, call.project_id && projectById.get(call.project_id)?.title].join(' ').toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => (oldestFirst ? a.called_at.localeCompare(b.called_at) : b.called_at.localeCompare(a.called_at)));
  // Only clients someone has actually called about, A to Z.
  const called = clients.filter((row) => calls.some((call) => call.client_id === row.id)).sort((a, b) => a.name.localeCompare(b.name));
  const filtered = words.length > 0 || !!client;

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search calls" aria-label="Search calls" className="pl-8" />
        </div>
        <select data-slot="native-select" value={client} onChange={(event) => setClient(event.target.value)} aria-label="Client" className={cn(selectClass, 'w-auto max-w-56')}>
          <option value="">All clients</option>
          <option value="none">Not tied to a client</option>
          {called.map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}
        </select>
        <select data-slot="native-select" value={oldestFirst ? 'oldest' : 'newest'} onChange={(event) => setOldestFirst(event.target.value === 'oldest')} aria-label="Sort calls" className={cn(selectClass, 'w-auto')}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <Section title={filtered ? 'Matching calls' : 'All calls'} count={shown.length}>
        {shown.length ? (
          <ul className="divide-y">
            {shown.map((call) => (
              <CallItem
                key={call.id}
                call={call}
                updates={updates.filter((update) => update.call_log_id === call.id)}
                client={call.client_id ? clientById.get(call.client_id) : undefined}
                project={call.project_id ? projectById.get(call.project_id) : undefined}
                staffNames={staffNames}
              />
            ))}
          </ul>
        ) : (
          <p className="p-4 text-sm text-muted-foreground">{filtered ? 'No calls match.' : 'No calls logged yet.'}</p>
        )}
      </Section>
    </div>
  );
}
