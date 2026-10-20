import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { close } from '@/components/modal-header';
import { SettingsPanel } from '@/components/settings-panel';
import { useClassInfo } from '@/store/hooks';
import { colors, fonts, fs, spacing } from '@/theme';

/** Every setting in the app, opened from the gear at the top of Collection. */
export default function Settings() {
  const color = useClassInfo()?.color ?? colors.accent;
  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.bar}>
        <Text style={styles.title} accessibilityRole="header">
          Settings
        </Text>
        <Pressable accessibilityRole="button" onPress={close} hitSlop={12}>
          <Text style={[styles.done, { color }]}>Done</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <SettingsPanel />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontSize: fs(26), fontFamily: fonts.bold },
  done: { fontSize: fs(22), fontFamily: fonts.bold },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
});
