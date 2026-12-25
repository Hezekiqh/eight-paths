import { Directory, File } from 'expo-file-system';
import Storage from 'expo-sqlite/kv-store';
import { widgetsDirectory } from 'expo-widgets';

import DeedsActivity from './deeds-activity';
import DeedsWidget from './deeds-widget';
import type { CardProps, Live } from './types';

const LIVE = 'live';
const STARTED = 'card-started';
const HOUR = 60 * 60 * 1000;
/** iOS ends a card after 8 hours, so opening the app swaps an older one for a fresh one. */
const RENEW_AFTER = HOUR;

const folder = () => new Directory(widgetsDirectory);
const heroFile = (key: string) => new File(folder(), `hero-${key}.png`);
const faceFile = (key: string) => new File(folder(), `face-${key}.png`);

/** Saves the hero's pictures where the lock screen can read them, and clears out old looks. */
export function saveArt(key: string, hero: string, face: string) {
  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const keep = [heroFile(key), faceFile(key)];
  keep[0].writeSync(hero, { encoding: 'base64' });
  keep[1].writeSync(face, { encoding: 'base64' });
  // the card may still be showing the previous look, so only remove older ones
  const previous = Storage.getItemSync('art');
  for (const item of dir.list()) {
    if (!(item instanceof File) || !/^(hero|face)-.+\.png$/.test(item.name)) continue;
    if (!item.name.includes(`-${key}.`) && !(previous && item.name.includes(`-${previous}.`))) {
      item.delete();
    }
  }
  Storage.setItemSync('art', key);
}

let queue = Promise.resolve();

/** Shows the latest objective. Calls run one at a time so two cards never start at once. */
export function showLive(live: Live | null, { opened = false } = {}) {
  if (live) Storage.setItemSync(LIVE, JSON.stringify(live));
  queue = queue.then(() => apply(live, opened)).catch((e) => console.warn('Lock screen:', e));
  return queue;
}

/** Brings the card back when the app is opened. */
export function refreshLive() {
  const last = Storage.getItemSync(LIVE);
  return last ? showLive(JSON.parse(last) as Live, { opened: true }) : Promise.resolve();
}

async function apply(live: Live | null, opened: boolean) {
  const cards = DeedsActivity.getInstances();
  if (!live) {
    await Promise.all(cards.map((c) => c.end('immediate')));
    return;
  }
  const props: CardProps = {
    ...live,
    heroImage: heroFile(live.art).uri,
    faceImage: faceFile(live.art).uri,
  };
  DeedsWidget.updateSnapshot(props);

  if (live.done) {
    await Promise.all(cards.map((c) => c.end('default', props)));
    return;
  }
  const age = Date.now() - Number(Storage.getItemSync(STARTED) ?? 0);
  if (cards.length && !(opened && age > RENEW_AFTER)) {
    await cards[0].update(props);
    await Promise.all(cards.slice(1).map((c) => c.end('immediate')));
    return;
  }
  await Promise.all(cards.map((c) => c.end('immediate')));
  try {
    DeedsActivity.start(props, 'deeds://path');
    Storage.setItemSync(STARTED, String(Date.now()));
  } catch {
    // Live Activities are turned off in Settings, or this iPhone doesn't support them
  }
}
