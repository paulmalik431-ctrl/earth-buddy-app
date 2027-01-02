import type { Key } from './i18n';

const text = (error: unknown) => {
  if (typeof error === 'string') return error;
  const e = error as { name?: unknown; message?: unknown } | null;
  return `${typeof e?.name === 'string' ? e.name : ''} ${typeof e?.message === 'string' ? e.message : ''}`.trim();
};

const OFFLINE = /FunctionsFetchError|Failed to send a request|Network request failed|Failed to fetch|NetworkError|network error|timed? ?out|ECONN|ENOTFOUND/i;

/**
 * The message to show for a failed request, as a translation key. What the
 * server said is written in English for developers (and may use words the app
 * never shows), so it goes to the log, not the screen.
 */
export function errorKey(error: unknown): 'auth.network' | 'auth.genericError' {
  return OFFLINE.test(text(error)) ? 'auth.network' : 'auth.genericError';
}

/** The message for a tree photo the backend refused. */
export function proofErrorKey(error: unknown): Extract<Key, `prove.${string}` | 'auth.network'> {
  const message = text(error);
  if (OFFLINE.test(message)) return 'auth.network';
  if (/too far/i.test(message)) return 'prove.tooFar';
  if (/duplicate/i.test(message)) return 'prove.duplicate';
  if (/already/i.test(message)) return 'prove.alreadyDone';
  return 'prove.submitFail';
}
