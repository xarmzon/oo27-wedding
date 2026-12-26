import { type ComponentType, useCallback, useEffect, useState } from 'react';
import { isNear } from './is-near.ts';

type Props<PartProps> = {
  /** The id of the section it is in. */
  section: string;
  load: () => Promise<ComponentType<PartProps>>;
  props: PartProps;
  /** What is loading, such as “games”. */
  what: string;
  className: string;
  /** Keeps about as much room as the part needs, until it is there. */
  waiting: string;
};

/** Part of a section whose code loads as the guest comes near. */
export function NearPart<PartProps extends object>(all: Props<PartProps>) {
  const { section, load, props, what, className, waiting } = all;
  const [loaded, setLoaded] = useState<{ Part: ComponentType<PartProps> } | 'failed'>();
  const get = useCallback(
    () =>
      load().then(
        (Part) => setLoaded({ Part }),
        () => setLoaded('failed'),
      ),
    [load],
  );
  useEffect(() => {
    isNear(section).then(get);
  }, [section, get]);

  if (loaded && loaded !== 'failed') {
    return (
      <div className={className}>
        <loaded.Part {...props} />
      </div>
    );
  }
  return (
    <div className={`${className} ${waiting}`}>
      <div
        role="status"
        className="grid min-h-60 place-content-center justify-items-center gap-3 rounded-3xl bg-card p-6 text-muted-foreground shadow-card"
      >
        {loaded === 'failed' ? (
          <>
            The {what} didn’t load. Check your connection.
            <button
              type="button"
              onClick={get}
              className="min-h-12 cursor-pointer rounded-[14px] border border-onion px-5 font-semibold text-plum outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
            >
              Try again
            </button>
          </>
        ) : (
          `Getting the ${what}…`
        )}
      </div>
    </div>
  );
}
