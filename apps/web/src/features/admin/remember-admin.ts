const KEY = 'oo27-admin';

/** Only decides whether the site shows its admin link. It gives no access. */
export function rememberAdmin(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked. The link then stays hidden.
  }
}

export function isKnownAdmin(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}
