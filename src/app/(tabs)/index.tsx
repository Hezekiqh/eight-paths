import { router, useIsFocused } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { playSound } from '@/audio';
import { haptics } from '@/haptics';
import { HomePager } from '@/components/home/home-pager';
import { WorldCard } from '@/components/home/world-card';
import { PlayerCard } from '@/components/player-card';
import { QuestCard } from '@/components/quest-card';
import { RadarCard } from '@/components/radar/radar-card';
import { Screen } from '@/components/screen';
import { InfoButton } from '@/components/info-button';
import { SettingsRow } from '@/components/settings-row';
import { SurveyPrompt } from '@/components/survey-prompt';
import { WrapUpCard } from '@/components/wrap-up-card';
import { TUTORIAL_QUEST_ID, type Dimension, type XpGain } from '@/game';
import { LevelUp } from '@/components/level-up';
import { XpBanner } from '@/components/xp-banner';
import { useGameStore, type Milestone } from '@/store';
import { useSession } from '@/store/session';
import { useClassInfo, usePlayer, useToday, useTodayQuests, useTutorialQuest } from '@/store/hooks';
import { caps, colors, fonts, fs, ls, radius, spacing, windowStyle } from '@/theme';
import type { CharacterId } from '@/story/companions';
import { useTour, useTourScroller, useTourTarget } from '@/tutorial/tour';
import { useStanding } from '@/social/use-standing';
import { DAILY_RESTORE_CAP, HP_PER_HABIT, MAX_HP } from '@/game/regulator';
import { useHp, useRegulatorActive } from '@/regulator/hooks';

/** Lets Home appear before a quest marked done from a notification celebrates. */
const DONE_ACTION_DELAY_MS = 600;

type Banner = {
  key: string;
  dimension: Dimension;
  gain: XpGain;
  milestone: Milestone | null;
  hp: { before: number; after: number } | null;
};

