export interface ZMember {
  member: string;
  score: number;
}

export interface ZRangeOptions {
  reverse?: boolean;
  by: 'score' | 'lex' | 'rank';
  limit?: {
    offset: number;
    count: number;
  };
}

export interface RedisClientLike {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<string | void>;
  del(...keys: string[]): Promise<void | number>;
  zAdd(key: string, ...members: ZMember[]): Promise<number>;
  zRange(
    key: string,
    start: number | string,
    stop: number | string,
    options?: ZRangeOptions
  ): Promise<Array<{ member: string; score: number }>>;
  zRem?(key: string, members: string[]): Promise<number>;
}

export const SAVE_KEY_PREFIX = 'sh:v4:save:';
export const LEADERBOARD_CASH_KEY = 'sh:v4:lb:cash';
export const MAX_SAVE_BYTES = 131072;
export const MAX_PLAUSIBLE_CASH = 1_000_000_000;

export interface SaveSummary {
  cash: number;
  episodesCompleted: number;
  collectionCount: number;
}

export interface StoredSaveEnvelope {
  state: string;
  updatedAt: number;
  username: string | null;
  lbMember?: string;
  peakCash?: number;
  summary: SaveSummary;
}

export interface LoadedUserSave {
  state: string | null;
  updatedAt: number | null;
  summary: SaveSummary | null;
}

export interface LeaderboardEntry {
  rank: number;
  member: string;
  cash: number;
}

export function saveKey(userId: string): string {
  return `${SAVE_KEY_PREFIX}${userId}`;
}

export function validateAndSummarizeSave(
  rawJson: string
): { ok: true; stateJson: string; summary: SaveSummary } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    return { ok: false, error: 'State payload must be a non-empty JSON string.' };
  }
  if (Buffer.byteLength(rawJson, 'utf8') > MAX_SAVE_BYTES) {
    return { ok: false, error: `State payload exceeds ${MAX_SAVE_BYTES} bytes.` };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'State payload is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'State payload must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  const hasV2Version = typeof obj.v === 'number' && Number.isFinite(obj.v);
  const hasV4Version = typeof obj.version === 'number' && Number.isFinite(obj.version);
  if (!hasV2Version && !hasV4Version) {
    return { ok: false, error: 'State payload is missing numeric version.' };
  }

  const cashNum = Number(obj.cash);
  if (!Number.isFinite(cashNum) || cashNum < 0 || cashNum > MAX_PLAUSIBLE_CASH) {
    return { ok: false, error: 'State payload has invalid cash value.' };
  }

  const epNum = Number(obj.totalEpisodes ?? obj.episodesCompleted ?? 0);
  if (!Number.isFinite(epNum) || epNum < 0) {
    return { ok: false, error: 'State payload has invalid episodes count.' };
  }

  let collectionCount = 0;
  if (obj.gallery !== undefined) {
    if (obj.gallery === null || typeof obj.gallery !== 'object' || Array.isArray(obj.gallery)) {
      return { ok: false, error: 'State payload has invalid gallery object.' };
    }
    collectionCount = Object.keys(obj.gallery as Record<string, unknown>).length;
  } else if (obj.collection !== undefined) {
    if (obj.collection === null || typeof obj.collection !== 'object' || Array.isArray(obj.collection)) {
      return { ok: false, error: 'State payload has invalid collection object.' };
    }
    collectionCount = Object.values(obj.collection as Record<string, unknown>).filter(
      (v) => v === 'S' || v === 'A'
    ).length;
  }

  const summary: SaveSummary = {
    cash: Math.round(cashNum),
    episodesCompleted: Math.floor(epNum),
    collectionCount,
  };

  return { ok: true, stateJson: rawJson, summary };
}

export async function loadUserSave(
  redis: RedisClientLike,
  userId: string
): Promise<LoadedUserSave> {
  const raw = await redis.get(saveKey(userId));
  if (!raw) {
    return { state: null, updatedAt: null, summary: null };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredSaveEnvelope> & Record<string, unknown>;
    if (parsed && typeof parsed.state === 'string') {
      const check = validateAndSummarizeSave(parsed.state);
      return {
        state: parsed.state,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : null,
        summary: parsed.summary ?? (check.ok ? check.summary : null),
      };
    }
    // Backwards compatibility if raw gameState JSON was stored directly
    const directCheck = validateAndSummarizeSave(raw);
    if (directCheck.ok) {
      return {
        state: raw,
        updatedAt: null,
        summary: directCheck.summary,
      };
    }
  } catch {
    // Corrupted entry treated as empty
  }

  return { state: null, updatedAt: null, summary: null };
}

export async function saveUserSave(
  redis: RedisClientLike,
  userId: string,
  username: string | null,
  rawJson: string
): Promise<
  | { ok: true; updatedAt: number; summary: SaveSummary }
  | { ok: false; error: string }
> {
  const check = validateAndSummarizeSave(rawJson);
  if (!check.ok) {
    return check;
  }

  let prevPeakCash = 0;
  try {
    const prevRaw = await redis.get(saveKey(userId));
    if (prevRaw) {
      const prevEnv = JSON.parse(prevRaw) as Partial<StoredSaveEnvelope>;
      prevPeakCash = Math.max(
        0,
        Number(prevEnv.peakCash) || 0,
        Number(prevEnv.summary?.cash) || 0
      );
    }
  } catch {
    // ignore corrupt previous envelope
  }

  const peakCash = Math.max(prevPeakCash, check.summary.cash);
  const updatedAt = Date.now();
  const lbMember = username && username.trim().length > 0 ? username.trim() : userId;
  const envelope: StoredSaveEnvelope = {
    state: check.stateJson,
    updatedAt,
    username: username ?? null,
    lbMember,
    peakCash,
    summary: check.summary,
  };

  await redis.set(saveKey(userId), JSON.stringify(envelope));

  if (peakCash > 0) {
    await redis.zAdd(LEADERBOARD_CASH_KEY, {
      member: lbMember,
      score: peakCash,
    });
  }

  return { ok: true, updatedAt, summary: check.summary };
}

export async function deleteUserSave(
  redis: RedisClientLike,
  userId: string,
  username?: string | null
): Promise<void> {
  let storedMember: string | undefined;
  if (typeof redis.zRem === 'function') {
    try {
      const raw = await redis.get(saveKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredSaveEnvelope>;
        storedMember = parsed.lbMember || parsed.username || undefined;
      }
    } catch {
      // ignore parse errors during cleanup
    }
  }

  await redis.del(saveKey(userId));

  if (typeof redis.zRem === 'function') {
    const candidates = Array.from(
      new Set([storedMember, username ?? undefined, userId].filter((x): x is string => Boolean(x)))
    );
    if (candidates.length > 0) {
      await redis.zRem(LEADERBOARD_CASH_KEY, candidates);
    }
  }
}

export async function getTopLeaderboard(
  redis: RedisClientLike,
  limit = 10
): Promise<LeaderboardEntry[]> {
  const count = Math.max(1, Math.min(50, Math.floor(limit)));
  const rows = await redis.zRange(LEADERBOARD_CASH_KEY, 0, count - 1, {
    by: 'rank',
    reverse: true,
  });

  return rows.map((row, idx) => ({
    rank: idx + 1,
    member: row.member,
    cash: Math.round(Number(row.score) || 0),
  }));
}
