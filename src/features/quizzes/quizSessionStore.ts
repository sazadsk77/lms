const quizExclusionStore = new Map<string, number[]>();

function makeKey(userId: number | null, videoId: number): string {
  return `${userId ?? 'anon'}:${videoId}`;
}

export function getQuizExcludeIds(userId: number | null, videoId: number): number[] {
  return [...(quizExclusionStore.get(makeKey(userId, videoId)) ?? [])];
}

export function recordQuizDraw(
  userId: number | null,
  videoId: number,
  returnedIds: readonly number[],
  poolReset: boolean,
): number[] {
  const key = makeKey(userId, videoId);
  if (poolReset) {
    const fresh = Array.from(new Set(returnedIds));
    quizExclusionStore.set(key, fresh);
    return [...fresh];
  }
  const existing = quizExclusionStore.get(key) ?? [];
  const merged = Array.from(new Set([...existing, ...returnedIds]));
  quizExclusionStore.set(key, merged);
  return [...merged];
}

export function clearQuizSession(userId: number | null, videoId: number): void {
  quizExclusionStore.delete(makeKey(userId, videoId));
}

export function clearAllQuizSessions(): void {
  quizExclusionStore.clear();
}
