import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/admin/')({ component: AdminHome });

function AdminHome() {
  return (
    <main className="grid min-h-svh place-content-center gap-2 p-6 text-center">
      <h1 className="font-bold text-3xl tracking-tight">Admin</h1>
      <p className="text-muted-foreground">The dashboard arrives in Phase 1.</p>
    </main>
  );
}
