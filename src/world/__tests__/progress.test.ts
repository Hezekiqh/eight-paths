import { BASE_XP, DIMENSIONS, emptyDimensionRecord, levelFromXp, type Dimension } from '@/game';

import { MAPS } from '../maps';
import {
  ARCHIVE_DOOR_LEVEL,
  describeRequirement,
  EXITS,
  FINAL_GOAL,
  FOREST,
  howToProgress,
  KING,
  NORTH_ROAD,
  requirementLabel,
  standing,
  type Requirement,
  type XpTotals,
} from '../progress';

const noXp: XpTotals = { total: 0, byPath: emptyDimensionRecord(0) };

/** XP that puts one Path at exactly `level` (everyone starts at Lv 5). */
function pathXpFor(level: number) {
  let xp = 0;
  while (levelFromXp(xp).level < level) xp += BASE_XP;
  return xp;
}

/** XP totals with these Paths at these levels (the rest at the start, Lv 5). */
function withPaths(levels: Partial<Record<Dimension, number>>): XpTotals {
  const byPath = emptyDimensionRecord(0);
  for (const [d, level] of Object.entries(levels) as [Dimension, number][]) byPath[d] = pathXpFor(level);
  return { total: Object.values(byPath).reduce((a, b) => a + b, 0), byPath };
}

const threeAt7: Requirement = { kind: 'paths', count: 3, level: 7 };

describe('standing', () => {
  it('lifts every level barrier for Premium, but not what must be done in the World', () => {
    const premium: XpTotals = { ...noXp, unlocked: true };
    expect(standing({ kind: 'paths', count: 8, level: 20 }, premium).met).toBe(true);
    expect(standing({ kind: 'path', dimension: 'physical', level: 8 }, premium).met).toBe(true);
    expect(standing({ kind: 'anyPath', level: ARCHIVE_DOOR_LEVEL }, premium).met).toBe(true);
    const winch = { kind: 'flag', flag: 'winch', label: 'Pull the winch', hint: 'Pull it.' } as const;
    expect(standing(winch, premium).met).toBe(false);
    expect(standing({ kind: 'all', of: [{ kind: 'paths', count: 8, level: 20 }, winch] }, premium).met).toBe(false);
    expect(standing(winch, { ...premium, flags: ['winch'] }).met).toBe(true);
  });

  it('opens the Archive door after the first level-up on any Path', () => {
    const door = { kind: 'anyPath', level: ARCHIVE_DOOR_LEVEL } as const;
    const fresh = standing(door, noXp);
    expect(fresh.met).toBe(false);
    expect(howToProgress(fresh)).toBe('Finish about 1 more habit. Any habit counts.');
    const oneHabit = { total: BASE_XP, byPath: { ...noXp.byPath, social: BASE_XP } };
    expect(standing(door, oneHabit)).toMatchObject({ met: true, habitsLeft: 0 });
  });

  it('is never locked when open', () => {
    expect(standing({ kind: 'open' }, noXp)).toMatchObject({ met: true, habitsLeft: 0, fraction: 1 });
  });

  it('counts the Paths at the level, and the habits left on the closest ones', () => {
    // Lv 6 is 1 habit, Lv 7 is 3 in all
    expect(pathXpFor(6)).toBe(BASE_XP);
    expect(pathXpFor(7)).toBe(3 * BASE_XP);
    const fresh = standing(threeAt7, noXp);
    expect(fresh).toMatchObject({ met: false, have: 0, need: 3, habitsLeft: 9, fraction: 0, spread: true });
    expect(howToProgress(fresh)).toBe('Finish about 9 more habits, on the Paths closest to it.');
    // one Path at Lv 7, two at Lv 6: 1 + 2 habits from the next two, not from the Lv 5 ones
    const s = standing(threeAt7, withPaths({ physical: 7, social: 6, intellectual: 6 }));
    expect(s).toMatchObject({ met: false, have: 1, need: 3, habitsLeft: 4 });
    expect(s.fraction).toBeGreaterThan(0);
    expect(howToProgress(standing(threeAt7, withPaths({ physical: 7, social: 7, intellectual: 6 })))).toBe(
      'Finish about 2 more habits, on the Paths closest to it.',
    );
  });

  it('is met once enough Paths are there, and never counts more than it needs', () => {
    expect(standing(threeAt7, withPaths({ physical: 7, social: 8, intellectual: 12 }))).toMatchObject({
      met: true,
      have: 3,
      habitsLeft: 0,
      fraction: 1,
    });
    const five = withPaths(Object.fromEntries(DIMENSIONS.slice(0, 5).map((d) => [d, 7])));
    expect(standing(threeAt7, five)).toMatchObject({ met: true, have: 3, need: 3 });
    // seven of eight is not every Path
    const seven = withPaths(Object.fromEntries(DIMENSIONS.slice(0, 7).map((d) => [d, 9])));
    expect(standing(KING, seven)).toMatchObject({ met: false, have: 7, need: 8, habitsLeft: 3 });
  });

  it('asks three Paths at Lv 7 for the road north and the forest, and all eight for the king and the end', () => {
    expect(NORTH_ROAD).toEqual(threeAt7);
    expect(FOREST).toEqual(threeAt7);
    expect(KING).toEqual({ kind: 'paths', count: 8, level: 7 });
    expect(FINAL_GOAL).toEqual(KING);
    expect(standing(KING, noXp).habitsLeft).toBe(24);
    expect(describeRequirement(NORTH_ROAD)).toBe('3 Paths at Lv 7');
    expect(describeRequirement(KING)).toBe('Every Path at Lv 7');
  });

  it("asks for that Path's habits when a Path level is needed", () => {
    const byPath = { ...noXp.byPath, physical: 40 };
    const s = standing({ kind: 'path', dimension: 'physical', level: 10 }, { total: 40, byPath });
    expect(s.have).toBe(levelFromXp(40).level);
    expect(howToProgress(s)).toMatch(/more Warrior habits\.$/);
  });
});

