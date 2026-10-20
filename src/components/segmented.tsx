import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '@/haptics';
import { MODERN, colors, fonts, fs, ls, radius, spacing, windowStyle } from '@/theme';
import * as pixel from '@/theme/pixel';

type Props<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  color: string;
  /** The Other World's pixel look, whatever the theme. */
  look?: 'pixel';
};

/**
 * A row of choices. In Calm: a soft track with the chosen option on a raised
 * pill, like iOS. In the retro themes (and the Other World): a pixel window
 * with a heart beside the chosen label.
 */
export function Segmented<T extends string>({ options, value, onChange, color, look }: Props<T>) {
  const calm = MODERN && look !== 'pixel';
  const s = calm ? calmStyles : look === 'pixel' ? pixelStyles : retroStyles;
  return (
    <View style={s.track} accessibilityRole="tablist">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              haptics.select();
              onChange(o.value);
            }}
            style={[s.segment, selected && calm && calmStyles.selected]}>
            <View style={s.labelRow}>
              {selected && !calm && <SymbolView name="heart.fill" tintColor={color} size={11} />}
              <Text
                style={[s.label, selected && (calm ? calmStyles.selectedLabel : { color })]}
                numberOfLines={1}
                adjustsFontSizeToFit>
                {calm ? o.label : o.label.toUpperCase()}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const calmStyles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.cardRaised,
    borderRadius: radius.md,
    padding: 3,
  },
  segment: { flex: 1, paddingVertical: 7, alignItems: 'center', borderRadius: radius.md - 2 },
  selected: {
    backgroundColor: colors.card,
    shadowColor: colors.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  labelRow: { flexDirection: 'row', alignItems: 'center' },
  label: { color: colors.textMuted, fontSize: 14, fontFamily: fonts.medium },
  selectedLabel: { color: colors.text, fontFamily: fonts.semibold },
});

const retroStyles = StyleSheet.create({
  track: { flexDirection: 'row', ...windowStyle, padding: 3 },
  segment: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { color: colors.textMuted, fontSize: fs(18), fontFamily: fonts.bold, letterSpacing: ls(1) },
});

const pixelStyles = StyleSheet.create({
  track: { flexDirection: 'row', ...pixel.windowStyle, padding: 3 },
  segment: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { color: pixel.colors.textMuted, fontSize: 18, fontFamily: pixel.fonts.bold, letterSpacing: 1 },
});
