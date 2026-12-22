/** Stands in for a section until it is built. */
export function ComingSoon({ children }: { children: string }) {
  return (
    <div className="grid justify-items-center gap-2 rounded-3xl border border-dashed bg-card px-6 py-16 text-center">
      <h2 className="font-semibold text-lg">Not built yet</h2>
      <p className="max-w-md text-balance text-muted-foreground">{children}</p>
    </div>
  );
}
