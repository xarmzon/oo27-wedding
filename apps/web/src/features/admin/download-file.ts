import { toIsoDay } from '@oo27/core/time';
import { toast } from 'sonner';

export async function downloadFile(name: string, csv: Promise<string>) {
  try {
    const url = URL.createObjectURL(new Blob([await csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}-${toIsoDay(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  } catch {
    toast.error('The file didn’t download. Try again.');
  }
}
