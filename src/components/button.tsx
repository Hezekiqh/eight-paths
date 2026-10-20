import { Pressable, StyleSheet, Text } from 'react-native';

import { haptics } from '@/haptics';
import { FRAME, MODERN, colors, fonts, fs, ls, radius, spacing } from '@/theme';
import * as pixel from '@/theme/pixel';

type Props = {
  title: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
  variant?: 'solid' | 'ghost';
  /** The Other World's pixel look, whatever the theme. */
  look?: 'pixel';
};

/**
 * In Calm: a rounded, filled button with its label in sentence case. In the
 * retro themes (and the Other World): a framed key with a hard shadow that
 * presses into it.
 */
export function Button({ title, onPress, color, disabled, variant = 'solid', look }: Props) {
  const calm = MODERN && look !== 'pixel';
  const palette = look === 'pixel' ? pixel.colors : colors;
  const tint = color ?? palette.accent;
  const solid = variant === 'solid';
  const s = calm ? calmStyles : look === 'pixel' ? pixelStyles : retroStyles;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        s.base,
        solid ? { backgroundColor: tint, borderColor: calm ? tint : palette.frame } : { borderColor: tint },
        pressed && s.pressed,
        disabled && { opacity: 0.4 },
      ]}>
      <Text style={[s.label, { color: solid ? (calm ? colors.card : palette.background) : tint }]}>
        {calm ? title : title.toUpperCase()}
      </Text>
    </Pressable>
  );
}

const calmStyles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  label: { fontSize: 17, fontFamily: fonts.semibold },
});

const retroStyles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    borderWidth: FRAME,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    shadowColor: colors.shadow,
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 4, height: 4 },
  },
  // Pressing pushes the button into its shadow, like a real key.
  pressed: { transform: [{ translateX: 3 }, { translateY: 3 }], shadowOffset: { width: 1, height: 1 } },
  label: { fontSize: fs(22), fontFamily: fonts.bold, letterSpacing: ls(1.5) },
});

const pixelStyles = StyleSheet.create({
  base: {
    borderRadius: pixel.radius.pill,
    borderWidth: pixel.FRAME,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    shadowColor: pixel.colors.shadow,
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 4, height: 4 },
  },
  pressed: { transform: [{ translateX: 3 }, { translateY: 3 }], shadowOffset: { width: 1, height: 1 } },
  label: { fontSize: 22, fontFamily: pixel.fonts.bold, letterSpacing: 1.5 },
});
