import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { haptics } from '@/haptics';
import { colors, fonts, spacing, windowStyle } from '@/theme/pixel';
import { COMPANIONS, type CharacterId } from '@/story/companions';
import { useGameStore } from '@/store';
import { useWorldStore } from '@/world/store';
import { showDialog } from '@/components/dialog';

/**
 * The World's upright menu, over Home: jump back into the sideways game,
 * start it all again, or close it and go back to the habits. The story so
 * far and Settings live in Collection.
 */
export function WorldHub({ onPlay, onClose }: { onPlay: () => void; onClose: () => void }) {
  const position = useWorldStore((s) => s.position);
  const discovered = useWorldStore((s) => s.discovered);
  // First the Keeper asks who you look like (stepping outside asks it); then no Other World
  // until the first habit wakes that hero (an old save, with no `owned`, has everyone already).
  const origin = useGameStore((s) => s.player?.origin);
  const awake = useGameStore((s) => !s.player?.origin || s.owned === null || (s.owned[s.player.origin] ?? 0) > 0);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title} accessibilityRole="header">
            Other World
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to habits"
            hitSlop={12}
            onPress={() => {
              haptics.tap();
              onClose();
            }}
            style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}>
            <SymbolView name="xmark" tintColor={colors.text} size={16} weight="bold" />
          </Pressable>
        </View>
        {awake || !origin ? <Play started={position !== null} onPlay={onPlay} /> : <Asleep id={origin} />}
        <Restart started={position !== null || discovered.length > 0} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Play({ started, onPlay }: { started: boolean; onPlay: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens the game. Turn your phone sideways."
      onPress={() => {
        haptics.tap();
        onPlay();
      }}
      style={({ pressed }) => [styles.play, pressed && { opacity: 0.8 }]}>
      <Text style={styles.playLabel}>{started ? '▶︎  JUMP BACK IN' : '▶︎  PLAY'}</Text>
      <Text style={styles.playHint}>Turn your phone sideways</Text>
    </Pressable>
  );
}

/** Before the first habit: the door stays shut, and the hero you chose sleeps. */
function Asleep({ id }: { id: CharacterId }) {
  const { name } = COMPANIONS[id];
  return (
    <View style={styles.asleep} accessible>
      <Text style={styles.asleepLabel}>{name.toUpperCase()} IS ASLEEP</Text>
      <Text style={styles.how}>Finish your first habit to wake {name}. Then you can play.</Text>
    </View>
  );
}

/** Start the Other World over, after an "are you sure". Habits, levels and the collection stay as they are. */
function Restart({ started }: { started: boolean }) {
  if (!started) return null;
  const confirm = () => {
    haptics.tap();
    showDialog(
      'Restart the Other World?',
      "You'll start again on the Archive floor. Every place found, story choice, Heart Piece and lore page in the Other World is forgotten. Your habits, levels and heroes stay. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restart',
          style: 'destructive',
          onPress: () => {
            useWorldStore.getState().restart();
            haptics.select();
          },
        },
      ],
    );
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Asks first. Starts the Other World from the beginning."
      onPress={confirm}
      style={({ pressed }) => [styles.restart, pressed && { opacity: 0.7 }]}>
      <Text style={styles.restartLabel}>RESTART THE OTHER WORLD</Text>
      <Text style={styles.how}>Start the story again from the Archive floor. Your habits stay.</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 120 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  title: { flex: 1, color: colors.text, fontSize: 36, fontFamily: fonts.bold },
  close: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.frame,
    backgroundColor: colors.card,
  },
  play: {
    borderWidth: 3,
    borderColor: colors.frame,
    backgroundColor: colors.accent,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    gap: 2,
  },
  playLabel: { color: colors.background, fontFamily: fonts.bold, fontSize: 26, letterSpacing: 1 },
  playHint: { color: colors.background, fontFamily: fonts.regular, fontSize: 13, opacity: 0.8 },
  how: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  asleep: { ...windowStyle, padding: spacing.lg, gap: 4, alignItems: 'center' },
  asleepLabel: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: 22, letterSpacing: 1 },
  restart: { ...windowStyle, padding: spacing.lg, gap: 4, alignItems: 'center' },
  restartLabel: { color: colors.danger, fontFamily: fonts.bold, fontSize: 18, letterSpacing: 1 },
});
