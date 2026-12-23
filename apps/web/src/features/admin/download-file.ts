import { toIsoDay } from '@oo27/core/time';
import { toast } from 'sonner';

const types = { csv: 'text/csv', json: 'application/json' };

/** Says whether it worked, after telling the admin if it didn't. */
export async function downloadFile(
  name: string,
  content: Promise<string>,
  type: keyof typeof types = 'csv',
) {
  try {
    const blob = new Blob([await content], { type: `${types[type]};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}-${toIsoDay(new Date())}.${type}`;
    link.click();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    toast.error('The file didn’t download. Try again.');
    return false;
  }
}
