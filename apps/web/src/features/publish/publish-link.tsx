import { buttonVariants } from '@oo27/ui/components/button';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { RocketIcon } from 'lucide-react';
import { publishOptions, useCountAfterSaving } from './queries.ts';

export function PublishLink() {
  useCountAfterSaving();
  const { data } = useQuery(publishOptions());
  const count = data?.changes.length ?? 0;
  return (
    <Link to="/admin/publish" className={buttonVariants()}>
      <RocketIcon data-icon="inline-start" />
      Publish
      {count > 0 && (
        <span className="min-w-5 rounded-full bg-primary-foreground px-1.5 text-center text-primary text-xs leading-5 tabular-nums">
          {count > 99 ? '99+' : count}
          <span className="sr-only"> {count === 1 ? 'change' : 'changes'} waiting</span>
        </span>
      )}
    </Link>
  );
}
