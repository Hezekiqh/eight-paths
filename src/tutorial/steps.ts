export type Rect = { x: number; y: number; width: number; height: number };

/** The screens the tour walks through: the tabs, and the habit creator. */
export type TourRoute = '/' | '/collection' | '/social-tab' | '/journey' | '/quest-editor';

export type TourStep = {
  /** What the Keeper says. `{name}` is the player's name; `{hero}` the first hero to wake. */
  line: string;
  /** The screen to be on. */
  route: TourRoute;
  /** Where to go to get there, when it isn't just `route` (the habit creator opens for the tour). */
  href?: string;
  /** The tour target to point at (see useTourTarget); none, or not on screen, centres the box. */
  target?: string;
  /**
   * The player does it: tapping completes the first habit, and the tour waits,
   * hidden, while it lands and the first hero hatches, then carries on.
   */
  complete?: 'first-quest';
};

/**
 * The Keeper's walk through the game, straight after the player gives their
 * name, kept simple (author, Oct 19, 2026): what Eight Paths is, the first
 * habit tapped together (its hero hatches), where new habits are made, then
 * Stats, Social and Collection, and back Home to the Other World's card.
 */
export const TOUR_STEPS: TourStep[] = [
  { route: '/', line: "Hello. My name is… well, that isn't important. Let me show you around." },
  {
    route: '/',
    target: 'radar',
    line: 'Eight Paths is a habit tracker. Every habit you keep belongs to one of eight forms of wellness.',
  },
  {
    route: '/',
    target: 'first-quest',
    complete: 'first-quest',
    line: 'Here is your first habit. Tap it.',
  },
  {
    route: '/',
    target: 'add-quest',
    line: "When you're ready to make your own, start a habit here.",
  },
  {
    route: '/journey',
    target: 'journey',
    line: 'Your stats show how your habits are going. They fill in as you go.',
  },
  {
    route: '/social-tab',
    target: 'social',
    line: 'In Social you can join, add your friends, and see the top collections.',
  },
  {
    route: '/collection',
    target: 'collection',
    line: 'Your habits wake heroes. Every one you find is kept here.',
  },
  {
    route: '/',
    target: 'step-outside',
    line: "And when you want to play, step into the Other World. I'll be waiting.",
  },
];

/** Room kept around a target inside its frame. */
export const HOLE_PAD = 8;
/** The arrow's height, and the gap either side of it. */
export const ARROW_H = 34;
export const GAP = 6;
/** Keeps things off the screen's edges. */
export const EDGE = 16;

export type TourLayout = {
  /** The framed, undimmed window onto the target. */
  hole: Rect;
  /** Where the arrow's tip points from, and which way it points. */
  arrow: { x: number; y: number; dir: 'up' | 'down' };
  /** The dialogue box sits below the arrow (`top`) or above it (`bottom`, from the screen's bottom). */
  box: { top: number } | { bottom: number };
};

/**
 * Where the frame, arrow and dialogue box go for a target. A target in the top
 * half gets the box beneath it with the arrow pointing up; one in the bottom
 * half gets the box above it with the arrow pointing down. A target running off
 * the screen is framed only where it shows.
 */
export function placeTour(target: Rect, screen: { width: number; height: number }): TourLayout {
  const x = Math.max(EDGE / 2, target.x - HOLE_PAD);
  const y = Math.max(EDGE / 2, target.y - HOLE_PAD);
  const right = Math.min(screen.width - EDGE / 2, target.x + target.width + HOLE_PAD);
  const bottom = Math.min(screen.height - EDGE / 2, target.y + target.height + HOLE_PAD);
  const hole = { x, y, width: right - x, height: bottom - y };
  const cx = Math.min(screen.width - EDGE * 2, Math.max(EDGE * 2, x + hole.width / 2));
  if (y + hole.height / 2 < screen.height / 2) {
    const arrowTop = bottom + GAP;
    return { hole, arrow: { x: cx, y: arrowTop, dir: 'up' }, box: { top: arrowTop + ARROW_H + GAP } };
  }
  const arrowBottom = y - GAP;
  return {
    hole,
    arrow: { x: cx, y: arrowBottom - ARROW_H, dir: 'down' },
    box: { bottom: screen.height - arrowBottom + ARROW_H + GAP },
  };
}
