import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CollectionGrid } from '@/components/collection-grid';
import { Screen } from '@/components/screen';
import { LoreScroll } from '@/components/world/lore-scroll';
import { MemoryScroll } from '@/components/world/memory-scroll';
import { XpBar } from '@/components/xp-bar';
import { haptics } from '@/haptics';
import { useStanding } from '@/social/use-standing';
import { useClassInfo, useCollection } from '@/store/hooks';
import type { CollectionEntry } from '@/store/selectors';
import { RARITY_TIERS, type Rarity } from '@/story/companions';
import { colors, fonts, fs, spacing, windowStyle } from '@/theme';
import { useTourScroller, useTourTarget } from '@/tutorial/tour';
import { TALE, taleProgress } from '@/world/tale';
import { useWorldStore } from '@/world/store';

const RARITIES: Rarity[] = [5, 4, 3, 2, 1];

/**
 * The Collection tab: how many heroes you've woken, by rarity, then every hero
 * there is, and under them the story so far. The gear at the top opens Settings.
 */
export default function CollectionScreen() {
  const classInfo = useClassInfo();
  const collection = useCollection();
  const standing = useStanding();
  const scroller = useTourScroller();
  const collectionRef = useTourTarget('collection', scroller);

  if (!classInfo) return null;
  const total = collection.entries.length;

  return (
    <Screen
      title="Collection"
      scrollRef={scroller.ref}
      onScroll={scroller.onScroll}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          hitSlop={12}
          onPress={() => {
            haptics.tap();
            router.push('/settings');
          }}
          style={({ pressed }) => [styles.gear, pressed && { opacity: 0.6 }]}>
          <SymbolView name="gearshape.fill" tintColor={colors.textMuted} size={22} />
        </Pressable>
      }>
      {/* The Keeper's tour points at the tally: how many, and how rare. */}
      <View ref={collectionRef} collapsable={false} style={styles.summary}>
        <View style={styles.countRow}>
          <Text style={[styles.count, { color: classInfo.color }]}>{collection.unlockedCount}</Text>
          <Text style={styles.of}>/ {total} heroes woken</Text>
          {standing?.value != null && <Text style={styles.value}>{standing.value.toLocaleString()} value</Text>}
        </View>
        <XpBar fill={total > 0 ? collection.unlockedCount / total : 0} color={classInfo.color} height={10} />
        <View style={styles.tally}>
          {RARITIES.map((r) => (
            <RarityTally key={r} rarity={r} entries={collection.entries} />
          ))}
        </View>
      </View>
      <CollectionGrid entries={collection.entries} />
      <Lore />
    </Screen>
  );
}

/**
 * The story so far, folded away under the heroes: the Kingdom's lore scroll
 * (what people in the Other World have told you, gaps left blank) and the
 * memories you've seen.
 */
function Lore() {
  const heard = useWorldStore((s) => s.heard);
  const memories = useWorldStore((s) => s.memories);
  const [open, setOpen] = useState(false);
  const { found, total } = taleProgress(TALE, heard);
  return (
    <View style={styles.lore}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Lore, the story so far. ${found} of ${total} found`}
        onPress={() => {
          haptics.tap();
          setOpen((o) => !o);
        }}
        style={({ pressed }) => [styles.loreRow, pressed && { opacity: 0.7 }]}>
        <View style={styles.loreText}>
          <Text style={styles.loreTitle}>Lore</Text>
          <Text style={styles.loreHint}>
            The story so far · {found} of {total} found
          </Text>
        </View>
        <SymbolView name={open ? 'chevron.up' : 'chevron.down'} tintColor={colors.textFaint} size={14} weight="semibold" />
      </Pressable>
      {open && (
        <View style={styles.scrolls}>
          <LoreScroll heard={heard} />
          <MemoryScroll seen={memories} />
        </View>
      )}
    </View>
  );
}

function RarityTally({ rarity, entries }: { rarity: Rarity; entries: CollectionEntry[] }) {
  const tier = entries.filter((e) => e.companion.rarity === rarity);
  if (tier.length === 0) return null;
  const woken = tier.filter((e) => e.unlocked).length;
  const { name, color } = RARITY_TIERS[rarity];
  return (
    <View style={styles.tier} accessible accessibilityLabel={`${name}: ${woken} of ${tier.length}`}>
      <Text style={[styles.tierStars, { color }]}>{rarity}★</Text>
      <Text style={styles.tierCount}>
        {woken}/{tier.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { ...windowStyle, padding: spacing.lg, gap: spacing.sm },
  countRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  count: { fontFamily: fonts.bold, fontSize: fs(40), fontVariant: ['tabular-nums'] },
  of: { flex: 1, color: colors.textMuted, fontFamily: fonts.bold, fontSize: fs(16) },
  value: { color: colors.textMuted, fontFamily: fonts.bold, fontSize: fs(14), fontVariant: ['tabular-nums'] },
  tally: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  tier: { alignItems: 'center', gap: 2 },
  tierStars: { fontFamily: fonts.bold, fontSize: fs(16) },
  tierCount: { color: colors.text, fontFamily: fonts.bold, fontSize: fs(14), fontVariant: ['tabular-nums'] },
  lore: { ...windowStyle, overflow: 'hidden' },
  loreRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  loreText: { flex: 1, gap: 2 },
  loreTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: fs(22) },
  loreHint: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 14 },
  scrolls: { gap: spacing.md, paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  gear: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
