import { CheckboxGroup, Field } from '@/components/action-form';
import type { Tables } from '@/lib/database.types';

type Option = { value: string; label: string };

export const taskCategories = [
  { value: 'fieldwork', label: 'Fieldwork' },
  { value: 'paperwork', label: 'Paperwork' },
  { value: 'other', label: 'Other' },
];
const taskStatuses = ['To do', 'In progress', 'Blocked', 'Awaiting paperwork', 'Completed'].map((status) => ({ value: status, label: status }));

// Used by Add task and Edit task.
export function TaskFields({ task, parents = [], staff, assigned = [] }: {
  task?: Tables<'tasks'>;
  parents?: Option[]; // top-level tasks a new task can sit under
  staff: Option[];
  assigned?: string[];
}) {
  return (
    <>
      <Field name="title" label="Task" required wide defaultValue={task?.title} />
      <Field name="category" label="Type" required options={taskCategories} defaultValue={task?.category ?? 'fieldwork'} />
      <Field name="due_date" label="Due" type="date" defaultValue={task?.due_date ?? ''} />
      {task ? (
        <Field name="status" label="Status" options={taskStatuses} defaultValue={task.status} />
      ) : (
        parents.length > 0 && <Field name="parent_task_id" label="Part of" options={parents} hint="Optional. Makes this a subtask." />
      )}
      <Field name="description" label="Notes" type="textarea" defaultValue={task?.description ?? ''} />
      {staff.length > 0 && (
        <>
          <input type="hidden" name="staff_ids_present" value="1" />
          <CheckboxGroup name="staff_ids" label="Assigned to" options={staff} defaultValue={assigned} />
        </>
      )}
    </>
  );
}
