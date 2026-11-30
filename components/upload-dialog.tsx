'use client';

import { useState } from 'react';
import { Upload } from 'lucide-react';
import { DocumentUpload } from '@/components/document-upload';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export function UploadDialog(props: Omit<React.ComponentProps<typeof DocumentUpload>, 'onDone'>) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Upload />Upload</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Upload a document</DialogTitle>
          <DialogDescription>A new document, or a new version of one already on this project.</DialogDescription>
        </DialogHeader>
        <DocumentUpload {...props} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
