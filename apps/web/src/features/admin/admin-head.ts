/** Every admin page has its own title, so browser tabs and screen readers can tell them apart. */
export const adminHead = (title: string) => () => ({ meta: [{ title: `${title} · O & O admin` }] });
