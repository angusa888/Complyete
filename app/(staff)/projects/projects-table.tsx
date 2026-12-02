'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { selectClass } from '@/components/action-form';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { projectStages } from '@/lib/project-stages';
import { cn } from '@/lib/utils';

export type ProjectRow = {
  id: string;
  number: string;
  title: string;
  address: string | null;
  clientId: number | null;
  clientName: string | null;
  stage: string;
  services: string[];
  archived: boolean;
};

const views = {
  open: (project: ProjectRow) => !project.archived && project.stage !== 'Completed',
  completed: (project: ProjectRow) => !project.archived && project.stage === 'Completed',
  archived: (project: ProjectRow) => project.archived,
};

// Filtering happens in the browser, so search results show as you type.
export function ProjectsTable({ projects }: { projects: ProjectRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<keyof typeof views>('open');
  const [stage, setStage] = useState('');
  const stageFilter = view === 'open' ? stage : ''; // the stage picker only shows on Open
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = projects
    .filter(views[view])
    .filter((project) => !stageFilter || project.stage === stageFilter)
    .filter((project) => {
      const text = [project.number, project.title, project.address, project.clientName, ...project.services].join(' ').toLowerCase();
      return words.every((word) => text.includes(word));
    });

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
            className="pl-8"
          />
        </div>
        <Tabs value={view} onValueChange={(value) => setView(value as keyof typeof views)}>
          <TabsList>
            <TabsTrigger value="open">Open</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="archived">Archived</TabsTrigger>
          </TabsList>
        </Tabs>
        {view === 'open' && (
          <select
            data-slot="native-select"
            value={stage}
            onChange={(event) => setStage(event.target.value)}
            aria-label="Stage"
            className={cn(selectClass, 'w-auto')}
          >
            <option value="">All stages</option>
            {projectStages.filter((name) => name !== 'Completed').map((name) => <option key={name}>{name}</option>)}
          </select>
        )}
        <span className="ml-auto text-sm text-muted-foreground">{shown.length} {shown.length === 1 ? 'project' : 'projects'}</span>
      </div>

      {shown.length ? (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Number</TableHead>
                <TableHead>Project</TableHead>
                <TableHead className="hidden md:table-cell">Client</TableHead>
                <TableHead className="pr-4">Stage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((project) => (
                // The whole row opens the project. The client link inside it still goes to the client.
                <TableRow key={project.id} className="cursor-pointer" onClick={(event) => !(event.target as HTMLElement).closest('a') && router.push(`/projects/${project.id}`)}>
                  <TableCell className="pl-4 text-muted-foreground">{project.number || '—'}</TableCell>
                  <TableCell className="max-w-96 whitespace-normal">
                    <Link href={`/projects/${project.id}`} className="font-medium hover:underline">{project.title}</Link>
                    {project.address && project.address !== project.title && <div className="text-xs text-muted-foreground">{project.address}</div>}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {project.clientId ? <Link href={`/clients/${project.clientId}`} className="hover:underline">{project.clientName}</Link> : '—'}
                  </TableCell>
                  <TableCell className="pr-4"><Badge variant="secondary">{project.stage}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          {words.length || stageFilter ? 'No projects match.' : view === 'open' ? 'No open projects. Add one with New project.' : `No ${view} projects.`}
        </p>
      )}
    </div>
  );
}
