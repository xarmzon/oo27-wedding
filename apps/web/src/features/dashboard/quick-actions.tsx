import { orderSearchSchema } from '@oo27/core/aso-ebi';
import { signupSearchSchema } from '@oo27/core/signups';
import { Button, buttonVariants } from '@oo27/ui/components/button';
import { CopyIcon, DownloadIcon, ExternalLinkIcon } from 'lucide-react';
import { exportOrders } from '@/server/admin/aso-ebi.ts';
import { downloadFile } from '../admin/download-file.ts';
import { copyWhatsappNumbers, downloadCsv } from '../guests/take-out.ts';

const everyGuest = signupSearchSchema.parse({});
const everyOrder = orderSearchSchema.parse({});

export function QuickActions() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <Button
        variant="outline"
        aria-label="Copy numbers for WhatsApp updates"
        onClick={() => copyWhatsappNumbers({ search: everyGuest })}
      >
        <CopyIcon />
        Copy numbers
      </Button>
      <Button variant="outline" onClick={() => downloadCsv({ search: everyGuest })}>
        <DownloadIcon />
        Export guests
      </Button>
      <Button
        variant="outline"
        onClick={() => downloadFile('aso-ebi-orders', exportOrders({ data: everyOrder }))}
      >
        <DownloadIcon />
        Export orders
      </Button>
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        className={buttonVariants({ variant: 'outline', className: 'sm:ml-auto' })}
      >
        <ExternalLinkIcon />
        View site
      </a>
    </div>
  );
}
