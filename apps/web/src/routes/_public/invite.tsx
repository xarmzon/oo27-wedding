import { createFileRoute } from '@tanstack/react-router';
import { Invite } from '@/features/invite/invite.tsx';
import { pageHead } from '@/features/site/page-head.ts';
import { getHome } from '@/server/home.ts';

export const Route = createFileRoute('/_public/invite')({
  loader: () => getHome(),
  head: ({ loaderData }) => (loaderData ? pageHead('/invite', loaderData) : {}),
  component: InvitePage,
});

function InvitePage() {
  return <Invite {...Route.useLoaderData()} />;
}
