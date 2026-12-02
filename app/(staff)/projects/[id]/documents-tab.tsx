import { verifyRequirementAction } from '@/app/actions/deadlines';
import { archiveDocumentAction, restoreDocumentAction } from '@/app/actions/documents';
import { Field } from '@/components/action-form';
import { Download } from '@/components/document-upload';
import { FormDialog } from '@/components/form-dialog';
import { MoreMenu } from '@/components/more-menu';
import { Section } from '@/components/section';
import { UploadDialog } from '@/components/upload-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { WorkspaceData } from '@/lib/features/workspace';
import { formatDate } from '@/lib/format';

export function DocumentsTab({ projectId, documents, versions, requirements, canUpload }: {
  projectId: string;
  documents: WorkspaceData['documents'];
  versions: WorkspaceData['documentVersions'];
  requirements: WorkspaceData['requirements'];
  canUpload: boolean;
}) {
  const active = documents.filter((doc) => !doc.archived_at);
  // Only finished uploads on current documents can count as signed paperwork.
  const verifiable = versions
    .filter((version) => version.upload_state === 'available' && active.some((doc) => doc.id === version.document_id))
    .map((version) => ({ value: version.id, label: version.original_filename }));
  const fileName = (id: string | null) => versions.find((version) => version.id === id)?.original_filename;

  return (
    <div className="grid grid-cols-1 gap-6">
      <Section
        title="Documents"
        count={active.length}
        actions={canUpload && <UploadDialog projectId={projectId} documents={active.map((doc) => ({ id: doc.id, title: doc.title, category: doc.category, subtype: doc.subtype }))} />}
      >
        {documents.length ? (
          <ul className="divide-y">
            {documents.map((doc) => (
              <li key={doc.id} className="grid gap-1.5 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{doc.title}</span>
                  <Badge variant="outline">{doc.category}</Badge>
                  {doc.subtype && <span className="text-xs text-muted-foreground">{doc.subtype}</span>}
                  {doc.archived_at && <Badge variant="secondary">Archived</Badge>}
                  <div className="ml-auto">
                    <MoreMenu
                      items={[doc.archived_at
                        ? { label: 'Restore document', action: restoreDocumentAction, fields: { id: doc.id } }
                        : { label: 'Archive document', action: archiveDocumentAction, fields: { id: doc.id }, confirm: 'Its files stay on record, but it can’t be picked as signed paperwork.', danger: true }]}
                    />
                  </div>
                </div>
                <ul className="grid gap-1">
                  {versions.filter((version) => version.document_id === doc.id).map((version) => (
                    <li key={version.id} className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="min-w-0 truncate">{version.original_filename}</span>
                      <span>{formatDate(version.created_at)}</span>
                      {version.upload_state === 'available' ? <Download id={version.id} /> : <Badge variant="secondary">{version.upload_state}</Badge>}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-4 text-sm text-muted-foreground">No documents yet.</p>
        )}
      </Section>

      <Section title="Signed paperwork" count={requirements.filter((item) => item.is_required && !item.verified_at).length}>
        {requirements.length ? (
          <ul className="divide-y">
            {requirements.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 grow basis-60">
                  <div className="font-medium">{item.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {item.verified_at ? `Verified ${formatDate(item.verified_at)} · ${fileName(item.verified_version_id) ?? 'file'}` : item.is_required ? 'Needs a signed copy' : 'Optional'}
                  </div>
                </div>
                {item.verified_at ? (
                  <Badge variant="secondary">Verified</Badge>
                ) : (
                  <FormDialog
                    trigger={<Button variant="outline" size="sm">Verify</Button>}
                    title="Verify signed paperwork"
                    description={`Pick the signed copy for “${item.label}”. Upload it first if it isn’t here.`}
                    action={verifyRequirementAction}
                    label="Attest and verify"
                  >
                    <input type="hidden" name="requirement_id" value={item.id} />
                    <Field name="document_version_id" label="Signed document" required wide options={verifiable} />
                  </FormDialog>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-4 text-sm text-muted-foreground">Nothing needs a signed copy yet. Presets with paperwork add these.</p>
        )}
      </Section>
    </div>
  );
}
