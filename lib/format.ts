// Show times in ESE's time zone, whichever server renders the page.
const dateFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' });

export function formatDate(timestamp: string) {
  return dateFormat.format(new Date(timestamp));
}

// Plain dates (no time) are already ESE days, so they're shown without converting.
const dayFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });

export function formatDay(date: string | null) {
  return date ? dayFormat.format(new Date(`${date}T00:00:00Z`)) : null;
}

// Today's date in ESE's time zone, as YYYY-MM-DD, for comparing with due dates.
export function officeToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}
