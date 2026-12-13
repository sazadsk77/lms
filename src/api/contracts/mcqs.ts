import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export type McqOptionKey = 'A' | 'B' | 'C' | 'D';

export interface McqQuestionRecord {
  id: number;
  videoId: number | null;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string | null;
  optionD: string | null;
  correctOption: McqOptionKey | null;
  explanation: string | null;
}

export interface McqBankResult {
  mcqs: McqQuestionRecord[];
  questionIds: number[];
  totalBankCount: number | null;
  canManage: boolean;
  poolReset: boolean;
  malformedWarning: string | null;
}

export interface CreateMcqPayload {
  video_id: number;
  question: string;
  option_a: string;
  option_b: string;
  option_c?: string;
  option_d?: string;
  correct_option: McqOptionKey;
  explanation?: string;
  school_id?: number;
  teacher_id?: number;
}

export interface UpdateMcqPayload {
  mcq_id: number;
  question: string;
  option_a: string;
  option_b: string;
  option_c?: string;
  option_d?: string;
  correct_option: McqOptionKey;
  explanation?: string;
}

export interface DeleteVideoMcqsPayload {
  video_id: number;
  mcq_ids?: number[];
}

export interface McqMutationStatusResult {
  deletedCount: number | null;
  remainingCount: number | null;
  videoStatus: 'draft' | 'published' | 'unknown';
}

function toIntOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim().length > 0) {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toStringOrNull(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function normalizeCorrectOption(val: unknown): McqOptionKey | null {
  if (typeof val !== 'string') return null;
  const upper = val.trim().toUpperCase();
  if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D') {
    return upper;
  }
  return null;
}

export function parseMcqsResponse(raw: unknown, expectedVideoId: number): McqBankResult {
  const root = RecordSchema.safeParse(raw);
  const rawArr = Array.isArray(raw)
    ? raw
    : root.success && Array.isArray(root.data.mcqs)
      ? (root.data.mcqs as unknown[])
      : root.success && Array.isArray(root.data.questions)
        ? (root.data.questions as unknown[])
        : null;

  if (!rawArr) {
    return {
      mcqs: [],
      questionIds: [],
      totalBankCount: null,
      canManage: false,
      poolReset: false,
      malformedWarning: 'Unexpected MCQ response structure.',
    };
  }

  const mcqs: McqQuestionRecord[] = [];
  const seenIds = new Set<number>();
  let malformedWarning: string | null = null;

  for (const entry of rawArr) {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) continue;
    const r = parsed.data;
    const id = toIntOrNull(r.mcq_id ?? r.id);
    if (id === null) {
      malformedWarning = malformedWarning ?? 'Malformed MCQ record missing question identifier.';
      continue;
    }
    if (seenIds.has(id)) {
      malformedWarning = malformedWarning ?? `Duplicate MCQ identifier (${id}) detected.`;
      continue;
    }

    const videoId = toIntOrNull(r.video_id);
    if (videoId !== null && videoId !== expectedVideoId) {
      malformedWarning =
        malformedWarning ?? `Mismatched video identifier (${videoId}) on MCQ #${id}.`;
      continue;
    }

    const question = toStringOrNull(r.question);
    const optionA = toStringOrNull(r.option_a);
    const optionB = toStringOrNull(r.option_b);
    if (!question || !optionA || !optionB) {
      malformedWarning = malformedWarning ?? `MCQ #${id} is missing required question or options.`;
      continue;
    }

    const optionC = toStringOrNull(r.option_c);
    const optionD = toStringOrNull(r.option_d);
    const correctOption = normalizeCorrectOption(r.correct_option);
    if ((correctOption === 'C' && !optionC) || (correctOption === 'D' && !optionD)) {
      malformedWarning =
        malformedWarning ?? `MCQ #${id} references missing option ${correctOption}.`;
    }

    seenIds.add(id);
    mcqs.push({
      id,
      videoId: videoId ?? expectedVideoId,
      question,
      optionA,
      optionB,
      optionC,
      optionD,
      correctOption,
      explanation: toStringOrNull(r.explanation),
    });
  }

  const questionIds: number[] = [];
  if (root.success && Array.isArray(root.data.question_ids)) {
    root.data.question_ids.forEach((v) => {
      const n = toIntOrNull(v);
      if (n !== null) questionIds.push(n);
    });
  } else {
    mcqs.forEach((m) => questionIds.push(m.id));
  }

  const totalBankCount = root.success
    ? (toIntOrNull(root.data.total_bank_count ?? root.data.total) ?? mcqs.length)
    : mcqs.length;
  const canManage = root.success ? Boolean(root.data.can_manage) : false;
  const poolReset = root.success ? Boolean(root.data.pool_reset) : false;

  return {
    mcqs,
    questionIds,
    totalBankCount,
    canManage,
    poolReset,
    malformedWarning,
  };
}

export function parseMcqMutationStatusResponse(raw: unknown): McqMutationStatusResult {
  const root = RecordSchema.safeParse(raw);
  if (!root.success) {
    return { deletedCount: null, remainingCount: null, videoStatus: 'unknown' };
  }
  const d = root.data;
  const rawStatus = toStringOrNull(d.video_status ?? d.status)?.toLowerCase();
  const videoStatus: McqMutationStatusResult['videoStatus'] =
    rawStatus === 'published' ? 'published' : rawStatus === 'draft' ? 'draft' : 'unknown';

  return {
    deletedCount: toIntOrNull(d.deleted_count ?? d.deleted),
    remainingCount: toIntOrNull(d.remaining_count ?? d.remaining_mcq_count),
    videoStatus,
  };
}
