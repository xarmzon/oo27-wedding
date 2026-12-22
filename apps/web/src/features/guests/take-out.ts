import type { SignupSearch } from '@oo27/core/signups';
import { toast } from 'sonner';
import { downloadFile } from '@/features/admin/download-file.ts';
import { exportSignups, whatsappNumbers } from '@/server/admin/signups.ts';

type Chosen = { search: SignupSearch; ids?: string[] };

export const downloadCsv = (data: Chosen) => downloadFile('guests', exportSignups({ data }));

class NoNumbers extends Error {}

export async function copyWhatsappNumbers(data: Chosen) {
  let copied = 0;
  const text = whatsappNumbers({ data }).then((numbers) => {
    if (numbers.length === 0) throw new NoNumbers();
    copied = numbers.length;
    return new Blob([numbers.join('\n')], { type: 'text/plain' });
  });
  try {
    // Safari only allows copying straight after a tap, so hand it the numbers as a promise.
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]);
    toast.success(copied === 1 ? '1 number copied' : `${copied} numbers copied`);
  } catch {
    const none = await text.then(
      () => false,
      (error) => error instanceof NoNumbers,
    );
    toast.error(
      none ? 'None of these guests agreed to WhatsApp updates' : 'The numbers weren’t copied',
    );
  }
}
