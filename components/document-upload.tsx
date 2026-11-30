'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download as DownloadIcon, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { finalizeUpload, getDownloadUrl, initiateUpload } from '@/app/actions/documents';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

const selectClass = 'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const categories = ['Proposal', 'Transmittal', 'Filings', 'Permits', 'Compliance docs', 'Other'];
const dateTypes = ['hearing', 'filing', 'issuance', 'closure'];

export function Download({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    const result = await getDownloadUrl(id);
    setBusy(false);
    if (result.url) window.location.assign(result.url);
    else toast.error(result.error || 'Download unavailable.');
  };
  return (
    <Button type="button" variant="ghost" size="sm" className="h-7 px-2" onClick={download} disabled={busy}>
      <DownloadIcon />Download
    </Button>
  );
}

type DateEvent = { type: string; date: string; note: string };

export function DocumentUpload({ projectId, documents, onDone }: {
  projectId: string;
  documents: { id: string; title: string; category: string; subtype: string | null }[];
  onDone?: () => void;
}) {
  const router = useRouter();
  const [documentId, setDocumentId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [events, setEvents] = useState<DateEvent[]>([]);
  const selected = documents.find((doc) => doc.id === documentId);
  const setEvent = (index: number, change: Partial<DateEvent>) => setEvents(events.map((event, n) => (n === index ? { ...event, ...change } : event)));

  // Files go straight to storage with a one-time signed link, then the server checks and records them.
  const upload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const file = form.get('file');
    try {
      if (!(file instanceof File) || !file.size) throw new Error('Choose a file.');
      const result = await initiateUpload({
        project_id: projectId,
        document_id: documentId || undefined,
        title: selected?.title || String(form.get('title')),
        category: selected?.category || String(form.get('category')),
        subtype: selected?.subtype || String(form.get('subtype') || ''),
        original_filename: file.name,
        media_type: file.type || 'application/octet-stream',
        byte_size: file.size,
        date_events: events,
      });
      if (!result.upload) throw new Error(result.error || 'Could not start the upload.');
      const client = getSupabaseBrowserClient();
      if (!client) throw new Error('Storage is not configured.');
      const { error: storageError } = await client.storage.from('project-documents').uploadToSignedUrl(result.upload.path, result.upload.token, file);
      if (storageError) throw storageError;
      const done = await finalizeUpload(result.upload.versionId);
      if (done.error) throw new Error(done.error);
      toast.success('Upload complete.');
      router.refresh();
      onDone?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={upload} className="grid gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="upload-to">Upload to</Label>
        <select data-slot="native-select" id="upload-to" value={documentId} onChange={(event) => setDocumentId(event.target.value)} className={selectClass}>
          <option value="">New document</option>
          {documents.map((doc) => <option key={doc.id} value={doc.id}>New version of {doc.title}</option>)}
        </select>
        {selected && <p className="text-xs text-muted-foreground">If this document was verified as signed paperwork, it may need verifying again.</p>}
      </div>

      {!selected && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="upload-title">Title<span className="-ml-1 text-destructive" aria-hidden="true">*</span></Label>
            <Input id="upload-title" name="title" required placeholder="e.g. Order of Conditions" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="upload-category">Category</Label>
            <select data-slot="native-select" id="upload-category" name="category" className={selectClass}>
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="upload-subtype">Subtype</Label>
            <Input id="upload-subtype" name="subtype" placeholder="e.g. ConCom" />
          </div>
        </div>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor="upload-file">File<span className="-ml-1 text-destructive" aria-hidden="true">*</span></Label>
        <Input id="upload-file" name="file" type="file" required accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png,.dwg,.dxf,.zip" />
        <p className="text-xs text-muted-foreground">Up to 25 MB. PDF, DOCX, XLSX, JPG, PNG, DWG, DXF or ZIP.</p>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Dates in this document</legend>
        {events.map((event, index) => (
          <div key={index} className="grid grid-cols-[8rem_9.5rem_minmax(0,1fr)_auto] items-center gap-2">
            <select data-slot="native-select" aria-label="Date type" value={event.type} onChange={(change) => setEvent(index, { type: change.target.value })} className={selectClass}>
              {dateTypes.map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}
            </select>
            <Input type="date" aria-label="Date" required value={event.date} onChange={(change) => setEvent(index, { date: change.target.value })} />
            <Input aria-label="Note" placeholder="Note" value={event.note} onChange={(change) => setEvent(index, { note: change.target.value })} />
            <Button type="button" variant="ghost" size="icon" aria-label="Remove date" onClick={() => setEvents(events.filter((_, n) => n !== index))}><X /></Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setEvents([...events, { type: 'hearing', date: '', note: '' }])}>
          <Plus />Add a date
        </Button>
      </fieldset>

      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <div className="flex justify-end">
        <Button disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</Button>
      </div>
    </form>
  );
}
