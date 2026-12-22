import type { PhotoPurpose } from '@oo27/core/photos';
import { queryOptions, useQueryClient } from '@tanstack/react-query';
import { isRefused } from '@/features/admin/is-refused.ts';
import { getStorage, uploadPhoto } from '@/server/admin/photos.ts';
import { cropForSharing, shrinkPhoto } from './shrink-photo.ts';

const storageKey = ['storage'] as const;

export const storageOptions = () =>
  queryOptions({
    queryKey: storageKey,
    queryFn: () => getStorage(),
    retry: (failures, error) => !isRefused(error) && failures < 2,
    throwOnError: true,
  });

const problems = {
  full: 'Your photo space is full. Remove some photos, and the space comes back in a day or two.',
  invalid: 'That photo couldn’t be used. Try another one.',
};

/** For a PhotoField. Every error it throws has a message for the person. */
export function useUpload(purpose: PhotoPurpose) {
  const queryClient = useQueryClient();
  return async (file: File) => {
    const photo = await (purpose === 'share' ? cropForSharing(file) : shrinkPhoto(file));
    const data = new FormData();
    data.set('purpose', purpose);
    data.set('file', photo, 'photo');
    const result = await uploadPhoto({ data }).catch(() => {
      throw new Error('That didn’t upload. Check your connection and try again.');
    });
    if (!result.ok) throw new Error(problems[result.reason]);
    queryClient.invalidateQueries({ queryKey: storageKey });
    return result.key;
  };
}
