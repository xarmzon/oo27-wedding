import { keptList } from '../site/kept.ts';

const DEVICE = 'oo27-device';

let device: string | undefined;
/** Random, so the server can tell two phones apart without knowing whose they are. */
export function deviceId(): string {
  if (device) return device;
  try {
    device = localStorage.getItem(DEVICE) ?? crypto.randomUUID();
    localStorage.setItem(DEVICE, device);
  } catch {
    // Without storage it lasts until the page closes.
    device ??= crypto.randomUUID();
  }
  return device;
}

const players = keptList<{ id: string }>('oo27-players', () => true);

/** The nicknames used on this phone, the latest first. */
export const usePlayers = () => players.useAll().map(({ id }) => id);
export const keepPlayer = (nickname: string) => players.keep({ id: nickname });

/** The best scores sent from this phone, for everyone who plays on it. */
export const { keep: keepScore, useAll: useScoresHere } = keptList<{ id: string }>(
  'oo27-scores',
  () => true,
  60,
);
