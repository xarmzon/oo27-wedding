import { useFormContext } from '@oo27/ui/hooks/form-context';
import { useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { changedFields, dropOldDrafts, type Fields, readDraft, writeDraft } from './draft.ts';

const NOT_SAVED = 'not-saved';

/**
 * Keeps what was typed until it is saved, so closing the form by accident loses nothing.
 * `name` says which record it is for. Null keeps nothing.
 */
export function useDraft(name: string | null) {
  const form = useFormContext();
  const [isRestored, setIsRestored] = useState(false);
  const isOpen = useRef(false);
  const isDropped = useRef(false);

  useLayoutEffect(() => {
    if (!name) return;
    isOpen.current = true;
    toast.dismiss(NOT_SAVED);
    const saved = (form.options.defaultValues ?? {}) as Fields;
    const changes = () => changedFields(saved, form.state.values as Fields);

    dropOldDrafts();
    const draft = readDraft(name, saved);
    if (draft) {
      for (const [field, value] of Object.entries(draft)) {
        form.setFieldValue(field as never, value as never);
      }
      setIsRestored(true);
    }

    let isDone = false;
    const { unsubscribe } = form.store.subscribe(() => {
      if (isDone || isDropped.current) return;
      const { isSubmitting, isSubmitSuccessful } = form.state;
      if (isSubmitting) return;
      isDone = isSubmitSuccessful;
      writeDraft(name, isDone ? {} : changes());
      if (isDone || !isOpen.current) unsubscribe();
    });

    return () => {
      isOpen.current = false;
      // Someone can close it while it saves. The answer then decides what happens to the draft.
      if (form.state.isSubmitting) return;
      unsubscribe();
      const isUnsaved = !isDone && !isDropped.current && Object.keys(changes()).length > 0;
      setTimeout(() => {
        if (isUnsaved && !isOpen.current) {
          toast.info('Not saved yet. What you typed is here when you open it again.', {
            id: NOT_SAVED,
          });
        }
      });
    };
  }, [form, name]);

  return {
    isRestored,
    startAgain: () => {
      form.reset();
      setIsRestored(false);
    },
    /** For the Cancel button, which means it. A slip can still be undone. */
    drop: () => {
      if (!name) return;
      const fields = changedFields(
        (form.options.defaultValues ?? {}) as Fields,
        form.state.values as Fields,
      );
      isDropped.current = true;
      writeDraft(name, {});
      if (Object.keys(fields).length === 0) return;
      toast('Changes dropped', {
        action: { label: 'Undo', onClick: () => writeDraft(name, fields) },
      });
    },
  };
}
