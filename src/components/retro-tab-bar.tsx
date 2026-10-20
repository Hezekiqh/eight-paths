import type { TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { forwardRef } from 'react';
import { Pressable, StyleSheet, View, type View as ViewType } from 'react-native';

import { PixelIcon } from '@/components/pixel-icon';
import type { PixelIconName } from '@/components/pixel-icons';
import { haptics } from '@/haptics';
import { useTourTarget } from '@/tutorial/tour';
import { MODERN, colors, spacing } from '@/theme';

type Props = TabTriggerSlotProps & {
  label: string;
  icon: PixelIconName;
  /** The Calm tab bar's icon: an SF Symbol, filled while the tab is open. */
  symbol: SFSymbol;
  /** Shows a gold dot: something here is waiting for the player. */
  badge?: boolean;
  /** What the dot means, for VoiceOver. */
  badgeLabel?: string;
};

/**
 * One tab, an icon only (the label is kept for VoiceOver and the tour). In
 * Calm: an SF Symbol, filled and in the accent colour while open. In the retro themes: a pixel icon only,
 * with the label kept for VoiceOver; the open tab turns gold and gets a heart
 * cursor, like picking an option in an old RPG battle menu.
 */
export const RetroTabButton = forwardRef<ViewType, Props>(function RetroTabButton(
  { label, icon, symbol, badge, badgeLabel = 'rewards to claim', isFocused, onPress, ...props },
  ref,
) {
  // The Keeper's tour points at tabs by their label.
  const tourRef = useTourTarget(`tab:${label}`);
  const tint = isFocused ? colors.accent : colors.textMuted;
  return (
    <Pressable
      ref={ref}
      {...props}
      onPress={(e) => {
        if (!isFocused) haptics.select();
        onPress?.(e);
      }}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={badge ? `${label}, ${badgeLabel}` : label}
      style={styles.tab}>
      {MODERN ? (
        <View ref={tourRef} collapsable={false} style={styles.calm}>
          <View>
            <SymbolView name={(isFocused ? `${symbol}.fill` : symbol) as SFSymbol} tintColor={tint} size={26} />
            {badge && <View style={styles.dot} />}
          </View>
        </View>
      ) : (
        <View ref={tourRef} collapsable={false}>
          {isFocused && (
            <View style={styles.cursor}>
              <PixelIcon name="heart" color={colors.accent} size={12} />
            </View>
          )}
          <PixelIcon name={icon} color={tint} size={24} />
          {badge && <View style={styles.badge} />}
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.md },
  calm: { alignItems: 'center' },
  dot: {
    position: 'absolute',
    top: -1,
    right: -4,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.card,
  },
  /** Sits left of the icon without nudging it off centre. */
  cursor: { position: 'absolute', left: -16, top: 6 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -6,
    width: 9,
    height: 9,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.card,
  },
});
