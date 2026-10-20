import { useMemo } from 'react';

import { useGameStore } from '@/store';
import type { Owned } from '@/store/draws';
import { useSession } from '@/store/session';
import type { CharacterId } from '@/story/companions';

import { worldHero, type HeroId } from './hero';
import { TEST_TOOLS } from './test-tools';
import { useWorldStore } from './store';

/**
 * One character walks the World: the party member picked from their sheet on
 * the Home screen (worldHero falls back to your class's companion if met, else Brannoc).
 */
export function useParty(): HeroId[] {
  const picked = useWorldStore((s) => s.hero);
  const party = useGameStore((s) => s.party);
  const classDimension = useGameStore((s) => s.player?.classDimension ?? 'physical');
  const owned = useGameStore((s) => s.owned);
  const origin = useGameStore((s) => s.player?.origin);
  const gone = useLeft();
  // the core eight walk with you once met in this run of the story (hero.ts)
  const metHere = useWorldStore((s) => s.flags.filter((f) => f.startsWith('met:')).join(','));
  return useMemo(
    () => [worldHero(picked, party, classDimension, owned, origin, gone, metHere.split(','))],
    [picked, party, classDimension, owned, origin, gone, metHere],
  );
}

/**
 * The `left:<id>` flags of anyone who went home when the party split, so they
 * no longer walk. Read as one string, so other flags don't re-pick who walks.
 */
export function useLeft(): string[] {
  const left = useWorldStore((s) => s.flags.filter((f) => f.startsWith('left:')).join(','));
  return useMemo(() => (left ? left.split(',') : []), [left]);
}

/**
 * The hero the player woke as is up and about: chosen (the Keeper's question)
 * and woken by a first habit. An old save (owned null) has everyone already.
 */
export function heroAwake(s: { player: { origin?: CharacterId } | null; owned: Owned | null }): boolean {
  // test builds: awake without a real habit (test-tools.ts)
  if (TEST_TOOLS && useSession.getState().testLevels) return true;
  const origin = s.player?.origin;
  return !!origin && (s.owned === null || (s.owned[origin] ?? 0) > 0);
}
