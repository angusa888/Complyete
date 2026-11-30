'use client';

import { useState, type ReactNode } from 'react';
import styles from './presets.module.css';

export type IntakeField = { id: string; label: string; type: string; required: boolean; options?: string[]; position?: number };
export type Requirement = { label: string; category?: string | null; requires_signed?: boolean; is_required?: boolean };
type Item = { id: string; preset_task_id: string; parent_item_id?: string | null; position: number };
type Task = { id: string; name: string; archived_at?: string | null };

const types = {
  text: 'Short text',
  textarea: 'Long text',
  number: 'Number',
  date: 'Date',
  select: 'Choice',
  boolean: 'Yes / no',
};
const categories = ['Proposal', 'Transmittal', 'Filings', 'Permits', 'Compliance docs', 'Other'];

function capitalized(label: string) {
  return label.replace(/\p{L}/u, letter => letter.toLocaleUpperCase());
}

export function TaskPresetPicker({ presets }: {
  presets: { id: string; name: string; category: string; archived: boolean; editor: ReactNode }[];
}) {
  const [selectedId, setSelectedId] = useState('');

  return <>
    <label className={`field ${styles.taskPicker}`}>
      <span>Choose a task preset</span>
      <select value={selectedId} onChange={event => setSelectedId(event.target.value)}>
        <option value="">Select a task preset…</option>
        {presets.map(preset => (
          <option key={preset.id} value={preset.id}>
            {capitalized(preset.name)} · {preset.category}{preset.archived ? ' · Archived' : ''}
          </option>
        ))}
      </select>
    </label>
    {presets.map(preset => (
      <div key={preset.id} className={styles.taskPanel} hidden={selectedId !== preset.id}>
        {preset.editor}
      </div>
    ))}
  </>;
}

function replaceAt<T>(list: T[], index: number, changes: Partial<T>) {
  return list.map((item, position) => position === index ? { ...item, ...changes } : item);
}

function removeAt<T>(list: T[], index: number) {
  return list.filter((_, position) => position !== index);
}

