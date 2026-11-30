import { getWorkspaceData } from "@/lib/features/workspace";
import {
  createCallAction,
  addCallUpdateAction,
  deleteCallAction,
  deleteCallUpdateAction,
} from "@/app/actions/records";
import { Heading, Card, Empty, ErrorNotice } from "@/components/ui";
import { ActionForm, Field } from "@/components/action-form";
export default async function Calls() {
  const d = await getWorkspaceData();
  return (
    <>
      <Heading
        title="Call log"
        description="Keep original conversations and follow-ups together."
      />
      <ErrorNotice error={d.error} />
      <div className="split">
        <Card title="Recent calls">
          {d.calls.length ? (
            d.calls.map((c) => (
              <div className="details" key={c.id}>
                <strong>{c.caller_name}</strong>{" "}
                <span className="muted">
                  {new Date(c.called_at).toLocaleString()}
                </span>
                {c.deleted_at ? (
                  <p className="notice warning">
                    Deleted {new Date(c.deleted_at).toLocaleString()} by{" "}
                    {d.staff.find((s) => s.id === c.deleted_by)?.display_name ||
                      "staff"}
                    . Original: {c.summary}
                  </p>
                ) : (
                  <>
                    <p>{c.summary}</p>
                    <p className="muted">
                      {c.phone} {c.email}
                    </p>
                    <ActionForm
                      action={deleteCallAction}
                      label="Delete call"
                      confirm="Delete this call? Its history will remain visible."
                    >
                      <input type="hidden" name="id" value={c.id} />
                    </ActionForm>
                  </>
                )}
                {d.callUpdates
                  .filter((u) => u.call_log_id === c.id)
                  .map((u) => (
                    <div className="notice" key={u.id}>
                      <small>
                        {u.deleted_at ? (
                          <>
                            Deleted {new Date(u.deleted_at).toLocaleString()} by{" "}
                            {d.staff.find((s) => s.id === u.deleted_by)
                              ?.display_name || "staff"}{" "}
                            · originally added{" "}
                            {new Date(u.created_at).toLocaleString()} by{" "}
                            {d.staff.find((s) => s.id === u.author_id)
                              ?.display_name || "Staff"}
                          </>
                        ) : (
                          <>
                            {new Date(u.created_at).toLocaleString()} ·{" "}
                            {d.staff.find((s) => s.id === u.author_id)
                              ?.display_name || "Staff"}
                          </>
                        )}
                      </small>
                      <p>
                        {u.deleted_at ? "Deleted follow-up: " : ""}
                        {u.body}
                      </p>
                      {!u.deleted_at && (
                        <ActionForm
                          action={deleteCallUpdateAction}
                          label="Delete follow-up"
                          confirm="Delete this follow-up? Its history will remain visible."
                        >
                          <input type="hidden" name="id" value={u.id} />
                        </ActionForm>
                      )}
                    </div>
                  ))}
                {!c.deleted_at && (
                  <details className="details">
                    <summary>Add follow-up</summary>
                    <ActionForm
                      action={addCallUpdateAction}
                      label="Add follow-up"
                    >
                      <input type="hidden" name="call_log_id" value={c.id} />
                      <Field
                        name="body"
                        label="Update"
                        type="textarea"
                        required
                        wide
                      />
                    </ActionForm>
                  </details>
                )}
              </div>
            ))
          ) : (
            <Empty>No calls recorded yet.</Empty>
          )}
        </Card>
        <Card title="Record a call">
          <ActionForm action={createCallAction} label="Save call">
            <Field name="caller_name" label="Caller" required />
            <Field
              name="called_at"
              label="Call date and time"
              type="datetime-local"
              required
            />
            <Field name="phone" label="Phone" />
            <Field name="email" label="Email" type="email" />
            <Field
              name="client_id"
              label="Client"
              options={d.clients.map((c) => ({
                value: String(c.id),
                label: c.name,
              }))}
            />
            <Field
              name="project_id"
              label="Project"
              options={d.projects.map((p) => ({ value: p.id, label: p.title }))}
            />
            <Field
              name="summary"
              label="Conversation"
              type="textarea"
              required
              wide
            />
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
