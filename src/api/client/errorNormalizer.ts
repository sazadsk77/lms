import axios from 'axios';

export type ApiErrorCode =
  | 'CANCELED'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'BUSINESS_ERROR'
  | 'INVALID_RESPONSE'
  | 'UNKNOWN_ERROR';

export class ApiError extends Error {
  readonly status: number | null;
  readonly code: ApiErrorCode;
  readonly details: unknown;

  constructor(
    message: string,
    code: ApiErrorCode,
    status: number | null = null,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function mapHttpStatusToCode(status: number): ApiErrorCode {
  switch (status) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 422:
      return 'VALIDATION_ERROR';
    case 429:
      return 'RATE_LIMITED';
    default:
      return status >= 500 ? 'SERVER_ERROR' : 'UNKNOWN_ERROR';
  }
}

function extractMessageFromPayload(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const record = payload as Record<string, unknown>;
  if (typeof record.message === 'string' && record.message.trim().length > 0) {
    return record.message;
  }
  if (typeof record.error === 'string' && record.error.trim().length > 0) {
    return record.error;
  }
  return null;
}

/**
 * Checks whether a JSON response explicitly signals business-level failure
 * via either `success: false` or `Success: false` (documented PHP quirk).
 */
export function isBusinessFailurePayload(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  const record = payload as Record<string, unknown>;
  return record.success === false || record.Success === false;
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isCancel(error) || (error instanceof Error && error.name === 'CanceledError')) {
    return new ApiError('Request was canceled.', 'CANCELED', null);
  }

  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout')) {
      return new ApiError('The request timed out. Please try again.', 'TIMEOUT', null);
    }

    if (!error.response) {
      return new ApiError(
        'Unable to reach the server. Please check your network connection.',
        'NETWORK_ERROR',
        null,
      );
    }

    const { status, data } = error.response;
    const code = mapHttpStatusToCode(status);

    if (typeof data === 'string') {
      return new ApiError(
        status === 401
          ? 'Your session has expired or is unauthorized. Please sign in again.'
          : status === 403
            ? 'Access denied. You do not have permission to view this resource.'
            : status >= 500
              ? 'Server returned an unexpected response.'
              : 'Received an unexpected response format from the server.',
        status >= 500 || status === 401 || status === 403 ? code : 'INVALID_RESPONSE',
        status,
      );
    }

    const fallbackMessage =
      status === 401
        ? 'Your session has expired or is unauthorized. Please sign in again.'
        : status === 403
          ? 'Access denied. You do not have permission to view this resource.'
          : status >= 500
            ? `Server error (${status}). Please try again later.`
            : `Request failed with status ${status}.`;

    const message = extractMessageFromPayload(data) ?? fallbackMessage;
    return new ApiError(message, code, status, data);
  }

  if (error instanceof Error) {
    return new ApiError(error.message || 'An unexpected error occurred.', 'UNKNOWN_ERROR', null);
  }

  return new ApiError('An unexpected error occurred.', 'UNKNOWN_ERROR', null);
}
