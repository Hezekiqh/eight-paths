import { BASE_XP, DIMENSIONS, emptyDimensionRecord, levelFromXp } from '@/game';

import { nextGoal, settersOf } from '../guide';
import { MAPS, type MapId } from '../maps';
import { EXITS, type Requirement, type XpTotals } from '../progress';

/** XP that puts one Path at exactly `level` (everyone starts at Lv 5). */
function pathXpFor(level: number) {
  let xp = 0;
  while (levelFromXp(xp).level < level) xp += BASE_XP;
  return xp;
}

/** Every Path at this level, with these story flags done. */
const pathsAt = (level: number, flags: string[]): XpTotals => {
  const byPath = emptyDimensionRecord(pathXpFor(level));
  return { total: pathXpFor(level) * DIMENSIONS.length, byPath, flags };
};

/** Strong enough for every level gate (every Path well past Lv 7), with these story flags done. */
const strong = (flags: string[]): XpTotals => pathsAt(10, flags);

const ALL = Object.keys(MAPS) as MapId[];
const UP_TO_TOWN = ['cull-ferry', 'hall-portcullis', 'yard-plates', 'plush-won', 'checkpoint'];

describe('the next goal', () => {
  it('points a new player at the Archive door', () => {
    const goal = nextGoal('archive', [], { total: 0, byPath: emptyDimensionRecord(0), flags: [] });
    expect(goal.mark?.exitId).toBe('archive-door');
    expect(goal.line).toMatch(/^Level up once: /);
  });

  it("marks the Kaloseum's gate, and the fight once inside", () => {
    const flags = [...UP_TO_TOWN];
    expect(nextGoal('warrior-city', ALL.filter((m) => m !== 'the-pit'), strong(flags)).mark?.exitId).toBe('town-pit');
    // Been in, not yet won: the city still points at the gate, the arena at the fight.
    expect(nextGoal('warrior-city', ALL, strong(flags))).toMatchObject({
      mark: { exitId: 'town-pit' },
      line: 'Win at the Kaloseum',
    });
    expect(nextGoal('the-pit', ALL, strong(flags)).mark).toMatchObject({ tag: 'The fight' });
  });

  it('leads to the winch through the right hole when it is in another room', () => {
    // past the Cull Road's ferry-bridge, which comes first
    const goal = nextGoal('barracks-hall', ALL, strong(['cull-ferry']));
    expect(goal.mark?.exitId).toBe('hall-armoury');
    expect(nextGoal('barracks-armoury', ALL, strong(['cull-ferry'])).mark).toMatchObject({ tag: 'The winch lever' });
  });

  it("asks for the Cull Road's ferry-bridge before the fort, and marks the plates", () => {
    const flags = strong([]);
    expect(nextGoal('cull-road', ALL.filter((m) => m !== 'deserters-camp'), flags)).toMatchObject({
      mark: { tag: 'The pressure plates' },
      line: 'Raise the ferry-bridge',
    });
    expect(nextGoal('cull-road', ALL.filter((m) => m !== 'deserters-camp'), strong(['cull-ferry'])).mark?.exitId).toBe(
      'cull-camp',
    );
  });

  it('says Season 1 is done at the end', () => {
    const every = EXITS.flatMap(function flagsOf(e: { needs: Requirement }): string[] {
      const n = e.needs;
      return n.kind === 'flag' ? [n.flag] : n.kind === 'all' ? n.of.flatMap((r) => flagsOf({ needs: r })) : [];
    });
    // one Path short of the season's level: the portal waits on the habits
    const short = { ...strong(every), byPath: { ...strong(every).byPath, physical: pathXpFor(6) } };
    expect(nextGoal('field-of-banners', ALL, short).line).toBe(
      'Every Path at Lv 7: Finish about 2 more habits, on the Paths closest to it.',
    );
    const walked = strong(every);
    // Strong enough and every way walked: the portal is last, marked even from back in town.
    expect(nextGoal('field-of-banners', ALL, walked)).toMatchObject({ mark: { tag: 'The portal' }, line: 'Touch the portal' });
    expect(nextGoal('kingdom-town', ALL, walked).mark?.exitId).toBeDefined();
    const done = { ...walked, flags: [...every, 'season-1'] };
    expect(nextGoal('field-of-banners', ALL, done)).toEqual({
      mark: null,
      line: expect.stringMatching(/Season 1 is done/),
    });
  });

  it('has someone or something to point at for every flag a way on needs', () => {
    const flags = (r: Requirement): string[] =>
      r.kind === 'flag' ? [r.flag] : r.kind === 'all' ? r.of.flatMap(flags) : [];
    for (const exit of EXITS.filter((e) => !e.back)) {
      for (const flag of flags(exit.needs)) expect([flag, settersOf(flag).length > 0]).toEqual([flag, true]);
    }
  });
});
