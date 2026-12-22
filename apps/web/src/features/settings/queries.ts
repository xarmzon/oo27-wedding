import type { SaveSettingsInput } from '@oo27/core/settings';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { isRefused } from '@/features/admin/is-refused.ts';
import { getSettings, saveSettings } from '@/server/admin/settings.ts';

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
