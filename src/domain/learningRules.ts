import { ALL_TOPICS, LEARNING_PATHS, TOPIC_MAP } from '../data/curriculum';
import type {
  MasteryState,
  Topic,
  TopicProgress,
  TopicStatus,
} from '../types/finacate';

/**
 * Pure financial-literacy progression and mastery rules.
 * Kept in one plain TypeScript file so both the UI context and automated tests
 * share a single, beginner-readable source of truth (and mirror backend/app/rules.py).
 */

/** A prerequisite is satisfied only when its comprehension quiz is passed at 60%+ (Proficient or Mastered). */
export function hasPassedTopicAssessment(
  prog: TopicProgress | undefined
): boolean {
  if (!prog) return false;
  return (
    (prog.mastery === 'proficient' || prog.mastery === 'mastered') &&
    prog.bestScorePercent !== null &&
    prog.bestScorePercent >= 60
  );
}

/**
 * Mastery Ladder:
 * - 85%+ -> 'mastered'
 * - 60%–84% -> 'proficient'
 * - <60% -> 'learning'
 * Never downgrades a previously earned 'proficient' or 'mastered' status on a lower retake.
 */
export function resolveNonDowngradingMastery(
  prevMastery: MasteryState | undefined,
  scorePercent: number
): MasteryState {
  if (prevMastery === 'mastered' || scorePercent >= 85) {
    return 'mastered';
  }
  if (prevMastery === 'proficient' || scorePercent >= 60) {
    return 'proficient';
  }
  return 'learning';
}

/**
 * Recursively computes which topics are unlocked across the entire 14-topic curriculum graph.
 * Every upstream ancestor in `prerequisiteTopicIds` must itself be unlocked AND passed (60%+).
 */
export function computeUnlockedMap(
  topicProgress: Record<string, TopicProgress>
): Record<string, boolean> {
  const memo: Record<string, boolean> = {};
  const visiting = new Set<string>();

  const checkUnlocked = (topicId: string): boolean => {
    if (topicId in memo) return memo[topicId];
    if (visiting.has(topicId)) return false;
    const topic = TOPIC_MAP[topicId];
    if (!topic) return false;
    if (topic.prerequisiteTopicIds.length === 0) {
      memo[topicId] = true;
      return true;
    }
    visiting.add(topicId);
    const unlocked = topic.prerequisiteTopicIds.every(
      (preId) =>
        checkUnlocked(preId) && hasPassedTopicAssessment(topicProgress[preId])
    );
    visiting.delete(topicId);
    memo[topicId] = unlocked;
    return unlocked;
  };

  for (const t of ALL_TOPICS) {
    checkUnlocked(t.id);
  }
  return memo;
}

/** Returns true if a topic's entire ancestor chain is unlocked and the topic itself has passed (60%+). */
export function checkTopicChainComprehension(
  topicId: string,
  topicProgress: Record<string, TopicProgress>,
  unlockedMap: Record<string, boolean>
): boolean {
  return Boolean(
    unlockedMap[topicId] && hasPassedTopicAssessment(topicProgress[topicId])
  );
}

/** Returns the ordered list of upstream topics (including targetTopicId) that still need a 60%+ quiz pass. */
export function collectMissingPrerequisiteChain(
  targetTopicId: string,
  topicProgress: Record<string, TopicProgress>,
  unlockedMap: Record<string, boolean>
): Topic[] {
  const visited = new Set<string>();
  const orderedChain: Topic[] = [];

  const visit = (tid: string) => {
    if (visited.has(tid)) return;
    visited.add(tid);
    const topic = TOPIC_MAP[tid];
    if (!topic) return;
    for (const preId of topic.prerequisiteTopicIds) {
      visit(preId);
    }
    orderedChain.push(topic);
  };

  visit(targetTopicId);

  return orderedChain.filter(
    (t) => !checkTopicChainComprehension(t.id, topicProgress, unlockedMap)
  );
}

/** Maps raw topic progress + unlock flag to the 5 visual roadmap statuses. */
export function getTopicStatusFromProgress(
  topicId: string,
  topicProgress: Record<string, TopicProgress>,
  unlockedMap: Record<string, boolean>
): TopicStatus {
  if (!unlockedMap[topicId]) return 'locked';
  const p = topicProgress[topicId];
  if (!p) return 'available';
  if (p.mastery === 'mastered') return 'mastered';
  if (p.mastery === 'proficient') return 'completed';
  if (p.lessonStarted || p.lessonCompleted || p.attemptsCount > 0) {
    return 'in_progress';
  }
  return 'available';
}

/** Only unlocked, completed lessons currently at Proficient (60%–84%) qualify for Mastery review. */
export function isProficientReviewEligible(
  prog: TopicProgress | undefined,
  isUnlocked: boolean
): boolean {
  if (!isUnlocked || !prog || !prog.lessonCompleted) return false;
  if (prog.mastery !== 'proficient') return false;
  return (
    prog.bestScorePercent !== null &&
    prog.bestScorePercent >= 60 &&
    prog.bestScorePercent < 85
  );
}

/** Selects the next Proficient (60%–84%) topic to review toward 85%+ Mastery (pathway first, then all topics). */
export function resolveReviewCandidateTopic(
  assignedPathId: string,
  topicProgress: Record<string, TopicProgress>,
  unlockedMap: Record<string, boolean>
): Topic | null {
  const activePath =
    LEARNING_PATHS.find((lp) => lp.id === assignedPathId) ?? LEARNING_PATHS[0];

  for (const tid of activePath.requiredTopicIds) {
    const topic = TOPIC_MAP[tid];
    if (
      topic &&
      isProficientReviewEligible(topicProgress[tid], Boolean(unlockedMap[tid]))
    ) {
      return topic;
    }
  }

  for (const topic of ALL_TOPICS) {
    if (
      isProficientReviewEligible(
        topicProgress[topic.id],
        Boolean(unlockedMap[topic.id])
      )
    ) {
      return topic;
    }
  }

  return null;
}

/** Maps total student XP to Finacate's 4 capability levels. */
export function computeStudentLevelInfo(xp: number): {
  level: number;
  title: string;
  nextLevelXp: number;
  progressPercent: number;
} {
  if (xp < 400) {
    return {
      level: 1,
      title: 'Level 1 · Foundation Explorer',
      nextLevelXp: 400,
      progressPercent: Math.round((xp / 400) * 100),
    };
  }
  if (xp < 850) {
    return {
      level: 2,
      title: 'Level 2 · Cash-Flow Planner',
      nextLevelXp: 850,
      progressPercent: Math.round(((xp - 400) / 450) * 100),
    };
  }
  if (xp < 1400) {
    return {
      level: 3,
      title: 'Level 3 · Informed Allocator',
      nextLevelXp: 1400,
      progressPercent: Math.round(((xp - 850) / 550) * 100),
    };
  }
  return {
    level: 4,
    title: 'Level 4 · Financially Capable',
    nextLevelXp: 2000,
    progressPercent: Math.min(100, Math.round(((xp - 1400) / 600) * 100)),
  };
}
