import { createServerFn } from '@tanstack/react-start';
import { siteContent } from './content.ts';

/** Asked for only when someone finds it, so the page's source doesn't give it away. */
export const getSecret = createServerFn().handler(
  async () => (await siteContent()).settings.secretMessage,
);
