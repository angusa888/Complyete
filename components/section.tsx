// A titled box on a detail page. The body has no padding, so lists can run edge to edge.
export function Section({ title, count, actions, children }: {
  title: string;
  count?: number;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex min-h-12 items-center justify-between gap-2 border-b px-4 py-2">
        <h2 className="text-sm font-semibold">
          {title}
          {count != null && <span className="ml-1.5 font-normal text-muted-foreground">{count}</span>}
        </h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
