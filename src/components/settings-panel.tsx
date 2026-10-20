import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Switch, Text, View } from 'react-native';

import { playSound, useAudioSettings } from '@/audio';
import { Segmented } from '@/components/segmented';
import { KeeperStatusRows } from '@/components/keeper-status';
import { NameRows } from '@/components/name-rows';
import { RegulatorRow } from '@/components/regulator-row';
import { SettingsRow } from '@/components/settings-row';
import { ThemePicker } from '@/components/theme-picker';
import { HINTS, SCHEMES } from '@/components/world/pause-menu';
import { formatTime, parseTime, type DayReminders } from '@/game';
import { haptics } from '@/haptics';
import { ensureReminderPermission } from '@/notifications';
import { premiumEnabled } from '@/premium/config';
import { usePremium } from '@/premium/store';
import { shareFriendCode } from '@/social/api';
import { useSocial } from '@/social/store';
import { useGameStore } from '@/store';
import { NOT_CONFIRMED, deleteAccountOnly, deleteEverything } from '@/store/delete-everything';
import { useClassInfo, useLearnedReminderTime, usePlayer, useToday } from '@/store/hooks';
import { caps, colors, fonts, fs, ls, spacing, theme, windowStyle } from '@/theme';
import { useTour } from '@/tutorial/tour';
import { SPEED_HINTS, SPEEDS } from '@/world/speed';
import { useWorldStore } from '@/world/store';
import { showDialog } from '@/components/dialog';
import { useSession } from '@/store/session';

/** "7:25 PM", in the phone's own clock style. */
function clock(time: string): string {
  const { hour, minute } = parseTime(time);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

const DAY_CALL_OPTIONS: { value: DayReminders; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'bookends', label: 'Noon' },
  { value: '4', label: '4h' },
  { value: '2', label: '2h' },
  { value: '1', label: '1h' },
];

const DAY_CALL_HINTS: Record<DayReminders, string> = {
  off: 'Only the call at your usual time.',
  bookends: 'At noon and 9 PM, while any habits are still unfinished.',
  '4': 'At noon, every 4 hours, and 9 PM, while any habits are still unfinished.',
  '2': 'At noon, every 2 hours, and 9 PM, while any habits are still unfinished.',
  '1': 'Every hour from noon to 9 PM, while any habits are still unfinished.',
};

function openSupport() {
  showDialog(
    '988 Suicide & Crisis Lifeline',
    'Free, confidential support, 24/7, in the US. If you are in immediate danger, call 911.',
    [
      { text: 'Call 988', onPress: () => Linking.openURL('tel:988') },
      { text: 'Text 988', onPress: () => Linking.openURL('sms:988') },
      { text: 'Cancel', style: 'cancel' },
    ],
  );
}

const VIEWS = [
  { value: 'app', label: 'App' },
  { value: 'gameplay', label: 'Gameplay' },
] as const;

/**
 * Every setting on one scrolling screen, split App | Gameplay. App: the
 * Dopamine Regulator, options, notifications, the account, and themes last.
 * Gameplay: controls, speed, sounds, vibration, class and the intro. View tutorial sits in App.
 */
