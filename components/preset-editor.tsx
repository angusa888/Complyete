'use client';

import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { selectClass } from '@/components/action-form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export type IntakeField = { id: string; label: string; type: string; required: boolean; options?: string[]; position?: number };
export type Requirement = { label: string; category?: string | null; requires_signed?: boolean; is_required?: boolean };
type Item = { id: string; preset_task_id: string; parent_item_id?: string | null; position: number };
type Task = { id: string; name: string; archived_at?: string | null };

const answerTypes = { text: 'Short text', textarea: 'Long text', number: 'Number', date: 'Date', select: 'Choice', boolean: 'Yes / no' };
const documentCategories = ['Proposal', 'Transmittal', 'Filings', 'Permits', 'Compliance docs', 'Other'];

function capitalized(label: string) {
  return label.replace(/\p{L}/u, (letter) => letter.toLocaleUpperCase());
}

const replaceAt = <T,>(list: T[], index: number, changes: Partial<T>) => list.map((item, at) => (at === index ? { ...item, ...changes } : item));
const removeAt = <T,>(list: T[], index: number) => list.filter((_, at) => at !== index);
const move = <T,>(list: T[], index: number, direction: number) => {
  const next = [...list];
  [next[index], next[index + direction]] = [next[index + direction], next[index]];
  return next;
};

// One list in the editor: a title with a count, its rows, and an Add button.
function EditorList({ title, count, addLabel, onAdd, empty, children }: {
  title: string;
  count: number;
  addLabel: string;
  onAdd: () => void;
  empty: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border">
      <div className="flex items-center justify-between gap-2 border-b py-1.5 pr-1.5 pl-3">
        <h3 className="text-sm font-medium">{title} <span className="font-normal text-muted-foreground">{count}</span></h3>
        <Button type="button" variant="ghost" size="sm" onClick={onAdd}><Plus />{addLabel}</Button>
      </div>
      {count ? <div className="divide-y">{children}</div> : <p className="px-3 py-3 text-sm text-muted-foreground">{empty}</p>}
    </section>
  );
}

function RowButtons({ index, count, onMove, onRemove, what }: {
  index: number;
  count: number;
  onMove?: (direction: number) => void;
  onRemove: () => void;
  what: string;
}) {
  return (
    <div className="flex shrink-0 items-center">
      {onMove && <>
        <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={`Move ${what} up`} disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp /></Button>
        <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={`Move ${what} down`} disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown /></Button>
      </>}
      <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={`Remove ${what}`} onClick={onRemove}><X /></Button>
    </div>
  );
}

function Tick({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-2 text-sm whitespace-nowrap">
      <Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      {children}
    </label>
  );
}

