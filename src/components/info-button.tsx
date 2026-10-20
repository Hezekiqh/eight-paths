import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { showDialog } from '@/components/dialog';
import { haptics } from '@/haptics';
import { caps, colors, fonts, fs, ls, spacing } from '@/theme';

type InfoProps = {
  /** The explanation's title, and what VoiceOver reads ("About Streaks"). */
  title: string;
  /** What it means, for anyone who wants to learn more. */
  text: string;
  size?: number;
};

/**
 * A small ⓘ: the explanation lives behind it instead of on the screen, so
 * screens stay light on words and the curious can still learn more.
 */
export function InfoButton({ title, text, size = 16 }: InfoProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`About ${title}`}
      hitSlop={12}
      onPress={() => {
        haptics.tap();
        showDialog(title, text);
      }}
      style={({ pressed }) => pressed && { opacity: 0.5 }}>
      <SymbolView name="info.circle" tintColor={colors.textFaint} size={size} />
    </Pressable>
  );
}

/** A section's small heading, with its ⓘ beside it when there's more to know. */
export function SectionHeader({ title, info, right }: { title: string; info?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.title} accessibilityRole="header">
        {caps(title)}
      </Text>
      {info && <InfoButton title={title} text={info} size={14} />}
      <View style={styles.flex} />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
  title: { color: colors.textMuted, fontSize: fs(16), fontFamily: fonts.bold, letterSpacing: ls(1.2) },
  flex: { flex: 1 },
});
