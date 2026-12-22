/** Public pages are prerendered. The admin renders in the browser and the API runs live. */
export function isPrerendered(path: string): boolean {
  return !/^\/(admin|api)(\/|$)/.test(path);
}
