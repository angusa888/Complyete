import Link from 'next/link';
import { getWorkspaceData } from '@/lib/features/workspace';
import { Card, Empty, ErrorNotice, Heading, ProjectLink } from '@/components/ui';

export default async function Overview() {
  const { deadlines, error, projects, tasks } = await getWorkspaceData();
  const today = new Date().toISOString().slice(0, 10);
  const open = deadlines.filter(deadline => !deadline.satisfied_at && !deadline.archived_at)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  const due = open.filter(deadline => deadline.due_date <= today);
  const openTasks = tasks.filter(task => task.status !== 'Completed' && !task.archived_at);

  return <>
    <div className="overview-hero">
      <Heading title="Good work starts here." description="Keep projects moving and paperwork on track."/>
      <Link className="button secondary" href="/projects">Browse projects <span aria-hidden="true">↗</span></Link>
    </div>
    <ErrorNotice error={error}/>
    <div className="card-grid overview-metrics">
      <Card title="Open deadlines">
        <div className="metric">{open.length}</div>
        <span className="muted">Permit and final sign-off dates</span>
      </Card>
      <Card title="Due or overdue">
        <div className={due.length ? 'metric metric-alert' : 'metric'}>{due.length}</div>
        <span className="muted">Dates needing attention</span>
      </Card>
      <Card title="Open tasks">
        <div className="metric">{openTasks.length}</div>
        <span className="muted">Across your workspace</span>
      </Card>
    </div>
    <div className="split overview-details">
      <Card title="Upcoming deadlines">
        {open.length ? <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Deadline</th><th>Project</th><th>Due</th></tr></thead>
            <tbody>{open.slice(0, 8).map(deadline => (
              <tr key={deadline.id}>
                <td>{deadline.label}</td>
                <td><ProjectLink id={deadline.project_id} title={projects.find(project => project.id === deadline.project_id)?.title || 'View project'}/></td>
                <td><span className={deadline.due_date <= today ? 'badge alert' : 'badge'}>{deadline.due_date}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div> : <Empty>No open deadlines yet. Add one from a project to start tracking paperwork.</Empty>}
      </Card>
      <Card title="Quick access">
        <p className="muted">Find the details you need to move work forward.</p>
        <div className="stack" style={{ marginTop: 18 }}>
          <Link className="button secondary" href="/clients">Browse clients</Link>
          <Link className="button secondary" href="/presets">Manage presets</Link>
          <Link className="button secondary" href="/documents">View documents</Link>
        </div>
      </Card>
    </div>
  </>;
}
