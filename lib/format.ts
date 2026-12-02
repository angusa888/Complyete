// Dates and times shown in ESE's time zone, whichever server renders the page.
const zone = 'America/New_York';
const dateFormat = new Intl.DateTimeFormat('en-US', { timeZone: zone, month: 'short', day: 'numeric', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en-US', { timeZone: zone, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
// Plain dates (no time) are already ESE days, so they're shown without converting.
const dayFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });

export function formatDate(timestamp: string) {
  return dateFormat.format(new Date(timestamp));
}

export function formatDateTime(timestamp: string) {
  return timeFormat.format(new Date(timestamp));
}

export function formatDay(date: string | null) {
  return date ? dayFormat.format(new Date(`${date}T00:00:00Z`)) : null;
}

// Today's date in ESE's time zone, as YYYY-MM-DD, for comparing with due dates.
export function officeToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date());
}

// The current ESE time as YYYY-MM-DDTHH:MM, the format a datetime-local field takes.
export function officeNow() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

type ProjectName = { office_prefix: string | null; project_number: string | null; title: string };

// "C-0108-06.0", the way the tracker writes a job number.
export function projectNumber(project: ProjectName) {
  return [project.office_prefix, project.project_number].filter(Boolean).join('');
}

// "C-0108-06.0 · 12 Old Harbor Rd", for dropdowns and mixed lists.
export function projectLabel(project: ProjectName) {
  return [projectNumber(project), project.title].filter(Boolean).join(' · ');
}
