import type { DangerAction } from '@oo27/core/danger';
import type { SaveSettingsInput } from '@oo27/core/settings';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { anonymiseGuests, exportAll, getDangerZone, purgeSamples } from '@/server/admin/danger.ts';
import { getSettings, saveSettings } from '@/server/admin/settings.ts';
import { downloadFile } from '../admin/download-file.ts';

export const settingsOptions = () =>
  queryOptions({
    queryKey: ['settings'],
    queryFn: () => getSettings(),
    retry: (failures, error) => !isRefused(error) && failures < 2,
    throwOnError: true,
  });

export function useSaveSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SaveSettingsInput) => saveSettings({ data }),
    onSuccess: () => toast.success('Settings saved'),
    onError: () => toast.error('That didn’t save. Check your connection and try again.'),
    // Aso-ebi, Content and Games all read some of these.
    onSettled: () => queryClient.invalidateQueries(),
  });
}

export const dangerOptions = () =>
  queryOptions({
    queryKey: ['settings', 'danger'],
    queryFn: () => getDangerZone(),
    retry: (failures, error) => !isRefused(error) && failures < 2,
    throwOnError: (_, query) => query.state.data === undefined,
  });
export type DangerZoneData = Awaited<ReturnType<typeof getDangerZone>>;

/** Gives back whether it worked, so the dialog stays open when it didn't. */
export function useDangerAction(action: DangerAction) {
  const queryClient = useQueryClient();
  return async (data: { word: string }) => {
    if (action === 'export') return downloadFile('oo27-all-data', exportAll({ data }), 'json');
    try {
      await (action === 'purge' ? purgeSamples({ data }) : anonymiseGuests({ data }));
      toast.success(action === 'purge' ? 'Sample data deleted' : 'Guests anonymised');
      return true;
    } catch {
      toast.error('That didn’t work, and nothing was deleted. Try again.');
      return false;
    } finally {
      // Every screen shows some of what was just deleted.
      await queryClient.invalidateQueries();
    }
  };
}
