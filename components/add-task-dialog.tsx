import { Plus } from 'lucide-react';
import { createTaskAction } from '@/app/actions/records';
import { Field } from '@/components/action-form';
import { FormDialog } from '@/components/form-dialog';
import { TaskFields } from '@/components/task-fields';
import { Button } from '@/components/ui/button';

type Option = { value: string; label: string };

// Add task from somewhere that isn't a project page (Tasks, a client), so it asks which project it's for.
export function AddTaskDialog({ projects, staff, primary = false }: {
  projects: Option[];
  staff: Option[];
  primary?: boolean; // the page's main button, rather than a small one on a section
}) {
  return (
    <FormDialog
      trigger={<Button variant={primary ? 'default' : 'outline'} size={primary ? 'default' : 'sm'}><Plus />Add task</Button>}
      title="New task"
      action={createTaskAction}
      label="Add task"
    >
      <Field name="project_id" label="Project" required wide options={projects} defaultValue={projects.length === 1 ? projects[0].value : undefined} />
      <TaskFields staff={staff} />
    </FormDialog>
  );
}
