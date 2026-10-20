import { ARROW_H, GAP, HOLE_PAD, TOUR_STEPS, placeTour } from '../steps';

const screen = { width: 390, height: 844 };

describe('placeTour', () => {
  it('puts the box under a target in the top half, arrow pointing up', () => {
    const out = placeTour({ x: 20, y: 120, width: 350, height: 200 }, screen);
    expect(out.arrow.dir).toBe('up');
    expect(out.hole).toEqual({
      x: 20 - HOLE_PAD,
      y: 120 - HOLE_PAD,
      width: 350 + HOLE_PAD * 2,
      height: 200 + HOLE_PAD * 2,
    });
    expect(out.arrow.y).toBe(320 + HOLE_PAD + GAP);
    expect(out.box).toEqual({ top: out.arrow.y + ARROW_H + GAP });
  });

  it('puts the box over a target in the bottom half, arrow pointing down', () => {
    const tab = { x: 90, y: 790, width: 24, height: 24 };
    const out = placeTour(tab, screen);
    expect(out.arrow.dir).toBe('down');
    expect(out.arrow.y + ARROW_H).toBeLessThanOrEqual(out.hole.y);
    expect('bottom' in out.box && out.box.bottom).toBeGreaterThan(screen.height - out.hole.y);
    expect(out.arrow.x).toBeCloseTo(tab.x + tab.width / 2);
  });

  it('frames only the part of a target that is on screen', () => {
    const out = placeTour({ x: 20, y: 700, width: 350, height: 400 }, screen);
    expect(out.hole.y + out.hole.height).toBeLessThanOrEqual(screen.height);
  });

  it('keeps the arrow off the screen edge', () => {
    const out = placeTour({ x: 0, y: 40, width: 10, height: 10 }, screen);
    expect(out.arrow.x).toBeGreaterThanOrEqual(16);
  });
});

describe('TOUR_STEPS', () => {
  it('is eight simple steps', () => {
    expect(TOUR_STEPS).toHaveLength(8);
  });

  it('starts on Home with the Keeper speaking, pointing at nothing', () => {
    expect(TOUR_STEPS[0].route).toBe('/');
    expect(TOUR_STEPS[0].target).toBeUndefined();
  });

  it('says what Eight Paths is: a habit tracker, in eight forms of wellness', () => {
    expect(TOUR_STEPS[1].line).toContain('habit tracker');
    expect(TOUR_STEPS[1].line).toContain('eight forms of wellness');
  });

  it('has the first habit tapped, then shows where new habits are made', () => {
    const at = TOUR_STEPS.findIndex((s) => s.complete === 'first-quest');
    expect(TOUR_STEPS[at].target).toBe('first-quest');
    expect(TOUR_STEPS[at + 1].target).toBe('add-quest');
  });

  it('visits Stats, Social and Collection in tab-bar order, then returns Home', () => {
    const visited = TOUR_STEPS.map((s) => s.route).filter((r, i, all) => r !== all[i - 1]);
    expect(visited).toEqual(['/', '/journey', '/social-tab', '/collection', '/']);
  });

  it("ends on Home, at the Other World's card", () => {
    const last = TOUR_STEPS[TOUR_STEPS.length - 1];
    expect(last.route).toBe('/');
    expect(last.target).toBe('step-outside');
  });
});
