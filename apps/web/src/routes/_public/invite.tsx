import { createFileRoute } from '@tanstack/react-router';
import { Invite } from '@/features/invite/invite.tsx';
import { pageHead } from '@/features/site/page-head.ts';
import { useOffline } from '@/features/site/use-offline.ts';
import { getHome } from '@/server/home.ts';

export const Route = createFileRoute('/_public/invite')({
  loader: () => getHome(),
  head: ({ loaderData }) => (loaderData ? pageHead('/invite', loaderData) : {}),
  component: InvitePage,
});

function InvitePage() {
  useOffline();
  return <Invite {...Route.useLoaderData()} />;
}
