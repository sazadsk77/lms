const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export interface VideoUrlValidationResult {
  valid: boolean;
  reason?: string;
  isYouTube: boolean;
  isHttpOnly: boolean;
  normalizedUrl: string;
}

export function isYouTubeHostname(hostname: string): boolean {
  return YOUTUBE_HOSTS.has(hostname.toLowerCase());
}

export function extractYouTubeVideoId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  if (!isYouTubeHostname(host)) return null;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0];
    return seg && /^[a-zA-Z0-9_-]{6,}$/.test(seg) ? seg : null;
  }

  if (url.pathname === '/watch') {
    const v = url.searchParams.get('v');
    return v && /^[a-zA-Z0-9_-]{6,}$/.test(v) ? v : null;
  }

  const parts = url.pathname.split('/').filter(Boolean);
  if ((parts[0] === 'shorts' || parts[0] === 'embed') && parts[1]) {
    return /^[a-zA-Z0-9_-]{6,}$/.test(parts[1]) ? parts[1] : null;
  }

  return null;
}

export function validateSafeMediaUrl(rawUrl: string): VideoUrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      reason: 'URL is required.',
      isYouTube: false,
      isHttpOnly: false,
      normalizedUrl: '',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      reason: 'Enter a valid URL starting with https:// or http://.',
      isYouTube: false,
      isHttpOnly: false,
      normalizedUrl: trimmed,
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      reason: `Unsupported URL scheme (${parsed.protocol}). Only https:// and http:// are allowed.`,
      isYouTube: false,
      isHttpOnly: false,
      normalizedUrl: trimmed,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      reason: 'URLs with embedded credentials are not permitted.',
      isYouTube: false,
      isHttpOnly: false,
      normalizedUrl: trimmed,
    };
  }

  if (!parsed.hostname || !parsed.hostname.includes('.')) {
    return {
      valid: false,
      reason: 'URL must include a valid domain name.',
      isYouTube: false,
      isHttpOnly: false,
      normalizedUrl: trimmed,
    };
  }

  const isYouTube = isYouTubeHostname(parsed.hostname);
  if (isYouTube && !extractYouTubeVideoId(parsed)) {
    return {
      valid: false,
      reason: 'Enter a valid YouTube watch, youtu.be, shorts, or embed URL.',
      isYouTube: true,
      isHttpOnly: parsed.protocol === 'http:',
      normalizedUrl: trimmed,
    };
  }

  return {
    valid: true,
    isYouTube,
    isHttpOnly: parsed.protocol === 'http:',
    normalizedUrl: trimmed,
  };
}

/**
 * Converts a validated YouTube URL into a canonical privacy-enhanced embed URL.
 * Returns null for non-YouTube, deceptive, credentialed, or unsafe URLs.
 */
export function toYouTubeEmbedUrl(rawUrl: string): string | null {
  const checked = validateSafeMediaUrl(rawUrl);
  if (!checked.valid || !checked.isYouTube) return null;
  try {
    const parsed = new URL(checked.normalizedUrl);
    const id = extractYouTubeVideoId(parsed);
    return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0` : null;
  } catch {
    return null;
  }
}
