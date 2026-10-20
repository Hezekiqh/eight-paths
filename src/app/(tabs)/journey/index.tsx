import { SymbolView, type SFSymbol } from 'expo-symbols';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActivityCalendar } from '@/components/activity-calendar';
import { showDialog } from '@/components/dialog';
import { InfoButton, SectionHeader } from '@/components/info-button';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { BarChart } from '@/components/stats/bar-chart';
import { PathBars } from '@/components/stats/path-bars';
import { CLASSES, WEEKDAY_NAMES, type Stats, type StatsPeriod } from '@/game';
import { useClassInfo, usePlayer, useProgressSummary, useStats, useToday } from '@/store/hooks';
import type { ProgressSummary } from '@/store/selectors';
import { useTourScroller, useTourTarget } from '@/tutorial/tour';
import { colors, fonts, fs, spacing, windowStyle } from '@/theme';

const PERIODS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
] as const;

/** "this week", and the period it's compared with. */
const NOW: Record<StatsPeriod, string> = { week: 'this week', month: 'the last 30 days', year: 'the last year' };
/** Behind the big chart's ⓘ. */
const OVERVIEW_HELP: Record<StatsPeriod, string> = {
  week: 'The share of habits that were due this week and got done. Each bar is a day. Rest days and habits not scheduled that day don’t count against you.',
  month: 'The share of habits that were due in the last 30 days and got done. Each bar is a day. Rest days and habits not scheduled that day don’t count against you.',
  year: 'The share of habits that were due in the last year and got done. Each bar is a month. Rest days and habits not scheduled don’t count against you.',
};
const STREAK_HELP = 'Days in a row you’ve done at least one habit. Do nothing for a day and it starts again.';
const DAYS_HELP = 'Every day you’ve done at least one habit, since you started.';
const PATHS_HELP = 'How much of each Path’s habits got done.';
const INSIGHTS_HELP =
  'Swipe through what your habits say about you: when you usually do them, the one you do most, the one you keep least, and your longest streak going.';
const CALENDAR_HELP =
  'Each day is coloured by how much of what was due got done: green from half up, red below. The darker the colour, the closer to 100% or 0%. Grey days had nothing due.';
/** Label every day of the week, every week of the month, every month of the year. */
const LABEL_EVERY: Record<StatsPeriod, number> = { week: 1, month: 7, year: 1 };

const pct = (rate: number | null) => (rate === null ? '—' : `${Math.round(rate * 100)}%`);


/**
 * The Stats tab, pictures first and few words: how reliably you keep what you
 * schedule, for a week, a month or a year, as one big chart; your streak and
 * days shown up; then by Path, patterns and the calendar. Every
 * explanation sits behind an ⓘ.
 */
export default function StatsScreen() {
  const today = useToday();
  const classInfo = useClassInfo();
  const [period, setPeriod] = useState<StatsPeriod>('week');
  const s = useStats(period, today);
  const player = usePlayer();
  const summary = useProgressSummary(today);
  const scroller = useTourScroller();
  const chartRef = useTourTarget('journey', scroller);

  if (!classInfo || !player) return null;
  const color = classInfo.color;

  return (
    <Screen title="Stats" scrollRef={scroller.ref} onScroll={scroller.onScroll}>
      <Segmented options={PERIODS} value={period} onChange={setPeriod} color={color} />
      {/* The Keeper's tour points at the big chart. */}
      <View ref={chartRef} collapsable={false}>
        <Overview s={s} color={color} />
      </View>

      <View style={styles.tiles}>
        <Tile
          symbol="flame.fill"
          color={summary.showUp.current > 0 ? color : colors.textFaint}
          value={summary.showUp.current}
          label="Streak"
          onPress={() => showDialog('Streak', `${STREAK_HELP}\n\nYour best: ${summary.showUp.best}.`)}
        />
        <Tile
          symbol="sun.max.fill"
          color={color}
          value={summary.daysShownUp}
          label="Days"
          onPress={() => showDialog('Days shown up', DAYS_HELP)}
        />
      </View>

      <SectionHeader title="By Path" info={PATHS_HELP} />
      <View style={styles.card}>
        <PathBars paths={s.paths} />
      </View>

      <SectionHeader title="Insights" info={INSIGHTS_HELP} />
      <InsightCards s={s} color={color} />

      <SectionHeader title="Calendar" info={CALENDAR_HELP} />
      <ActivityCalendar today={today} />
    </Screen>
  );
}