describe('EXITS', () => {
  it('sit on a real tile of their map', () => {
    for (const exit of EXITS) {
      expect(MAPS[exit.from].tiles.some((row) => row.includes(exit.tile))).toBe(true);
    }
  });

  it('set you down on open ground, facing somewhere sensible', () => {
    for (const exit of EXITS) {
      if (!exit.to) continue;
      const map = MAPS[exit.to.map];
      expect(map.solid[exit.to.y * map.width + exit.to.x]).toBe(0);
    }
  });

  it('lead back the way they came', () => {
    const out = EXITS.find((e) => e.id === 'archive-door')!;
    const back = EXITS.find((e) => e.from === out.to!.map && e.to?.map === 'archive');
    expect(back?.back).toBe(true);
  });
});

describe('requirementLabel', () => {
  const flag: Requirement = { kind: 'flag', flag: 'winch', label: 'Raise the portcullis', hint: 'Find the winch.' };
  it('shows where you stand only where there is a level', () => {
    expect(requirementLabel(threeAt7, withPaths({ physical: 7 }))).toBe('3 Paths at Lv 7 · you have 1 of 3');
    expect(requirementLabel({ kind: 'path', dimension: 'physical', level: 10 }, withPaths({ physical: 9 }))).toBe(
      "Warrior Lv 10 · you're Lv 9",
    );
    expect(requirementLabel(threeAt7, withPaths({ physical: 7, social: 7, intellectual: 7 }))).toBe('3 Paths at Lv 7 ✓');
    expect(requirementLabel(flag, noXp)).toBe('Raise the portcullis');
    expect(requirementLabel(flag, { ...noXp, flags: ['winch'] })).toBe('Raise the portcullis ✓');
  });

  it('takes the level from the level part of a combined requirement', () => {
    const both: Requirement = { kind: 'all', of: [flag, KING] };
    expect(requirementLabel(both, withPaths({ physical: 7, social: 9 }))).toBe(
      'Raise the portcullis + Every Path at Lv 7 · you have 2 of 8',
    );
  });
});
