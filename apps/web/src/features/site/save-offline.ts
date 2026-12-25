/** The service worker is vite/service-worker.js. */
export async function saveOffline() {
  const { serviceWorker } = navigator;
  if (!serviceWorker) return;
  await serviceWorker.register('/sw.js');
  const { active } = await serviceWorker.ready;

  // Uploaded photos cost more data, so only the main one is saved before the guest sees it.
  const artwork = [...document.images].filter(
    (image) => image.src.startsWith(`${location.origin}/assets/`) && image.getClientRects().length,
  );
  // The browser chooses the size of a picture further down only when it loads.
  for (const image of artwork) image.loading = 'eager';
  await Promise.all(artwork.map((image) => image.decode().catch(() => {})));

  // The worker didn't see what loaded before it was running.
  const loaded = performance
    .getEntriesByType('resource')
    .map(({ name }) => name)
    .filter((name) => name.startsWith(`${location.origin}/assets/`));
  const photo = document.querySelector<HTMLImageElement>('#top img[src^="/media/"]');
  const files = [...loaded, ...[...artwork, photo].map((image) => image?.currentSrc)];
  active?.postMessage([...new Set(files)].filter(Boolean));
}
