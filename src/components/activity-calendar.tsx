import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '@/haptics';
import { monthOf, shiftMonth } from '@/game';
import { useCalendar } from '@/store/hooks';
import type { CalendarDay } from '@/store/selectors';
import { caps, colors, fonts, fs, ls, radius, spacing, windowStyle } from '@/theme';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Red under half done, green from half up: dark red at 0%, dark green at 100%. */
const RED = { light: [244, 178, 172], dark: [127, 23, 23] };
const GREEN = { light: [178, 226, 184], dark: [22, 101, 52] };

const mix = (from: number[], to: number[], t: number) =>
  `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * t)).join(', ')})`;

/** A day's colour from its completion rate; null (nothing due) stays plain. */
export function dayColor(rate: number | null): string | null {
  if (rate === null) return null;
  return rate < 0.5 ? mix(RED.light, RED.dark, (0.5 - rate) / 0.5) : mix(GREEN.light, GREEN.dark, (rate - 0.5) / 0.5);
}

/** White numbers on the darker half of each scale. */
const isDark = (rate: number) => rate < 0.25 || rate > 0.75;

function Day({ day, today }: { day: CalendarDay; today: string }) {
  const fill = day.outside ? null : dayColor(day.rate);
  const dark = fill !== null && isDark(day.rate!);
  const label = day.outside
    ? `${day.date}`
    : `${day.date}: ${day.rate === null ? 'nothing due' : `${Math.round(day.rate * 100)}% done`}`;
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.day,
        { backgroundColor: fill ?? (day.outside ? 'transparent' : colors.cardRaised) },
        day.date === today && styles.today,
      ]}>
      <Text
        style={[
          styles.dayNumber,
          day.outside && styles.dayOutside,
          fill !== null && { color: dark ? '#FFFFFF' : '#1C1C1E' },
        ]}>
        {day.day}
      </Text>
    </View>
  );
}

/**
 * A month of habits as a calendar: each day red or green by how much of what
 * was due got done (dark red at 0%, dark green at 100%, green from half up).
 * Days with nothing due stay plain; days before the journey or still to come
 * are dimmed.
 */
export function ActivityCalendar({ today }: { today: string }) {
  const [month, setMonth] = useState(monthOf(today));
  const calendar = useCalendar(month, today);
  const canBack = month > calendar.firstMonth;
  const canForward = month < calendar.currentMonth;

  const go = (delta: number) => {
    haptics.select();
    setMonth((m) => shiftMonth(m, delta));
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          accessibilityState={{ disabled: !canBack }}
          disabled={!canBack}
          onPress={() => go(-1)}
          hitSlop={12}>
          <SymbolView name="chevron.left" tintColor={canBack ? colors.accent : colors.border} size={18} weight="bold" />
        </Pressable>
        <Text style={styles.title}>{caps(calendar.title)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          accessibilityState={{ disabled: !canForward }}
          disabled={!canForward}
          onPress={() => go(1)}
          hitSlop={12}>
          <SymbolView name="chevron.right" tintColor={canForward ? colors.accent : colors.border} size={18} weight="bold" />
        </Pressable>
      </View>

      <View style={styles.row}>
        {WEEKDAYS.map((d, i) => (
          <Text key={i} style={styles.weekday}>
            {d}
          </Text>
        ))}
      </View>
      {calendar.weeks.map((week, w) => (
        <View key={w} style={styles.row}>
          {week.map((day, d) =>
            day ? (
              <View key={day.date} style={styles.slot}>
                <Day day={day} today={today} />
              </View>
            ) : (
              <View key={`pad-${d}`} style={styles.slot} />
            ),
          )}
        </View>
      ))}

      <View style={styles.legend}>
        <Text style={styles.legendText}>0%</Text>
        {[0, 0.25, 0.49, 0.5, 0.75, 1].map((rate) => (
          <View key={rate} style={[styles.legendCell, { backgroundColor: dayColor(rate)! }]} />
        ))}
        <Text style={styles.legendText}>100%</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...windowStyle, padding: spacing.lg, gap: spacing.xs, marginTop: spacing.sm },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  title: { color: colors.text, fontFamily: fonts.bold, fontSize: fs(22), letterSpacing: ls(1) },
  row: { flexDirection: 'row' },
  slot: { flex: 1, aspectRatio: 1, padding: 2 },
  weekday: { flex: 1, textAlign: 'center', color: colors.textMuted, fontFamily: fonts.bold, fontSize: fs(15) },
  day: { flex: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 2, borderColor: colors.text },
  dayNumber: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: fs(18), fontVariant: ['tabular-nums'] },
  dayOutside: { color: colors.border },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'center', marginTop: spacing.sm },
  legendText: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13 },
  legendCell: { width: 12, height: 12, borderRadius: 2 },
});
