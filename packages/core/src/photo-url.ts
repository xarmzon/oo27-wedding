/** Kept apart from the photo rules, so the public page doesn't load their checks. */

/** The only sizes ever asked for, which keeps us inside 5,000 free resizes a month. */
export const photoWidths = [480, 960, 1600] as const;
export type PhotoWidth = (typeof photoWidths)[number];

export const photoUrl = (key: string, width?: PhotoWidth) =>
  `/media/${key}${width ? `?w=${width}` : ''}`;
