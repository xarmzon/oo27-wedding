import { buttonVariants } from '@oo27/ui/components/button';
import { ExternalLinkIcon } from 'lucide-react';
import { ComingSoon } from './coming-soon.tsx';

export function DashboardPage() {
  return (
    <div className="grid gap-4">
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        className={buttonVariants({ variant: 'outline', className: 'justify-self-end' })}
      >
        <ExternalLinkIcon data-icon="inline-start" />
        View site
      </a>
      <ComingSoon>The guest numbers and charts will be here.</ComingSoon>
    </div>
  );
}
