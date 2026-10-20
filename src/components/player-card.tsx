import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { XpBar } from '@/components/xp-bar';
import { MAX_HP } from '@/game/regulator';
import { haptics } from '@/haptics';
import { useHp, useRegulatorActive } from '@/regulator/hooks';
import { colors, fonts, fs, ls, spacing, windowStyle } from '@/theme';

/** Green and amber for the Regulator's steady days and potions. */
export const HP_COLORS = { high: '#3FA34D', mid: '#D9A400', low: '#D2453A' } as const;
/** The HP bar is always red, whatever it reads. */
export const HP_COLOR = HP_COLORS.low;

/** The labelled Dopamine Baseline bar: "HP", the bar, and the numbers under it. */
export function HpBar({ hp, height = 12 }: { hp: number; height?: number }) {
  return (
    <View style={styles.barRow} accessible accessibilityLabel={`Dopamine Baseline: ${hp} of ${MAX_HP}`}>
      <Text style={[styles.tag, styles.hpTag]}>HP</Text>
      <View style={styles.flex}>
        <XpBar fill={hp / MAX_HP} color={HP_COLOR} height={height} />
      </View>
    </View>
  );
}

/**
 * Under your name on Home, with the Dopamine Regulator on: the Dopamine
 * Baseline (HP) bar, "52 / 100 HP" under it, opening the Regulator. Nothing
 * otherwise: there is no player level or XP, only your heroes' Path levels.
 */
export function PlayerCard({ today }: { today: string }) {
  const active = useRegulatorActive();
  const { hp } = useHp(today);
  if (!active) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens the Dopamine Regulator"
      onPress={() => {
        haptics.tap();
        router.push('/regulator');
      }}
      accessibilityLabel={`Dopamine Baseline: ${hp} of ${MAX_HP}`}
      style={[styles.card, styles.barBlock]}>
      <XpBar fill={hp / MAX_HP} color={HP_COLOR} height={10} />
      <Text style={styles.barText}>
        {hp} / {MAX_HP} HP
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...windowStyle, padding: spacing.lg },
  flex: { flex: 1 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tag: { width: 24, fontFamily: fonts.bold, fontSize: fs(17), letterSpacing: ls(0.5) },
  hpTag: { color: '#D9A400' },
  // The bar, and its numbers under it on the left.
  barBlock: { gap: 2 },
  barText: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13, fontVariant: ['tabular-nums'] },
});
