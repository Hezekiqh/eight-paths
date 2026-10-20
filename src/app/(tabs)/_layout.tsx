import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeeperTour } from '@/components/keeper-tour';
import { RetroTabButton } from '@/components/retro-tab-bar';
import { useNewOfferCount } from '@/social/notices';
import { useInviteRewards } from '@/social/rewards';
import { useKeeperActions } from '@/notifications/use-keeper-actions';
import { useKeeperAsk } from '@/notifications/use-keeper-ask';
import { useKeeperStatsTracking } from '@/notifications/use-keeper-stats';
import { usePurchases } from '@/premium/purchases';
import { usePotionWatch } from '@/regulator/use-potion';
import { useSocialSync } from '@/social/sync';
import {
  useCharacterDraws,
  useReminderSync,
  useRevealQueue,
  useSettleOnDayChange,
  useToday,
} from '@/store/hooks';
import { FRAME, MODERN, colors, spacing } from '@/theme';

export default function TabsLayout() {
  const today = useToday();
  useSettleOnDayChange(today);
  useCharacterDraws();
  useRevealQueue();
  useReminderSync(today);
  useKeeperAsk(today);
  useKeeperStatsTracking();
  useKeeperActions();
  useSocialSync();
  usePurchases();
  useInviteRewards();
  usePotionWatch(today);
  const insets = useSafeAreaInsets();
  const newOffers = useNewOfferCount();

  return (
    <Tabs style={styles.root}>
      <TabSlot />
      <TabList
        style={[
          styles.bar,
          {
            paddingBottom: Math.max(insets.bottom, spacing.sm),
            // Clear the notch if the phone is still sideways.
            paddingLeft: Math.max(insets.left, spacing.sm),
            paddingRight: Math.max(insets.right, spacing.sm),
          },
        ]}>
        {/* Home is the index route, so the app opens on it. Its hero card leads into the Other World. */}
        <TabTrigger name="index" href="/" asChild>
          <RetroTabButton label="Home" icon="script" symbol="checkmark.circle" />
        </TabTrigger>
        <TabTrigger name="journey" href="/journey" asChild>
          <RetroTabButton label="Stats" icon="chart" symbol="chart.bar" />
        </TabTrigger>
        <TabTrigger name="social-tab" href="/social-tab" asChild>
          <RetroTabButton
            label="Social"
            icon="users"
            symbol="person.2"
            badge={newOffers > 0}
            badgeLabel="new trade offers"
          />
        </TabTrigger>
        {/* Last: the heroes, the story so far, and Settings. */}
        <TabTrigger name="collection" href="/collection" asChild>
          <RetroTabButton label="Collection" icon="star" symbol="square.grid.2x2" />
        </TabTrigger>
      </TabList>
      {/* The Keeper's tour, walking from tab to tab. */}
      <KeeperTour />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  // Pinned to the bottom, flush with the screen edges: a hairline in Calm, a framed menu window in retro themes.
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: MODERN ? StyleSheet.hairlineWidth : FRAME,
    borderColor: MODERN ? colors.border : colors.frame,
    paddingTop: spacing.xs,
  },
});
