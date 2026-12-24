import { refusals } from '@oo27/core/public-api';

type Options = {
  sitekey: string;
  appearance: 'interaction-only';
  size: 'flexible' | 'compact';
  callback: (token: string) => void;
} & Record<'error-callback' | 'timeout-callback' | 'unsupported-callback', () => void>;
type Turnstile = {
  render: (box: HTMLElement, options: Options) => string;
  remove: (widget: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

/** The narrowest its wide shape goes. */
const FLEXIBLE = 300;

let loading: Promise<Turnstile> | undefined;

/** Call it as soon as someone starts on a form, so the check is ready when they send it. */
export function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      loading = undefined;
      script.remove();
      reject(new Error(refusals.robot.message));
    };
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}

/** Most people see nothing. When Cloudflare isn't sure, a box to tick appears in `box`. */
export async function provePerson(box: HTMLElement, sitekey: string): Promise<string> {
  const turnstile = await loadTurnstile();
  let widget: string | undefined;
  try {
    return await new Promise((resolve, reject) => {
      const fail = () => reject(new Error(refusals.robot.message));
      widget = turnstile.render(box, {
        sitekey,
        appearance: 'interaction-only',
        size: box.clientWidth < FLEXIBLE ? 'compact' : 'flexible',
        callback: resolve,
        'error-callback': fail,
        'timeout-callback': fail,
        'unsupported-callback': fail,
      });
    });
  } finally {
    if (widget) turnstile.remove(widget);
  }
}