// Intake questions, required documents (task presets) and the tasks in a group. Saved as JSON in hidden fields.
export function PresetEditor({ fields = [], requirements, items, tasks = [] }: {
  fields?: IntakeField[];
  requirements?: Requirement[];
  items?: Item[];
  tasks?: Task[];
}) {
  const [questions, setQuestions] = useState(fields);
  const [documents, setDocuments] = useState(requirements ?? []);
  const [groupTasks, setGroupTasks] = useState(items ?? []);
  const activeTasks = tasks.filter((task) => !task.archived_at);
  const taskById = new Map(tasks.map((task) => [task.id, task]));

  return (
    <div className="grid gap-4 sm:col-span-2">
      {items !== undefined && <>
        <input type="hidden" name="items" value={JSON.stringify(groupTasks.map((item, position) => ({ ...item, position })))} />
        <EditorList title="Tasks in this group" count={groupTasks.length} addLabel="Add task" empty="No tasks yet."
          onAdd={() => setGroupTasks([...groupTasks, { id: crypto.randomUUID(), preset_task_id: '', position: groupTasks.length }])}>
          {groupTasks.map((item, index) => {
            const task = taskById.get(item.preset_task_id);
            return (
              <div key={item.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <select data-slot="native-select" aria-label="Task" required value={item.preset_task_id} className={cn(selectClass, 'min-w-40 flex-1')}
                  onChange={(event) => setGroupTasks(replaceAt(groupTasks, index, { preset_task_id: event.target.value }))}>
                  <option value="">Pick a task preset…</option>
                  {task?.archived_at && <option value={task.id} disabled>{capitalized(task.name)} (archived)</option>}
                  {activeTasks.map((option) => <option key={option.id} value={option.id}>{capitalized(option.name)}</option>)}
                </select>
                <select data-slot="native-select" aria-label="Under task" value={item.parent_item_id ?? ''} className={cn(selectClass, 'min-w-40 flex-1')}
                  onChange={(event) => setGroupTasks(replaceAt(groupTasks, index, { parent_item_id: event.target.value || null }))}>
                  <option value="">Top-level task</option>
                  {groupTasks.slice(0, index).filter((parent) => !parent.parent_item_id).map((parent) => (
                    <option key={parent.id} value={parent.id}>Under {capitalized(taskById.get(parent.preset_task_id)?.name ?? 'task')}</option>
                  ))}
                </select>
                <RowButtons what="task" index={index} count={groupTasks.length}
                  onMove={(direction) => setGroupTasks(move(groupTasks, index, direction))}
                  onRemove={() => setGroupTasks(removeAt(groupTasks, index))} />
              </div>
            );
          })}
        </EditorList>
      </>}

      <input type="hidden" name="intake_fields" value={JSON.stringify(questions.map((field, position) => ({ ...field, position })))} />
      <EditorList title="Intake questions" count={questions.length} addLabel="Add question" empty="No questions. Add one to collect details when this preset is applied."
        onAdd={() => setQuestions([...questions, { id: crypto.randomUUID(), label: '', type: 'text', required: false }])}>
        {questions.map((field, index) => (
          <div key={field.id} className="grid gap-2 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <Input aria-label="Question" placeholder="Question" required value={field.label} className="min-w-40 flex-1"
                onChange={(event) => setQuestions(replaceAt(questions, index, { label: event.target.value }))} />
              <select data-slot="native-select" aria-label="Answer type" value={field.type} className={cn(selectClass, 'w-32')}
                onChange={(event) => setQuestions(replaceAt(questions, index, { type: event.target.value }))}>
                {Object.entries(answerTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <Tick checked={field.required} onChange={(required) => setQuestions(replaceAt(questions, index, { required }))}>Required</Tick>
              <RowButtons what="question" index={index} count={questions.length}
                onMove={(direction) => setQuestions(move(questions, index, direction))}
                onRemove={() => setQuestions(removeAt(questions, index))} />
            </div>
            {field.type === 'select' && (
              <Textarea aria-label="Choices, one per line" placeholder="Choices, one per line" value={(field.options ?? []).join('\n')}
                onChange={(event) => setQuestions(replaceAt(questions, index, { options: event.target.value.split('\n') }))} />
            )}
          </div>
        ))}
      </EditorList>

      {requirements !== undefined && <>
        <input type="hidden" name="document_requirements" value={JSON.stringify(documents)} />
        <EditorList title="Required documents" count={documents.length} addLabel="Add document" empty="No documents required."
          onAdd={() => setDocuments([...documents, { label: '', is_required: true, requires_signed: false }])}>
          {documents.map((document, index) => (
            <div key={index} className="flex flex-wrap items-center gap-2 px-3 py-2">
              <Input aria-label="Document" placeholder="Document, e.g. Signed proposal" required value={document.label} className="min-w-40 flex-1"
                onChange={(event) => setDocuments(replaceAt(documents, index, { label: event.target.value }))} />
              <select data-slot="native-select" aria-label="Category" value={document.category ?? ''} className={cn(selectClass, 'w-36')}
                onChange={(event) => setDocuments(replaceAt(documents, index, { category: event.target.value }))}>
                <option value="">Any category</option>
                {documentCategories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              <Tick checked={!!document.requires_signed} onChange={(requires_signed) => setDocuments(replaceAt(documents, index, { requires_signed }))}>Signed</Tick>
              <Tick checked={!!document.is_required} onChange={(is_required) => setDocuments(replaceAt(documents, index, { is_required }))}>Required</Tick>
              <RowButtons what="document" index={index} count={documents.length} onRemove={() => setDocuments(removeAt(documents, index))} />
            </div>
          ))}
        </EditorList>
      </>}
    </div>
  );
}

// A project's answers to its presets' intake questions, saved as one JSON field.
export function IntakeAnswers({ fields, answers }: { fields: IntakeField[]; answers: Record<string, unknown> }) {
  const [values, setValues] = useState(answers);
  const id = useId();
  const set = (key: string, value: unknown) => setValues({ ...values, [key]: value });
  if (!fields.length) return <p className="text-sm text-muted-foreground sm:col-span-2">This preset has no intake questions.</p>;

  return <>
    <input type="hidden" name="intake_answers" value={JSON.stringify(values)} />
    {fields.map((field) => {
      const fieldId = `${id}-${field.id}`;
      const value = values[field.id];
      return (
        <div key={field.id} className={cn('grid content-start gap-1.5', field.type === 'textarea' && 'sm:col-span-2')}>
          <Label htmlFor={fieldId}>
            {field.label}
            {field.required && <span className="font-normal text-muted-foreground">(needed to finish)</span>}
          </Label>
          {field.type === 'boolean' ? (
            <select data-slot="native-select" id={fieldId} className={selectClass} value={value === true ? 'true' : value === false ? 'false' : ''}
              onChange={(event) => set(field.id, event.target.value === '' ? null : event.target.value === 'true')}>
              <option value="">Not answered</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          ) : field.type === 'select' ? (
            <select data-slot="native-select" id={fieldId} className={selectClass} value={String(value ?? '')} onChange={(event) => set(field.id, event.target.value)}>
              <option value="">Select…</option>
              {(field.options ?? []).filter(Boolean).map((option) => <option key={option} value={option}>{capitalized(option)}</option>)}
            </select>
          ) : field.type === 'textarea' ? (
            <Textarea id={fieldId} value={String(value ?? '')} onChange={(event) => set(field.id, event.target.value)} />
          ) : (
            <Input id={fieldId} type={field.type} value={String(value ?? '')}
              onChange={(event) => set(field.id, field.type === 'number' && event.target.value !== '' ? Number(event.target.value) : event.target.value)} />
          )}
        </div>
      );
    })}
  </>;
}

// Pick a preset to apply to a project, then answer its intake questions.
export function PresetSelection({ presets }: { presets: { id: string; name: string; type: string; fields: IntakeField[] }[] }) {
  const [presetId, setPresetId] = useState('');
  const id = useId();
  const selected = presets.find((preset) => preset.id === presetId);
  return <>
    <div className="grid gap-1.5 sm:col-span-2">
      <Label htmlFor={id}>Preset<span className="-ml-1 text-destructive" aria-hidden="true">*</span></Label>
      <select data-slot="native-select" id={id} name="preset_id" required value={presetId} className={selectClass} onChange={(event) => setPresetId(event.target.value)}>
        <option value="">Select…</option>
        <optgroup label="Groups (a whole list of tasks)">
          {presets.filter((preset) => preset.type === 'group').map((preset) => <option key={preset.id} value={preset.id}>{capitalized(preset.name)}</option>)}
        </optgroup>
        <optgroup label="Single tasks">
          {presets.filter((preset) => preset.type === 'task').map((preset) => <option key={preset.id} value={preset.id}>{capitalized(preset.name)}</option>)}
        </optgroup>
      </select>
    </div>
    <input type="hidden" name="preset_type" value={selected?.type ?? ''} />
    {selected && <IntakeAnswers key={presetId} fields={selected.fields} answers={{}} />}
  </>;
}
