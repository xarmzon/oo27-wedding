import { buttonVariants } from '@oo27/ui/components/button';
import { Link } from '@tanstack/react-router';
import { ArrowLeftIcon } from 'lucide-react';

export const BlockHeader = ({ title }: { title: string }) => (
  <div className="flex items-center gap-2">
    <Link
      to="/admin/content"
      aria-label="Back to all content"
      className={buttonVariants({ variant: 'ghost', size: 'icon', className: '-ml-2' })}
    >
      <ArrowLeftIcon />
    </Link>
    <h2 className="font-semibold text-lg">{title}</h2>
  </div>
);