function move<T>(list: T[], index: number, direction: number) {
  const next = [...list];
  const to = index + direction;
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

function EditorSection({ title, count, addLabel, onAdd, children }: {
  title: string;
  count: number;
  addLabel: string;
  onAdd: () => void;
  children: ReactNode;
}) {
  return <details className={styles.editorSection} onInvalidCapture={event => { event.currentTarget.open = true; }}>
    <summary className={styles.summary}>
      <span className={styles.summaryName}>{title}</span>
      <span className={styles.metadata}>{count}</span>
    </summary>
    <div className={styles.editorBody}>
      {children}
      <button type="button" className="secondary" onClick={onAdd}>{addLabel}</button>
    </div>
  </details>;
}

function RowActions({ onMove, onRemove, index, count }: {
  onMove?: (direction: number) => void;
  onRemove: () => void;
  index: number;
  count: number;
}) {
  return <div className={styles.rowActions}>
    {onMove && <>
      <button type="button" className="secondary" disabled={index === 0} onClick={() => onMove(-1)}>Move up</button>
      <button type="button" className="secondary" disabled={index === count - 1} onClick={() => onMove(1)}>Move down</button>
    </>}
    <button type="button" className="secondary" onClick={onRemove}>Remove</button>
  </div>;
}

export function PresetEditor({ fields = [], requirements, items, tasks = [] }: {
  fields?: IntakeField[];
  requirements?: Requirement[];
  items?: Item[];
  tasks?: Task[];
}) {
  const [questions, setQuestions] = useState(fields);
  const [documents, setDocuments] = useState(requirements ?? []);
  const [groupTasks, setGroupTasks] = useState(items ?? []);
  const activeTasks = tasks.filter(task => !task.archived_at);
  const taskNames = new Map(tasks.map(task => [task.id, task]));

  return <div className={styles.editor}>
    <input type="hidden" name="intake_fields" value={JSON.stringify(questions.map((field, position) => ({ ...field, position })))}/>
    <EditorSection title="Intake questions" count={questions.length} addLabel="Add question"
      onAdd={() => setQuestions([...questions, { id: crypto.randomUUID(), label: '', type: 'text', required: false }])}>
      {questions.map((field, index) => (
        <div className={styles.editorRow} key={field.id}>
          <div className="form-grid">
            <label className="field">Question label
              <input value={field.label} required onChange={event => setQuestions(replaceAt(questions, index, { label: event.target.value }))}/>
            </label>
            <label className="field">Answer type
              <select value={field.type} onChange={event => setQuestions(replaceAt(questions, index, { type: event.target.value }))}>
                {Object.entries(types).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {field.type === 'select' && <label className="field wide">Choices, one per line
              <textarea value={(field.options ?? []).join('\n')} onChange={event => setQuestions(replaceAt(questions, index, { options: event.target.value.split('\n') }))}/>
            </label>}
            <div className={styles.checkboxes}>
              <label><input type="checkbox" checked={field.required} onChange={event => setQuestions(replaceAt(questions, index, { required: event.target.checked }))}/> Required</label>
            </div>
          </div>
          <RowActions index={index} count={questions.length} onMove={direction => setQuestions(move(questions, index, direction))}
            onRemove={() => setQuestions(removeAt(questions, index))}/>
        </div>
      ))}
    </EditorSection>

    {requirements !== undefined && <>
      <input type="hidden" name="document_requirements" value={JSON.stringify(documents)}/>
      <EditorSection title="Required documents" count={documents.length} addLabel="Add document requirement"
        onAdd={() => setDocuments([...documents, { label: '', is_required: true, requires_signed: false }])}>
        {documents.map((document, index) => (
          <div className={styles.editorRow} key={index}>
            <div className="form-grid">
              <label className="field">Document description
                <input value={document.label} required onChange={event => setDocuments(replaceAt(documents, index, { label: event.target.value }))}/>
              </label>
              <label className="field">Category
                <select value={document.category ?? ''} onChange={event => setDocuments(replaceAt(documents, index, { category: event.target.value }))}>
                  <option value="">Any category</option>
                  {categories.map(category => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>
              <div className={styles.checkboxes}>
                <label><input type="checkbox" checked={!!document.requires_signed}
                  onChange={event => setDocuments(replaceAt(documents, index, { requires_signed: event.target.checked }))}/> Signed document</label>
                <label><input type="checkbox" checked={!!document.is_required}
                  onChange={event => setDocuments(replaceAt(documents, index, { is_required: event.target.checked }))}/> Required</label>
              </div>
            </div>
            <RowActions index={index} count={documents.length} onRemove={() => setDocuments(removeAt(documents, index))}/>
          </div>
        ))}
      </EditorSection>
    </>}

    {items !== undefined && <>
      <input type="hidden" name="items" value={JSON.stringify(groupTasks.map((item, position) => ({ ...item, position })))}/>
      <EditorSection title="Group tasks" count={groupTasks.length} addLabel="Add task"
        onAdd={() => setGroupTasks([...groupTasks, { id: crypto.randomUUID(), preset_task_id: '', position: groupTasks.length }])}>
        {groupTasks.map((item, index) => {
          const task = taskNames.get(item.preset_task_id);
          return <div className={styles.editorRow} key={item.id}>
            <div className="form-grid">
              <label className="field">Task
                <select value={item.preset_task_id} required
                  onChange={event => setGroupTasks(replaceAt(groupTasks, index, { preset_task_id: event.target.value }))}>
                  <option value="">Select task…</option>
                  {task?.archived_at && <option value={task.id} disabled>{capitalized(task.name)} (archived)</option>}
                  {activeTasks.map(task => <option key={task.id} value={task.id}>{capitalized(task.name)}</option>)}
                </select>
              </label>
              <label className="field">Parent task (optional)
                <select value={item.parent_item_id ?? ''}
                  onChange={event => setGroupTasks(replaceAt(groupTasks, index, { parent_item_id: event.target.value || null }))}>
                  <option value="">No parent</option>
                  {groupTasks.slice(0, index).filter(parent => !parent.parent_item_id).map(parent => (
                    <option key={parent.id} value={parent.id}>{capitalized(taskNames.get(parent.preset_task_id)?.name ?? 'Task')}</option>
                  ))}
                </select>
              </label>
            </div>
            <RowActions index={index} count={groupTasks.length} onMove={direction => setGroupTasks(move(groupTasks, index, direction))}
              onRemove={() => setGroupTasks(removeAt(groupTasks, index))}/>
          </div>;
        })}
      </EditorSection>
    </>}
  </div>;
}
export function IntakeAnswers({fields,answers}:{fields:IntakeField[];answers:Record<string,unknown>}){const [values,setValues]=useState(answers);return <div className="field wide"><input type="hidden" name="intake_answers" value={JSON.stringify(values)}/>{fields.length?fields.map(f=><label className="field" key={f.id}>{f.label}{f.required?' (required for completion)':''}{f.type==='boolean'?<select value={values[f.id]===true?'true':values[f.id]===false?'false':''} onChange={e=>setValues({...values,[f.id]:e.target.value===''?null:e.target.value==='true'})}><option value="">Not answered</option><option value="true">Yes</option><option value="false">No</option></select>:f.type==='select'?<select value={String(values[f.id]??'')} onChange={e=>setValues({...values,[f.id]:e.target.value})}><option value="">Select…</option>{(f.options||[]).map(o=><option key={o} value={o}>{capitalized(o)}</option>)}</select>:f.type==='textarea'?<textarea value={String(values[f.id]??'')} onChange={e=>setValues({...values,[f.id]:e.target.value})}/>:<input type={f.type} value={String(values[f.id]??'')} onChange={e=>setValues({...values,[f.id]:f.type==='number'&&e.target.value!==''?Number(e.target.value):e.target.value})}/>}</label>):<p className="muted">This preset has no intake questions.</p>}</div>}
export function PresetSelection({presets}:{presets:{id:string;name:string;type:string;fields:IntakeField[]}[]}){const [id,setId]=useState('');const selected=presets.find(p=>p.id===id);return <><label className="field wide">Preset<select name="preset_id" value={id} onChange={e=>setId(e.target.value)} required><option value="">Select…</option>{presets.map(p=><option value={p.id} key={p.id}>{capitalized(p.type)}: {p.name}</option>)}</select></label><input type="hidden" name="preset_type" value={selected?.type||''}/>{selected&&<IntakeAnswers key={id} fields={selected.fields} answers={{}}/>}</>}