export function SettingsPanel() {
  const [view, setView] = useState<(typeof VIEWS)[number]['value']>('app');
  const player = usePlayer();
  const classInfo = useClassInfo();
  const today = useToday();
  const setNotificationTime = useGameStore((s) => s.setNotificationTime);
  const setSmartReminders = useGameStore((s) => s.setSmartReminders);
  const setDayReminders = useGameStore((s) => s.setDayReminders);
  const setHapticsEnabled = useGameStore((s) => s.setHapticsEnabled);
  const { sounds, setSounds } = useAudioSettings();
  const learnedTime = useLearnedReminderTime();
  const replayTour = useTour((s) => s.replay);
  const replayIntro = useSession((s) => s.replayIntro);
  const controls = useWorldStore((s) => s.controls);
  const setControls = useWorldStore((s) => s.setControls);
  const speed = useWorldStore((s) => s.speed);
  const setSpeed = useWorldStore((s) => s.setSpeed);
  const profile = useSocial((s) => s.profile);
  const premium = usePremium((s) => s.premium);

  if (!player || !classInfo) return null;
  const color = classInfo.color;

  const { hour, minute } = parseTime(player.notificationTime);
  const reminder = new Date();
  reminder.setHours(hour, minute, 0, 0);

  // Asks first, since it can't be undone.
  const confirmDelete = () => {
    haptics.tap();
    showDialog(
      'Delete your account?',
      profile
        ? "Your username, founder number, friends and heroes are deleted from the server, and you're signed out. Your game on this phone stays. This can't be undone, and your founder number won't come back."
        : "Every quest, level, hero and place in the Other World on this phone is erased, and you begin again from the very start. Premium stays. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          // Signed in: only the account goes, and the sign-in screen opens. Otherwise the game is erased.
          onPress: () =>
            (profile ? deleteAccountOnly() : deleteEverything())
              .then((r) => {
                if (r === 'canceled') showDialog('Nothing was deleted', NOT_CONFIRMED);
                else if (profile) router.push('/social');
              })
              .catch((e: Error) => showDialog('Not deleted', e.message)),
        },
      ],
    );
  };

  const gameplay = (
    <>
      <View style={styles.list}>
        <View style={styles.controls}>
          <Text style={styles.label}>Controls</Text>
          <Segmented options={SCHEMES} value={controls} onChange={setControls} color={color} />
          <Text style={styles.hint}>{HINTS[controls]}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.controls}>
          <Text style={styles.label}>Game speed</Text>
          <Segmented options={SPEEDS} value={speed} onChange={setSpeed} color={color} />
          <Text style={styles.hint}>{SPEED_HINTS[speed]}</Text>
        </View>
      </View>
      <View style={styles.list}>
        <SettingsRow
          icon="volume-2"
          iconColor={color}
          title="Sounds"
          accessory={
            <Switch
              value={sounds}
              onValueChange={(on) => {
                setSounds(on);
                if (on) playSound('quest');
              }}
              trackColor={{ true: color }}
            />
          }
        />
        <View style={styles.divider} />
        <SettingsRow
          icon="vibrate"
          iconColor={color}
          title="Vibration"
          accessory={
            <Switch
              value={player.hapticsEnabled}
              onValueChange={(on) => {
                setHapticsEnabled(on);
                if (on) haptics.success();
              }}
              trackColor={{ true: color }}
            />
          }
        />
        <View style={styles.divider} />
        <SettingsRow
          icon="repeat"
          iconColor={color}
          title="Change class"
          subtitle={classInfo.className}
          onPress={() => router.push('/change-class')}
        />
        <View style={styles.divider} />
        <SettingsRow icon="script" iconColor={color} title="Watch the intro" onPress={replayIntro} />
      </View>
    </>
  );

  const app = (
    <>
      <RegulatorRow today={today} color={color} />

      <Text style={styles.section}>{caps('Options')}</Text>
      <View style={styles.list}>
        <NameRows color={color} divider={<View style={styles.divider} />} />
        <View style={styles.divider} />
        <SettingsRow
          icon="map"
          iconColor={color}
          title="View tutorial"
          onPress={() => {
            replayTour();
            // Back to Home, closing Settings, where the Keeper starts again.
            router.navigate('/');
          }}
        />
        {premiumEnabled && (
          <>
            <View style={styles.divider} />
            <SettingsRow
              icon="star"
              iconColor={color}
              title="Eight Paths Premium"
              subtitle={premium ? 'Active · thank you' : undefined}
              onPress={() => router.push('/paywall')}
            />
          </>
        )}
        {profile && (
          <>
            <View style={styles.divider} />
            <SettingsRow
              icon="users"
              iconColor={color}
              title="Friends and account"
              onPress={() => router.push('/social')}
            />
            <View style={styles.divider} />
            <SettingsRow
              icon="share"
              iconColor={color}
              title="Share friend code"
              subtitle={profile.friendCode}
              onPress={() => shareFriendCode(profile.friendCode)}
            />
          </>
        )}
      </View>

      <Text style={styles.section}>{caps('Notifications')}</Text>
      <View style={styles.list}>
        <SettingsRow
          icon="bell"
          iconColor={color}
          title="At my usual time"
          subtitle={learnedTime ? `Around ${clock(learnedTime)}` : `Learning; until then ${clock(player.notificationTime)}`}
          accessory={
            <Switch
              value={player.smartReminders}
              onValueChange={(on) => {
                setSmartReminders(on);
                ensureReminderPermission();
              }}
              trackColor={{ true: color }}
            />
          }
        />
        <View style={styles.divider} />
        <SettingsRow
          icon="bell"
          iconColor={color}
          title={player.smartReminders ? 'Set time' : 'Reminder time'}
          accessory={
            <DateTimePicker
              value={reminder}
              mode="time"
              display="compact"
              themeVariant={theme.dark ? 'dark' : 'light'}
              accentColor={color}
              minuteInterval={5}
              onValueChange={(_, date) => {
                setNotificationTime(formatTime(date.getHours(), date.getMinutes()));
                ensureReminderPermission();
              }}
            />
          }
        />
        <View style={styles.divider} />
        <View style={styles.controls}>
          <Text style={styles.label}>Reminders for unfinished habits</Text>
          <Segmented
            options={DAY_CALL_OPTIONS}
            value={player.dayReminders}
            onChange={(value) => {
              setDayReminders(value);
              if (value !== 'off') ensureReminderPermission();
            }}
            color={color}
          />
          <Text style={styles.hint}>{DAY_CALL_HINTS[player.dayReminders]}</Text>
        </View>
        <View style={styles.divider} />
        <KeeperStatusRows color={color} />
      </View>

      <Text style={styles.section}>{caps('Account')}</Text>
      <View style={styles.list}>
        <SettingsRow icon="trash" iconColor={colors.danger} title="Delete account" onPress={confirmDelete} />
        <View style={styles.divider} />
        <SettingsRow
          icon="heart"
          iconColor={colors.danger}
          title="Get support"
          subtitle="Call or text 988 (US)"
          onPress={openSupport}
        />
      </View>

      <Text style={styles.section}>{caps('Themes')}</Text>
      <View style={[styles.list, styles.padded]}>
        <ThemePicker />
      </View>
      <Text style={styles.disclaimer}>
        Eight Paths is a habit game. It is not a medical, clinical or mental health service.
      </Text>
    </>
  );

  return (
    <View style={styles.panel}>
      <Segmented options={VIEWS} value={view} onChange={setView} color={color} />
      {view === 'app' ? app : gameplay}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.md },
  section: { color: colors.textMuted, fontSize: fs(16), fontFamily: fonts.bold, letterSpacing: ls(1.2), marginTop: spacing.sm },
  list: { ...windowStyle, overflow: 'hidden' },
  padded: { padding: spacing.md },
  controls: { padding: spacing.md, gap: spacing.sm },
  label: { color: colors.text, fontFamily: fonts.bold, fontSize: fs(17) },
  hint: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 56 },
  disclaimer: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
