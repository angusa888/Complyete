'use client';

import { useTransition } from 'react';
import { ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { setProjectStageAction } from '@/app/actions/records';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { projectStages } from '@/lib/project-stages';

// Moving a job to its next stage is the most common edit, so picking one saves right away.
export function StageMenu({ projectId, stage }: { projectId: string; stage: string }) {
  const [pending, startTransition] = useTransition();
  const choose = (next: string) => {
    if (next === stage) return;
    startTransition(async () => {
      const form = new FormData();
      form.set('id', projectId);
      form.set('status', next);
      const result = await setProjectStageAction({}, form);
      if (result.error) toast.error(result.error);
      else toast.success(`Moved to ${next}.`);
    });
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={pending}>
          <span className="text-muted-foreground">Stage</span> {stage}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={stage} onValueChange={choose}>
          {projectStages.filter((name) => name !== 'Completed').map((name) => (
            <DropdownMenuRadioItem key={name} value={name}>{name}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
