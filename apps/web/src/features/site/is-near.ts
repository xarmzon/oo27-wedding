/** Resolves a little before the guest scrolls to the section. */
export const isNear = (id: string) =>
  new Promise<void>((resolve) => {
    const section = document.getElementById(id);
    if (!section) return resolve();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        resolve();
      },
      { rootMargin: '1200px' },
    );
    observer.observe(section);
  });
