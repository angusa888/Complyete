import Link from 'next/link';
import { Search } from 'lucide-react';
import { archiveDocumentAction, restoreDocumentAction } from '@/app/actions/documents';
import { Download } from '@/components/document-upload';
import { MoreMenu } from '@/components/more-menu';
import { PageHeader } from '@/components/page-header';
import { ErrorNotice } from '@/components/error-notice';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getWorkspaceData } from '@/lib/features/workspace';
import { formatDate } from '@/lib/format';

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const { q = '', show = '' } = await searchParams;
  const data = await getWorkspaceData({ sections: ['documents', 'documentVersions', 'projects'] });
  const showArchived = show === 'archived';
  const projects = new Map(data.projects.map((project) => [project.id, project]));
  const projectLabel = (id: string) => {
    const project = projects.get(id);
    return project ? [project.office_prefix, project.project_number].filter(Boolean).join('') || project.title : 'Project';
  };
  const term = q.trim().toLowerCase();
  const rows = data.documents
    .filter((doc) => !!doc.archived_at === showArchived)
    .map((doc) => {
      const versions = data.documentVersions.filter((version) => version.document_id === doc.id); // newest first
      return { doc, versions, latest: versions.find((version) => version.upload_state === 'available') };
    })
    .filter(({ doc, versions }) => !term || [doc.title, doc.category, doc.subtype, projectLabel(doc.project_id), projects.get(doc.project_id)?.title, ...versions.map((version) => version.original_filename)]
      .some((value) => value?.toLowerCase().includes(term)));

  return (
    <>
      <PageHeader title="Documents" description="Every project’s files in one place. Upload from the project’s Documents tab." />
      <ErrorNotice error={data.error} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" type="search" defaultValue={q} placeholder="Search documents, files, projects" className="pl-8" aria-label="Search documents" />
          {showArchived && <input type="hidden" name="show" value="archived" />}
        </form>
        <Link href={showArchived ? '/documents' : '/documents?show=archived'} className="ml-auto text-sm text-primary hover:underline">
          {showArchived ? 'Show current documents' : 'Show archived'}
        </Link>
      </div>

      {rows.length ? (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Document</TableHead>
                <TableHead>Project</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="hidden md:table-cell">Updated</TableHead>
                <TableHead className="pr-4"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ doc, versions, latest }) => (
                <TableRow key={doc.id}>
                  <TableCell className="max-w-80 pl-4 whitespace-normal">
                    <div className="font-medium">{doc.title}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {latest?.original_filename ?? 'No finished upload yet'}
                      {versions.length > 1 && ` · ${versions.length} versions`}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Link href={`/projects/${doc.project_id}?tab=documents`} className="hover:underline">{projectLabel(doc.project_id)}</Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant="outline">{doc.category}</Badge>
                    {doc.subtype && <span className="ml-1.5 text-xs text-muted-foreground">{doc.subtype}</span>}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{formatDate(versions[0]?.created_at ?? doc.created_at)}</TableCell>
                  <TableCell className="pr-4">
                    <div className="flex items-center justify-end gap-1">
                      {latest && <Download id={latest.id} />}
                      <MoreMenu
                        items={[doc.archived_at
                          ? { label: 'Restore document', action: restoreDocumentAction, fields: { id: doc.id } }
                          : { label: 'Archive document', action: archiveDocumentAction, fields: { id: doc.id }, confirm: 'Its files stay on record, but it can’t be picked as signed paperwork.', danger: true }]}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          {term ? 'No documents match that search.' : showArchived ? 'No archived documents.' : 'No documents yet. Upload a file from its project.'}
        </p>
      )}
    </>
  );
}