export default function HomeScreen() {
  const today = useToday();

  const player = usePlayer();
  const classInfo = useClassInfo();
  const tutorial = useTutorialQuest(today);
  const quests = useTodayQuests(today);
  const toggleQuest = useGameStore((s) => s.toggleQuest);
  const completeTutorial = useGameStore((s) => s.completeTutorial);
  const setKeeperHold = useSession((s) => s.setKeeperHold);
  const regulatorOn = useRegulatorActive();
  const { hp, todayRestore } = useHp(today);

  const [banner, setBanner] = useState<Banner | null>(null);
  const [levelUp, setLevelUp] = useState<{ characterId: CharacterId; level: number } | null>(null);
  const [wrapUpPending, setWrapUpPending] = useState(false);
  const [wrapUpVisible, setWrapUpVisible] = useState(false);

  const scroller = useTourScroller();
  const addRef = useTourTarget('add-quest', scroller);
  const radarRef = useTourTarget('radar', scroller);
  const questRef = useTourTarget('first-quest', scroller);
  const worldRef = useTourTarget('step-outside', scroller);
  const standing = useStanding();
  const focused = useIsFocused();
  const introDone = useSession((s) => s.introDone);
  const tourDue = useTour((s) => s.ready && !s.done && !s.running);
  const beginTour = useTour((s) => s.begin);
  // The Keeper's tour starts as soon as the player has a name (and the screen is quiet), and walks
  // them through their first habit and the tabs from above them (see KeeperTour in the tabs layout).
  const touring =
    tourDue && introDone && focused && !!player && !wrapUpPending && !wrapUpVisible && !banner && !levelUp;
  useEffect(() => {
    if (touring) beginTour();
  }, [touring, beginTour]);

  const onToggle = (questId: string) => {
    // What this habit gives back to the Dopamine Baseline (HP) bar, from the bar as it stands before it (see hpEvents):
    // a habit's worth, up to the day's limit and never past full.
    const hpGain = regulatorOn ? Math.max(0, Math.min(HP_PER_HABIT, DAILY_RESTORE_CAP - todayRestore, MAX_HP - hp)) : 0;
    const outcome = toggleQuest(questId, today);
    if (outcome.kind === 'completed') {
      // Path and character level-ups buzz; a plain habit nudges.
      if (outcome.gain.leveledUp || outcome.characterLeveledUp) haptics.success();
      else haptics.nudge();
      // A companion's level-up plays its own fanfare over the top.
      const leveled = outcome.gain.leveledUp;
      // Your character on Home does a victory dance for it.
      if (leveled) useSession.getState().celebrate(today);
      playSound(leveled && !outcome.characterLevelUp ? 'levelUp' : 'quest');
      setBanner({
        key: outcome.completionId,
        dimension: outcome.dimension,
        gain: outcome.gain,
        milestone: outcome.milestone,
        hp: hpGain > 0 ? { before: hp, after: hp + hpGain } : null,
      });
      // Only for someone already awake: the first habit levels Quill before they've even hatched.
      const levelled = outcome.characterLevelUp;
      if (levelled && (useGameStore.getState().owned?.[levelled.characterId] ?? 0) > 0) setLevelUp(levelled);
      if (questId === TUTORIAL_QUEST_ID) {
        completeTutorial();
        // In the tour, the Keeper says it himself; otherwise the wrap-up card does, and he waits for it.
        if (!useTour.getState().running) {
          setWrapUpPending(true);
          setKeeperHold(true);
        }
      }
    } else if (outcome.kind === 'undone') {
      haptics.select();
      setBanner(null);
    }
  };

  const closeLevelUp = useCallback(() => setLevelUp(null), []);

  // "Done" on one of the Keeper's calls: complete it here, once the intro is over
  // and the screen has settled, so it gets the same banner and level-ups as a tap.
  // Never undoes a quest that's already done.
  const pendingQuest = useSession((s) => s.pendingQuest);
  const toggleRef = useRef(onToggle);
  useEffect(() => {
    toggleRef.current = onToggle;
  });
  useEffect(() => {
    if (!pendingQuest || !introDone) return;
    const timer = setTimeout(() => {
      useSession.setState({ pendingQuest: null });
      const { quests, completions } = useGameStore.getState();
      const quest = quests.find((q) => q.id === pendingQuest && q.active);
      const done = completions.some((c) => c.questId === pendingQuest && c.date === today);
      if (quest && !done) toggleRef.current(quest.id);
    }, DONE_ACTION_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pendingQuest, introDone, today]);

  const onBannerDone = () => {
    setBanner(null);
    if (wrapUpPending) {
      setWrapUpPending(false);
      setWrapUpVisible(true);
    }
  };

  if (!player || !classInfo) return null;
  return (
    <View style={styles.flex}>
      <Screen
        title="Home"
        scrollRef={scroller.ref}
        onScroll={scroller.onScroll}
        action={
          standing ? (
            <Text
              style={[styles.rank, { color: classInfo.color }]}
              accessibilityLabel={`Collection Ranking ${standing.rank ? standing.rank : 'over 100'}`}>
              CR {standing.rank ? `#${standing.rank}` : '100+'}
            </Text>
          ) : undefined
        }>
        {tutorial ? (
          <View style={styles.tutorial}>
            <View ref={questRef} collapsable={false}>
              <QuestCard view={tutorial} pinned onPress={() => onToggle(tutorial.quest.id)} />
            </View>
            {/* The eight Paths, still empty: the Keeper's tour shows it off before the first habit. */}
            <View ref={radarRef} collapsable={false}>
              <RadarCard today={today} classInfo={classInfo} />
            </View>
          </View>
        ) : (
          <>
            {/* With the Dopamine Regulator on: the Dopamine Baseline (HP) bar. */}
            <PlayerCard today={today} />
            <SurveyPrompt today={today} />
            {/* Swipe between your hero's mood, the eight-Path web and your top ten habits. */}
            <View ref={radarRef} collapsable={false}>
              <HomePager today={today} classInfo={classInfo} />
            </View>
            {/* The way into the game; the Keeper's tour ends here. */}
            <WorldCard today={today} tourRef={worldRef} />
          </>
        )}
        {!tutorial && quests.length > 1 && (
          <View style={styles.listHeader}>
            <View style={styles.listTitleRow}>
              <Text style={styles.listTitle}>{caps('Habits')}</Text>
              <InfoButton
                title="Habits"
                text="Tap a habit to mark it done. Hold it to see its stats, or to skip it today."
                size={14}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reorder quests"
              onPress={() => {
                haptics.tap();
                router.push('/reorder-quests');
              }}
              hitSlop={12}
              style={({ pressed }) => [styles.reorder, pressed && { opacity: 0.6 }]}>
              <SymbolView name="arrow.up.arrow.down" tintColor={classInfo.color} size={15} />
              <Text style={[styles.reorderText, { color: classInfo.color }]}>Reorder</Text>
            </Pressable>
          </View>
        )}
        {!tutorial && quests.length === 0 && (
          <Text style={styles.hint}>Nothing due today.</Text>
        )}
        {!tutorial &&
          quests.map((view, q) => (
            <View key={view.quest.id} ref={q === 0 ? questRef : undefined} collapsable={false}>
              <QuestCard
                view={view}
                showPath
                onPress={() => onToggle(view.quest.id)}
                onHold={() => {
                  haptics.tap();
                  router.push({ pathname: '/habit/[id]', params: { id: view.quest.id } });
                }}
              />
            </View>
          ))}
        {/* Always here: the Keeper's tour points at it before the first habit too. */}
        <Pressable
          ref={addRef}
          accessibilityRole="button"
          onPress={() => {
            haptics.tap();
            router.push('/quest-editor');
          }}
          style={({ pressed }) => [styles.add, { backgroundColor: classInfo.color }, pressed && { opacity: 0.85 }]}>
          <SymbolView name="plus" tintColor={colors.card} size={16} weight="bold" />
          <Text style={[styles.addText, { color: colors.card }]}>{caps('New habit')}</Text>
        </Pressable>
        {!tutorial && (
          <View style={styles.manage}>
            <SettingsRow
              icon="script"
              iconColor={classInfo.color}
              title="All habits"
              onPress={() => router.push('/all-quests')}
            />
          </View>
        )}
      </Screen>
      {levelUp && <LevelUp {...levelUp} onDone={closeLevelUp} />}
      {banner && (
        <XpBanner
          key={banner.key}
          dimension={banner.dimension}
          gain={banner.gain}
          milestone={banner.milestone}
          hp={banner.hp}
          onDone={onBannerDone}
        />
      )}
      <WrapUpCard
        visible={wrapUpVisible}
        info={classInfo}
        onClose={() => {
          setWrapUpVisible(false);
          setKeeperHold(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  // New habit: full width under the list, where the thumb already is.
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.lg,
    marginTop: spacing.xs,
  },
  addText: { fontFamily: fonts.semibold, fontSize: fs(20), letterSpacing: ls(1) },
  rank: { fontSize: fs(18), fontFamily: fonts.bold, fontVariant: ['tabular-nums'] },
  manage: { ...windowStyle },
  tutorial: { gap: spacing.md },
  hint: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  listTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  listTitle: { color: colors.textMuted, fontSize: fs(16), fontFamily: fonts.bold, letterSpacing: ls(1.2) },
  reorder: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reorderText: { fontFamily: fonts.bold, fontSize: fs(15) },
});
