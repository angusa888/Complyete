'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { selectClass } from '@/components/action-form';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export type ClientRow = {
  id: number;
  name: string;
  company: string | null;
  phone: string | null;
  email: string | null;
  clientNumber: string | null;
  projects: number;
  lastCall: string | null;
  lastCallAt: string | null; // for sorting
  archived: boolean;
};

const sorts = {
  name: { label: 'Name A–Z', compare: (a: ClientRow, b: ClientRow) => a.name.localeCompare(b.name) },
  call: { label: 'Most recent call', compare: (a: ClientRow, b: ClientRow) => (b.lastCallAt ?? '').localeCompare(a.lastCallAt ?? '') },
  projects: { label: 'Most projects', compare: (a: ClientRow, b: ClientRow) => b.projects - a.projects || a.name.localeCompare(b.name) },
};

// Filtering happens in the browser, so search results show as you type.
export function ClientsTable({ clients }: { clients: ClientRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [view, setView] = useState('active');
  const [sort, setSort] = useState<keyof typeof sorts>('name');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const archivedCount = clients.filter((client) => client.archived).length;
  const shown = clients
    .filter((client) => client.archived === (view === 'archived'))
    .filter((client) => {
      const text = [client.name, client.company, client.phone, client.email, client.clientNumber].join(' ').toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort(sorts[sort].compare);

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search clients"
            aria-label="Search clients"
            className="pl-8"
          />
        </div>
        <Tabs value={view} onValueChange={setView}>
          <TabsList>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="archived">Archived{archivedCount > 0 && ` (${archivedCount})`}</TabsTrigger>
          </TabsList>
        </Tabs>
        <select data-slot="native-select" value={sort} onChange={(event) => setSort(event.target.value as keyof typeof sorts)} aria-label="Sort clients" className={cn(selectClass, 'w-auto')}>
          {Object.entries(sorts).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <span className="ml-auto text-sm text-muted-foreground">{shown.length} {shown.length === 1 ? 'client' : 'clients'}</span>
      </div>

      {shown.length ? (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead className="pr-4 text-right md:pr-2">Projects</TableHead>
                <TableHead className="hidden pr-4 md:table-cell">Last call</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((client) => (
                // The whole row opens the client.
                <TableRow key={client.id} className="cursor-pointer" onClick={(event) => !(event.target as HTMLElement).closest('a') && router.push(`/clients/${client.id}`)}>
                  <TableCell className="pl-4">
                    <Link href={`/clients/${client.id}`} className="font-medium hover:underline">{client.name}</Link>
                    {client.company && <div className="text-xs text-muted-foreground">{client.company}</div>}
                  </TableCell>
                  <TableCell>{client.phone || '—'}</TableCell>
                  <TableCell className="hidden md:table-cell">{client.email || '—'}</TableCell>
                  <TableCell className="pr-4 text-right md:pr-2">{client.projects || '—'}</TableCell>
                  <TableCell className="hidden pr-4 md:table-cell">{client.lastCall || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          {words.length ? 'No clients match your search.' : view === 'archived' ? 'No archived clients.' : 'No clients yet. Add one with New client.'}
        </p>
      )}
    </div>
  );
}
