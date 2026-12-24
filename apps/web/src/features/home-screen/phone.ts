export type Phone = 'iphone' | 'android' | null;

/** Which steps to show. Null when we can’t tell, such as on a computer. */
export function phoneFrom(userAgent: string, touchPoints: number): Phone {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'iphone';
  // An iPad says it is a Mac, but no Mac has a touch screen.
  if (/Macintosh/.test(userAgent) && touchPoints > 1) return 'iphone';
  return /Android/.test(userAgent) ? 'android' : null;
}

/** Browsers inside apps such as Instagram can’t add a page to the home screen. */
export const isInsideApp = (userAgent: string) =>
  /FBAN|FBAV|Instagram|TikTok|musical_ly|Snapchat|; wv\)/.test(userAgent);
