export type StudentThemeId =
  | 'little-explorers'
  | 'curiosity-club'
  | 'discovery-hub'
  | 'knowledge-studio'
  | 'academic-pro'
  | 'neutral';

export interface ResolvedStudentTheme {
  themeId: StudentThemeId;
  classNumber: number | null;
}

const ROMAN_MAP: Record<string, number> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
};

function parseClassToken(token: string): number | null {
  const clean = token.trim().toLowerCase();
  if (!clean) return null;

  if (/^\d+$/.test(clean)) {
    const n = Number(clean);
    return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null;
  }

  return ROMAN_MAP[clean] ?? null;
}

/**
 * Extracts academic class number (1..10) from a student's class_name string.
 * Never assumes database class_id equals the academic class level.
 * Returns null if the class level is missing, ambiguous, out of range (1..10), or malformed.
 */
export function extractAcademicClassNumber(className: string | null | undefined): number | null {
  if (!className || typeof className !== 'string') return null;
  const trimmed = className.trim();
  if (!trimmed) return null;

  // 1. Prefer explicit academic prefixes/suffixes like "Class 5", "Grade IV", "8th Grade", "Std 10th"
  const prefixedMatches = Array.from(
    trimmed.matchAll(
      /\b(?:(?:class|grade|std|standard)\s*[:-]?\s*(\d{1,2}|[ivx]{1,4})(?:st|nd|rd|th)?|(\d{1,2})(?:st|nd|rd|th)\s*(?:class|grade|std|standard))\b/gi,
    ),
  );
  if (prefixedMatches.length > 0) {
    const parsed = prefixedMatches
      .map((m) => parseClassToken(m[1] ?? m[2] ?? ''))
      .filter((n): n is number => n !== null);
    const unique = new Set(parsed);
    if (unique.size === 1) {
      return parsed[0] ?? null;
    }
    // Ambiguous multiple distinct classes (e.g. "Class 1 & Class 9") -> fail safe to neutral
    return null;
  }

  // 2. Ordinal or standalone numeric/roman class labels (e.g. "5th", "8", "IX", "6 - A")
  const ordinalMatch = trimmed.match(/^\s*(\d{1,2})(?:st|nd|rd|th)?(?:\s*[-–/]\s*[a-z])?\s*$/i);
  if (ordinalMatch?.[1]) {
    return parseClassToken(ordinalMatch[1]);
  }

  const romanStandalone = trimmed.match(/^\s*([ivx]{1,4})(?:\s*[-–/]\s*[a-z])?\s*$/i);
  if (romanStandalone?.[1]) {
    return parseClassToken(romanStandalone[1]);
  }

  return null;
}

export function mapClassNumberToThemeId(classNumber: number | null): StudentThemeId {
  if (classNumber === null) return 'neutral';
  if (classNumber >= 1 && classNumber <= 2) return 'little-explorers';
  if (classNumber >= 3 && classNumber <= 4) return 'curiosity-club';
  if (classNumber >= 5 && classNumber <= 6) return 'discovery-hub';
  if (classNumber >= 7 && classNumber <= 8) return 'knowledge-studio';
  if (classNumber >= 9 && classNumber <= 10) return 'academic-pro';
  return 'neutral';
}

export function resolveStudentTheme(className: string | null | undefined): ResolvedStudentTheme {
  const classNumber = extractAcademicClassNumber(className);
  return {
    themeId: mapClassNumberToThemeId(classNumber),
    classNumber,
  };
}
