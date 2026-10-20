import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Segmented } from '@/components/segmented';
import type { ClassInfo, Dimension, RadarFilter } from '@/game';
import { useDimensionStats, useRadar } from '@/store/hooks';
import { spacing } from '@/theme';

import { RadarChart } from './radar-chart';

const FILTERS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'all', label: 'All-time' },
] as const;

type Props = { today: string; classInfo: ClassInfo; /** The chart's size; by default as wide as the screen allows, up to 380. */ size?: number };

export function RadarCard({ today, classInfo, size: fixedSize }: Props) {
  const [filter, setFilter] = useState<RadarFilter>('week');
  const radar = useRadar(filter, today);
  const stats = useDimensionStats(today);
  const { width } = useWindowDimensions();
  const size = fixedSize ?? Math.min(width - spacing.lg * 2, 380);

  const opacity = Object.fromEntries(stats.map((s) => [s.dimension, s.opacity])) as Record<Dimension, number>;

  return (
    <View style={styles.card}>
      <Segmented options={FILTERS} value={filter} onChange={setFilter} color={classInfo.color} />
      <View style={styles.chart}>
        <RadarChart
          size={size}
          color={classInfo.color}
          current={radar.current}
          ghost={radar.ghost}
          opacity={opacity}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  chart: { alignItems: 'center' },
});
