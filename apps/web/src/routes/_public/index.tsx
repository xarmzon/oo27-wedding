import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_public/')({
  head: () => ({
    meta: [
      { title: 'Sayo & Kayode · 26 June 2027' },
      {
        name: 'description',
        content:
          'Save the date! Oluwasayofunmi & Oluwakayode are getting married on Saturday, 26 June 2027 in Akure.',
      },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <main className="grid min-h-svh place-content-center gap-3 p-6 text-center">
      <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
        Save the date for the wedding of
      </p>
      <h1 className="text-balance font-bold text-3xl text-primary leading-[1.1] tracking-[-0.03em] md:text-5xl">
        Oluwasayofunmi &amp; Oluwakayode
      </h1>
      <p className="text-lg">
        <time dateTime="2027-06-26">Saturday, 26 June 2027</time> · Akure, Ondo State
      </p>
      <p className="text-muted-foreground">#OOBecomingAdelolas27</p>
    </main>
  );
}
