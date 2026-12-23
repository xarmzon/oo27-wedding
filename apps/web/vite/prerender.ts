/** Public pages are prerendered. The admin renders in the browser and the API and the calendar file run live. */
export function isPrerendered(path: string): boolean {
  return !/^\/(admin|api)(\/|$)|\.ics$/.test(path);
}
