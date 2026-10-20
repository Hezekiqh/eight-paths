import { BASE_XP, DIMENSIONS, emptyDimensionRecord, levelFromXp } from '@/game';

import {
  exitOf,
  gateBlock,
  gateForExit,
  gatePrompt,
  guardLines,
  LEVEL_GATES,
  ON_YOU_GO,
  requirementLine,
  shouldOfferPremium,
  type GateOffer,
} from '../gate-guards';
import { MAPS, withOpenTiles } from '../maps';
import { FINAL_GOAL, FOREST, KING, levelPart, NORTH_ROAD, WHOLE_PARTY, type XpTotals } from '../progress';
import { WALKER_ROWS } from '../walkers';

// XP totals, 10 XP a habit: every Path starts at Lv 5; Lv 6 is 1 habit in, Lv 7 is 3.
const pathXpFor = (level: number) => {
  let xp = 0;
  while (levelFromXp(xp).level < level) xp += BASE_XP;
  return xp;
};
/** The first Paths at these levels (the rest at Lv 5): at([7, 6]) is one Path at Lv 7 and one at Lv 6. */
const at = (levels: number[], flags: string[] = [], unlocked = false): XpTotals => {
  const byPath = emptyDimensionRecord(0);
  levels.forEach((level, i) => (byPath[DIMENSIONS[i]] = pathXpFor(level)));
  return { total: Object.values(byPath).reduce((a, b) => a + b, 0), byPath, flags, unlocked };
};
/** Every Path at this level. */
const every = (level: number, flags: string[] = []) => at(DIMENSIONS.map(() => level), flags);
const north = gateForExit('city-north')!;
const forest = gateForExit('south-forest')!;
const castle = gateForExit('town-keep')!;
/** Every story flag the castle road asks for. */
const STORY = (() => {
  const needs = exitOf(castle).needs;
  return needs.kind === 'all' ? needs.of.flatMap((r) => (r.kind === 'flag' ? [r.flag] : [])) : [];
})();

describe('the level gates', () => {
  it('are the road north, the forest path and the castle road: three Paths at Lv 7, three, then all eight', () => {
    expect(LEVEL_GATES.map((g) => [g.exit, levelPart(exitOf(g).needs)])).toEqual([
      ['city-north', NORTH_ROAD],
      ['south-forest', FOREST],
      ['town-keep', KING],
    ]);
    expect(NORTH_ROAD).toEqual({ kind: 'paths', count: 3, level: 7 });
    expect(KING).toEqual({ kind: 'paths', count: 8, level: 7 });
  });

  it('end the season at the castle level', () => {
    expect(FINAL_GOAL).toEqual(KING);
  });

  it('each have a guard, of an existing walker, standing beside the gate and off the road', () => {
    for (const gate of LEVEL_GATES) {
      const exit = exitOf(gate);
      const map = MAPS[gate.map];
      const guard = map.npcs.find((n) => n.id === gate.guard);
      expect(guard).toBeDefined();
      expect(guard!.sprite in WALKER_ROWS).toBe(true);
      expect(guard!.patrol).toBeUndefined();
      expect(guard!.wander).toBeUndefined();
      // near the gate (the forest path is a long thin track: he stands at its mouth)
      const tiles: [number, number][] = [];
      map.tiles.forEach((row, y) => [...row].forEach((c, x) => c === exit.tile && tiles.push([x, y])));
      const near = Math.min(...tiles.map(([x, y]) => Math.abs(x - guard!.x) + Math.abs(y - guard!.y)));
      expect(near).toBeLessThanOrEqual(gate.map === 'south-road' ? 19 : 2);
      // nobody stands on the road itself: from where you come in, the gate is still reachable with him there
      const open = withOpenTiles(map, [exit.tile]);
      const seen = new Set<number>();
      const queue = [map.spawn.y * map.width + map.spawn.x];
      while (queue.length) {
        const t = queue.pop()!;
        if (seen.has(t) || open.solid[t]) continue;
        seen.add(t);
        const x = t % map.width;
        if (x > 0) queue.push(t - 1);
        if (x < map.width - 1) queue.push(t + 1);
        if (t >= map.width) queue.push(t - map.width);
        if (t < map.width * (map.height - 1)) queue.push(t + map.width);
      }
      expect(tiles.some(([x, y]) => seen.has(y * map.width + x))).toBe(true);
    }
  });
});

