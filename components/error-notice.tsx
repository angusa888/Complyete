// A page-level error, such as data that failed to load.
export function ErrorNotice({ error }: { error?: string | null }) {
  if (!error) return null;
  return <p className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive" role="alert">{error}</p>;
}
