/** requireAdmin answers 403, which arrives as the response itself or as its text in an Error. */
export function isRefused(error: unknown): boolean {
  if (error instanceof Response) return error.status === 403;
  return error instanceof Error && error.message === 'Forbidden';
}
