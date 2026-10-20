import { DIMENSIONS, emptyDimensionRecord } from '@/game';

import { addLore, cleanLore, loreId, type LoreEntry } from '../lore';
import { FINAL_GOAL, howToProgress, standing } from '../progress';
import { ROADMAP } from '../roadmap';

const entry = (speaker: string, ask: string, at = 1): LoreEntry => ({
  id: loreId(speaker, ask),
  speaker,
  ask,
  answer: [`${speaker} answers.`],
  at,
});

const zero = emptyDimensionRecord(0);

describe('the lore journal', () => {
  it('writes each answer down once, keeping when it was first heard', () => {
    let journal = addLore([], entry('Brannoc', 'Heard any gossip?', 1));
    journal = addLore(journal, entry('Brannoc', 'Heard any gossip?', 2));
    journal = addLore(journal, entry('Quill', 'Heard any gossip?', 3));
    expect(journal.map((e) => [e.speaker, e.at])).toEqual([
      ['Brannoc', 1],
      ['Quill', 3],
    ]);
  });

  it('keeps only well-formed entries from a save', () => {
    const good = entry('Wren', 'Tell me about yourself.');
    const cleaned = cleanLore([good, { ...good }, { id: 'x' }, null, 'junk', { ...good, id: 'y', answer: [3] }]);
    expect(cleaned).toEqual([good]);
    expect(cleanLore('nope')).toEqual([]);
  });
});

describe('the last seal (every Path at Lv 7, like the castle)', () => {
  /** XP that puts one Path at `level`: 10 XP a habit, Lv 6 after 1, Lv 7 after 3. */
  const xpFor = (level: number) => ({ 5: 0, 6: 10, 7: 30, 8: 60 })[level] ?? 0;
  const totals = (levels: number[]) => {
    const byPath = { ...zero };
    DIMENSIONS.forEach((d, i) => (byPath[d] = xpFor(levels[i] ?? 5)));
    return { total: Object.values(byPath).reduce((a, b) => a + b, 0), byPath };
  };

  it('counts the Paths at Lv 7, any of them, and the habits on the closest', () => {
    const start = standing(FINAL_GOAL, totals([]));
    expect(start).toMatchObject({ met: false, have: 0, need: 8, className: null });
    expect(start.habitsLeft).toBe(24);
    expect(howToProgress(start)).toBe('Finish about 24 more habits, on the Paths closest to it.');
    // one Path far ahead doesn't carry the rest
    expect(standing(FINAL_GOAL, { total: 2000, byPath: { ...zero, physical: 2000 } })).toMatchObject({
      met: false,
      have: 1,
      habitsLeft: 21,
    });
  });

  it('is met only when all eight Paths reach Lv 7', () => {
    expect(standing(FINAL_GOAL, totals([7, 7, 7, 7, 7, 7, 7, 6]))).toMatchObject({ met: false, have: 7, habitsLeft: 2 });
    expect(standing(FINAL_GOAL, totals([7, 7, 7, 7, 7, 7, 7, 7]))).toMatchObject({ met: true, habitsLeft: 0, fraction: 1 });
    expect(standing(FINAL_GOAL, totals([8, 8, 8, 8, 8, 8, 8, 7]))).toMatchObject({ met: true });
  });
});

describe('coming soon', () => {
  it('keeps the list short and spoiler-light', () => {
    expect(ROADMAP.length).toBeGreaterThan(0);
    for (const item of ROADMAP) {
      expect(item.title.length).toBeLessThan(40);
      expect(`${item.title} ${item.body}`).not.toMatch(/Entity|Chosen One|Erasure/);
    }
  });
});
