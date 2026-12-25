/** What the game tells the lock screen: the selected hero and the next thing to do. */
export type Live = {
  hero: string;
  goal: string;
  rank: string;
  /** Changes whenever the hero's look changes. */
  art: string;
  kind: string;
  todo: string;
  count: number;
  need: number;
  world: string;
  done: boolean;
};

/** Widgets only see plain props, so pictures go in as file paths in the shared folder. */
export type CardProps = Live & { heroImage: string; faceImage: string };