/**
 * The big chart at the top: how much of what was due got done this period,
 * how that compares with the period before, and a bar for each day (or month).
 */
function Overview({ s, color }: { s: Stats; color: string }) {
  const p = s.period;
  const { current } = s.overall;
  return (
    <View style={styles.card}>
      <View style={styles.headline}>
        <Text style={[styles.rate, { color }]}>{pct(current.rate)}</Text>
        <View style={styles.headlineText}>
          <Text style={styles.headlineTitle}>done {NOW[p]}</Text>
        </View>
        <InfoButton title="Habits done" text={OVERVIEW_HELP[p]} />
      </View>
      <BarChart bars={s.timeline} color={color} height={p === 'month' ? 110 : 130} every={LABEL_EVERY[p]} />
    </View>
  );
}

/** A small number with its icon and one word; tapping says what it means. */
function Tile({
  symbol,
  color,
  value,
  label,
  onPress,
}: {
  symbol: SFSymbol;
  color: string;
  value: number;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityHint="Explains it"
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.7 }]}>
      <SymbolView name={symbol} tintColor={color} size={18} />
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** "7:42 PM", in the phone's own clock style. */
function clock(minutes: number): string {
  const date = new Date();
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

type Insight = { key: string; symbol: SFSymbol; title: string; value: string; detail: string };

/** Enough copies of the deck that swiping never reaches an end. */
const LOOPS = 200;

const weekdayName = (label: string) => WEEKDAY_NAMES[['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(label)];
const times = (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`;
const dayCount = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
const longDate = (key: string) =>
  new Date(`${key}T12:00:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

/** The twenty insights, from this period's stats and your whole journey. */
function buildInsights(s: Stats, summary: ProgressSummary): Insight[] {
  const i = s.insights;
  const now = NOW[s.period];
  const notYet = 'A few more days of habits';
  const path = (p: Stats['mostConsistent']) => (p ? CLASSES[p.dimension] : null);
  const strong = path(s.mostConsistent);
  const tending = path(s.needsTending);
  return [
    { key: 'time', symbol: 'clock.fill', title: 'Average completion time', value: i.averageTime === null ? '—' : clock(i.averageTime), detail: i.averageTime === null ? notYet : `Habits done ${now}` },
    { key: 'favorite', symbol: 'heart.fill', title: 'Favorite habit', value: i.favorite?.quest.title ?? '—', detail: i.favorite ? `Done ${times(i.favorite.done)} ${now}` : notYet },
    { key: 'least', symbol: 'heart.slash', title: 'Least favorite habit', value: i.leastFavorite?.quest.title ?? '—', detail: i.leastFavorite ? `${pct(i.leastFavorite.rate)} done ${now}` : notYet },
    { key: 'streak', symbol: 'flame.fill', title: 'Longest habit streak', value: i.longestStreak ? dayCount(i.longestStreak.days) : '—', detail: i.longestStreak?.quest.title ?? 'No streak going yet' },
    { key: 'best-day', symbol: 'calendar', title: 'Best day', value: i.bestWeekday ? weekdayName(i.bestWeekday.label) : '—', detail: i.bestWeekday ? `${pct(i.bestWeekday.rate)} done` : notYet },
    { key: 'worst-day', symbol: 'calendar.badge.exclamationmark', title: 'Hardest day', value: i.worstWeekday ? weekdayName(i.worstWeekday.label) : '—', detail: i.worstWeekday ? `${pct(i.worstWeekday.rate)} done` : notYet },
    { key: 'peak', symbol: 'sun.max.fill', title: 'Favorite time of day', value: i.peakTime ?? '—', detail: i.peakTime ? `When most habits get done` : notYet },
    { key: 'earliest', symbol: 'sunrise.fill', title: 'Earliest habit', value: i.earliest === null ? '—' : clock(i.earliest), detail: i.earliest === null ? notYet : `The earliest one ${now}` },
    { key: 'latest', symbol: 'moon.fill', title: 'Latest habit', value: i.latest === null ? '—' : clock(i.latest), detail: i.latest === null ? notYet : `The latest one ${now}` },
    { key: 'perfect', symbol: 'checkmark.seal.fill', title: 'Perfect days', value: String(i.perfectDays), detail: `Everything due got done, ${now}` },
    { key: 'busiest', symbol: 'bolt.fill', title: 'Busiest day', value: i.busiestDay ? `${i.busiestDay.count} habits` : '—', detail: i.busiestDay ? longDate(i.busiestDay.date) : notYet },
    { key: 'done', symbol: 'checkmark.circle.fill', title: 'Habits done', value: String(s.questsDone), detail: now[0].toUpperCase() + now.slice(1) },
    { key: 'per-day', symbol: 'chart.bar.fill', title: 'Habits a day', value: i.perDay.toFixed(1), detail: `On average, ${now}` },
    { key: 'active', symbol: 'list.bullet', title: 'Habits you keep', value: String(i.activeHabits), detail: 'Active right now' },
    { key: 'all-time-favorite', symbol: 'star.fill', title: 'All-time favorite', value: i.allTimeFavorite?.quest.title ?? '—', detail: i.allTimeFavorite ? `Done ${times(i.allTimeFavorite.count)}` : notYet },
    { key: 'all-time', symbol: 'sum', title: 'Habits done, all time', value: String(i.allTimeDone), detail: 'Since you started' },
    { key: 'strongest', symbol: 'arrow.up.circle.fill', title: 'Strongest Path', value: strong?.className ?? '—', detail: strong && s.mostConsistent ? `${strong.dimensionLabel} · ${pct(s.mostConsistent.current.rate)} done` : notYet },
    { key: 'tending', symbol: 'leaf.fill', title: 'Path to tend', value: tending?.className ?? '—', detail: tending && s.needsTending ? `${tending.dimensionLabel} · ${pct(s.needsTending.current.rate)} done` : 'Every Path is holding up' },
    { key: 'shown-up', symbol: 'figure.walk', title: 'Days shown up', value: String(summary.daysShownUp), detail: 'Days with at least one habit' },
    { key: 'best-run', symbol: 'trophy.fill', title: 'Best run of days', value: dayCount(summary.showUp.best), detail: 'Your most days in a row' },
  ];
}

/** One insight at a time; swipe either way, forever. */
function InsightCards({ s, color }: { s: Stats; color: string }) {
  const summary = useProgressSummary(useToday());
  const [width, setWidth] = useState(0);
  const cards = buildInsights(s, summary);
  const total = cards.length * LOOPS;
  const start = cards.length * (LOOPS / 2);

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.insightFrame}>
      {width > 0 && (
        <FlatList
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          data={Array.from({ length: total }, (_, n) => n)}
          keyExtractor={(n) => String(n)}
          initialScrollIndex={start}
          getItemLayout={(_, n) => ({ length: width, offset: width * n, index: n })}
          windowSize={3}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          renderItem={({ item }) => {
            const c = cards[item % cards.length];
            return (
              <View style={{ width }}>
                <View style={styles.insight} accessible accessibilityLabel={`${c.title}: ${c.value}. ${c.detail}`}>
                  <View style={styles.insightTop}>
                    <SymbolView name={c.symbol} tintColor={color} size={16} />
                    <Text style={styles.insightTitle}>{c.title}</Text>
                    <View style={styles.flex} />
                    <Text style={styles.insightCount}>
                      {(item % cards.length) + 1}/{cards.length}
                    </Text>
                  </View>
                  <Text style={styles.insightValue} numberOfLines={2} adjustsFontSizeToFit>
                    {c.value}
                  </Text>
                  <Text style={styles.insightDetail} numberOfLines={1}>
                    {c.detail}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: { ...windowStyle, flex: 1, alignItems: 'center', gap: 2, paddingVertical: spacing.md },
  tileValue: { color: colors.text, fontFamily: fonts.bold, fontSize: fs(28), fontVariant: ['tabular-nums'] },
  tileLabel: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12 },
  card: { ...windowStyle, padding: spacing.lg, gap: spacing.md },
  caption: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13 },
  headline: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rate: { fontFamily: fonts.bold, fontSize: fs(52), fontVariant: ['tabular-nums'] },
  headlineText: { flex: 1, gap: 2 },
  headlineTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: fs(20) },
  insightFrame: { minHeight: 140 },
  insight: { ...windowStyle, padding: spacing.lg, gap: spacing.sm, minHeight: 140, marginVertical: spacing.xs },
  insightCount: { color: colors.textFaint, fontFamily: fonts.regular, fontSize: 12, fontVariant: ['tabular-nums'] },
  flex: { flex: 1 },
  insightTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  insightTitle: { color: colors.textMuted, fontFamily: fonts.medium, fontSize: 13 },
  insightValue: { flex: 1, color: colors.text, fontFamily: fonts.bold, fontSize: fs(30) },
  insightDetail: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 13 },
});