describe('what the guard says', () => {
  it('under the level: his reason, then what it needs, in habits', () => {
    // one Path at Lv 7, one at Lv 6: 2 more habits to bring that one up, and 3 for a third from Lv 5
    const block = gateBlock(forest, at([7, 6]));
    expect(block.kind).toBe('level');
    expect(guardLines(forest, block)).toEqual([
      "Nobody goes in those woods till three of your Paths are Lv 7. Things happen in there. I don't ask what.",
      '* It needs 3 Paths at Lv 7. You have 1 of 3. Finish about 5 more habits.',
    ]);
    expect(requirementLine(north, gateBlock(north, at([7, 7, 6])).level)).toBe(
      'It needs 3 Paths at Lv 7. You have 2 of 3. Finish about 2 more habits.',
    );
    expect(guardLines(north, gateBlock(north, at([])))[0]).toBe(
      "Nobody goes north till three of your Paths are Lv 7. King's orders. The road eats the weak.",
    );
  });

  it('"On you go." once you are strong enough, or have Premium', () => {
    expect(guardLines(north, gateBlock(north, at([7, 7, 7])))).toEqual([ON_YOU_GO]);
    // levels on any three Paths do it, higher ones too
    expect(gateBlock(forest, at([5, 12, 5, 8, 7])).kind).toBe('open');
    // one Path very high is still one Path
    expect(gateBlock(north, at([20])).kind).toBe('level');
    expect(gateBlock(north, at([], [], true)).kind).toBe('open');
    expect(gateBlock(forest, at([], [], true)).kind).toBe('open');
  });

  it('at the castle: the level first, then the story hints once the level is met', () => {
    const lines = guardLines(castle, gateBlock(castle, at([7, 7, 7])));
    expect(lines[0]).toBe('The king receives the strong. Every Path at Lv 7, or you can admire the gate from here.');
    expect(lines[1]).toBe('* It needs Every Path at Lv 7. You have 3 of 8. Finish about 15 more habits.');
    // seven Paths strong is not enough
    expect(gateBlock(castle, at([9, 9, 9, 9, 9, 9, 9, 6])).kind).toBe('level');
    const strong = gateBlock(castle, every(7));
    expect(strong.kind).toBe('flags');
    expect(guardLines(castle, strong)[1]).toBe('* Beat five guards and the warden at the Kaloseum.');
    // Premium lifts the level, never the story
    expect(gateBlock(castle, at([], [], true)).kind).toBe('flags');
    expect(gateBlock(castle, at([], STORY, true)).kind).toBe('open');
    expect(gateBlock(castle, every(7, STORY)).kind).toBe('open');
    expect(gateBlock(castle, at([7, 7, 7], STORY)).kind).toBe('level');
    expect(STORY).toEqual(expect.arrayContaining(WHOLE_PARTY.map((r) => (r.kind === 'flag' ? r.flag : ''))));
  });
});

describe('the Premium sheet', () => {
  it('says how far off you are, and that Premium lifts it', () => {
    expect(gatePrompt(forest, gateBlock(forest, at([7, 6])))).toBe(
      'The forest opens with 3 Paths at Lv 7. You have 1 of 3: about 5 more habits. Or go anywhere now with Premium.',
    );
    expect(gatePrompt(north, gateBlock(north, at([7, 7, 6])))).toBe(
      'The road north opens with 3 Paths at Lv 7. You have 2 of 3: about 2 more habits. Or go anywhere now with Premium.',
    );
    // the castle, with the story still to do: Premium only lifts the level, so it doesn't promise more
    expect(gatePrompt(castle, gateBlock(castle, at([7, 7, 7])))).toBe(
      'The castle opens with Every Path at Lv 7. You have 3 of 8: about 15 more habits. Or lift every level barrier now with Premium.',
    );
    expect(gatePrompt(castle, gateBlock(castle, at([7, 7, 7], STORY)))).toBe(
      'The castle opens with Every Path at Lv 7. You have 3 of 8: about 15 more habits. Or go anywhere now with Premium.',
    );
  });

  const base = {
    gate: 'south-forest',
    block: 'level' as const,
    history: [] as GateOffer[],
    today: '2026-10-07',
    premium: false,
    enabled: true,
    busy: false,
  };

  it('shows the first time a free player is stopped at a level gate', () => {
    expect(shouldOfferPremium(base)).toBe(true);
  });

  it('never for Premium, where Premium is off, in a scene, or for a gate shut only by the story', () => {
    expect(shouldOfferPremium({ ...base, premium: true })).toBe(false);
    expect(shouldOfferPremium({ ...base, enabled: false })).toBe(false);
    expect(shouldOfferPremium({ ...base, busy: true })).toBe(false);
    expect(shouldOfferPremium({ ...base, block: 'flags' })).toBe(false);
    expect(shouldOfferPremium({ ...base, block: 'open' })).toBe(false);
  });

  it('once per gate ever, and at most once a day across all of them', () => {
    const shown = [{ gate: 'south-forest', day: '2026-10-01' }];
    expect(shouldOfferPremium({ ...base, history: shown })).toBe(false);
    expect(shouldOfferPremium({ ...base, history: shown, gate: 'city-north' })).toBe(true);
    const today = [{ gate: 'city-north', day: '2026-10-07' }];
    expect(shouldOfferPremium({ ...base, history: today })).toBe(false);
    expect(shouldOfferPremium({ ...base, history: today, today: '2026-10-08' })).toBe(true);
    // all three seen: quiet from then on
    const all = LEVEL_GATES.map((g, i) => ({ gate: g.exit, day: `2026-10-0${i + 1}` }));
    for (const g of LEVEL_GATES) expect(shouldOfferPremium({ ...base, gate: g.exit, history: all })).toBe(false);
  });
});
