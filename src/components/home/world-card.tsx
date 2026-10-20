import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Portrait } from '@/components/world/portrait';
import { haptics } from '@/haptics';
import { useGameStore } from '@/store';
import { useObjectives } from '@/store/hooks';
import { COMPANIONS } from '@/story/companions';
import { colors, fonts, fs, radius, spacing, windowStyle } from '@/theme';
import { colors as pixelColors } from '@/theme/pixel';
import { useWorldStore } from '@/world/store';
import { heroAwake, useParty } from '@/world/use-party';
import type { WalkerId } from '@/world/walkers';

/**
 * The way into the Other World from Home: a small card with whoever walks the
 * World, in their own pixel art. Tapping it opens the game full screen; its
 * pause menu (or the World menu's close button) comes back here.
 */
export function WorldCard({ today, tourRef }: { today: string; tourRef?: React.Ref<View> }) {
  const [hero] = useParty();
  const origin = useGameStore((s) => s.player?.origin);
  const awake = useGameStore(heroAwake);
  const started = useWorldStore((s) => s.position !== null);
  const { unclaimed } = useObjectives(today);

  const subtitle = !origin
    ? 'Play the Game'
    : !awake
      ? `Finish a habit to wake ${COMPANIONS[origin].name}`
      : unclaimed > 0
        ? 'Rewards waiting on the quest board'
        : started
          ? `Continue as ${COMPANIONS[hero].name}`
          : 'Begin your journey';

  return (
    <Pressable
      ref={tourRef}
      accessibilityRole="button"
      accessibilityLabel={`Other World. ${subtitle}`}
      accessibilityHint="Opens the game. Turn your phone sideways."
      onPress={() => {
        haptics.tap();
        router.push({ pathname: '/world', params: { play: '1' } });
      }}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
      <View style={styles.portrait}>
        <Portrait sprite={hero as WalkerId} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>Other World</Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      {unclaimed > 0 && <View style={styles.dot} />}
      <SymbolView name="chevron.right" tintColor={colors.textFaint} size={14} weight="semibold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...windowStyle,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  // The game's own night sky behind its pixel art, so the hero reads as a window into it.
  portrait: {
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: pixelColors.background,
  },
  body: { flex: 1, gap: 2 },
  title: { color: colors.text, fontFamily: fonts.semibold, fontSize: fs(22) },
  subtitle: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
});
