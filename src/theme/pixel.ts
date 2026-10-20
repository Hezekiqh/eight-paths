import type { ViewStyle } from 'react-native';

import { THEMES } from './palettes';
import { MODERN, PIXEL_FONTS, PIXEL_FRAME, PIXEL_RADIUS, colors as themeColors, classColors as themeClassColors } from './index';

export { spacing } from './index';

/**
 * The Other World's look: pixel windows whatever the habit-side theme. Under
 * a retro theme it shares that theme's colours; under Calm it borrows Night
 * Road, so the game keeps its RPG frames. World screens import from here
 * instead of '@/theme'.
 */
export const colors = MODERN ? THEMES.dark.colors : themeColors;
export const classColors = MODERN ? THEMES.dark.classColors : themeClassColors;
export const fonts = PIXEL_FONTS;
export const radius = PIXEL_RADIUS;
export const FRAME = PIXEL_FRAME;

export const windowStyle = {
  backgroundColor: colors.card,
  borderWidth: FRAME,
  borderColor: colors.frame,
  borderRadius: radius.lg,
  shadowColor: colors.shadow,
  shadowOpacity: 1,
  shadowRadius: 0,
  shadowOffset: { width: 4, height: 4 },
} satisfies ViewStyle;
