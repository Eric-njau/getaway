export type LoginScope = 'portal' | 'finance' | 'recovery';

export interface LoginRateLimitState {
  failedAttempts: number;
  lockedUntil: number;
  lastAttemptAt: number;
  isDeviceLocked12h: boolean;
}

export interface LoginLockoutStatus {
  isLocked: boolean;
  remainingMs: number;
  remainingSeconds: number;
  failedAttempts: number;
  isDeviceLocked12h: boolean;
  nextLockoutSeconds: number | null;
  message: string | null;
}

const STORAGE_PREFIX = 'vano_device_auth_guard_v1_';
const FIRST_LOCKOUT_MS = 60_000; // 3 failed attempts -> 60s
const DEVICE_LOCKOUT_MS = 12 * 60 * 60 * 1000; // 10+ failed attempts -> 12 hours
const MAX_STORED_ATTEMPTS = 25;

// In-memory fallback mirror so lockout persists during session even if storage is restricted
const memoryState = new Map<LoginScope, LoginRateLimitState>();

function defaultState(): LoginRateLimitState {
  return {
    failedAttempts: 0,
    lockedUntil: 0,
    lastAttemptAt: 0,
    isDeviceLocked12h: false,
  };
}

function getStorageKey(scope: LoginScope): string {
  return `${STORAGE_PREFIX}${scope}`;
}

export function computeLockoutDurationMs(failedAttempts: number): {
  durationMs: number;
  isDeviceLocked12h: boolean;
} {
  if (failedAttempts < 3) {
    return { durationMs: 0, isDeviceLocked12h: false };
  }
  if (failedAttempts >= 10) {
    return { durationMs: DEVICE_LOCKOUT_MS, isDeviceLocked12h: true };
  }
  // Attempt 3 -> 60s, Attempt 4 -> 120s, Attempt 5 -> 240s ... Attempt 9 -> 3840s
  const exponent = failedAttempts - 3;
  return {
    durationMs: FIRST_LOCKOUT_MS * Math.pow(2, exponent),
    isDeviceLocked12h: false,
  };
}

export function formatLockoutDuration(remainingMs: number): string {
  const totalSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

function readState(scope: LoginScope): LoginRateLimitState {
  const mem = memoryState.get(scope);
  if (typeof window === 'undefined') {
    return mem || defaultState();
  }

  try {
    const raw = window.localStorage.getItem(getStorageKey(scope));
    if (!raw) return mem || defaultState();
    const parsed = JSON.parse(raw) as Partial<LoginRateLimitState>;
    const normalized: LoginRateLimitState = {
      failedAttempts:
        typeof parsed.failedAttempts === 'number' &&
        Number.isFinite(parsed.failedAttempts) &&
        parsed.failedAttempts >= 0
          ? Math.min(MAX_STORED_ATTEMPTS, Math.floor(parsed.failedAttempts))
          : 0,
      lockedUntil:
        typeof parsed.lockedUntil === 'number' && Number.isFinite(parsed.lockedUntil)
          ? parsed.lockedUntil
          : 0,
      lastAttemptAt:
        typeof parsed.lastAttemptAt === 'number' && Number.isFinite(parsed.lastAttemptAt)
          ? parsed.lastAttemptAt
          : 0,
      isDeviceLocked12h: Boolean(parsed.isDeviceLocked12h),
    };

    // Use whichever state has the stronger active protection in case storage was cleared
    if (mem && mem.lockedUntil > normalized.lockedUntil) {
      return mem;
    }
    memoryState.set(scope, normalized);
    return normalized;
  } catch {
    return mem || defaultState();
  }
}

function writeState(scope: LoginScope, state: LoginRateLimitState): void {
  memoryState.set(scope, state);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(scope), JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode failures; memoryState still enforces during session
  }
}

export function getLoginLockoutStatus(
  scope: LoginScope,
  now: number = Date.now()
): LoginLockoutStatus {
  let state = readState(scope);

  // If a 12-hour device lockout has expired, reset attempts cleanly
  if (state.isDeviceLocked12h && state.lockedUntil > 0 && now >= state.lockedUntil) {
    state = defaultState();
    writeState(scope, state);
  }

  const remainingMs = Math.max(0, state.lockedUntil - now);
  const isLocked = remainingMs > 0;
  const remainingSeconds = isLocked ? Math.ceil(remainingMs / 1000) : 0;
  const next = computeLockoutDurationMs(state.failedAttempts + 1);

  let message: string | null = null;
  if (isLocked) {
    const formatted = formatLockoutDuration(remainingMs);
    if (state.isDeviceLocked12h) {
      message = `Device locked for 12 hours after ${state.failedAttempts} failed attempts. Try again in ${formatted}.`;
    } else {
      message = `Too many failed login attempts (${state.failedAttempts}). System locked for ${formatted}.`;
    }
  }

  return {
    isLocked,
    remainingMs,
    remainingSeconds,
    failedAttempts: state.failedAttempts,
    isDeviceLocked12h: state.isDeviceLocked12h && isLocked,
    nextLockoutSeconds: next.durationMs > 0 ? Math.ceil(next.durationMs / 1000) : null,
    message,
  };
}

export function recordFailedLoginAttempt(
  scope: LoginScope,
  now: number = Date.now()
): LoginLockoutStatus {
  const current = readState(scope);

  // Do not reset an active 12h lockout early
  if (current.isDeviceLocked12h && current.lockedUntil > now) {
    return getLoginLockoutStatus(scope, now);
  }

  const nextAttempts = Math.min(MAX_STORED_ATTEMPTS, current.failedAttempts + 1);
  const { durationMs, isDeviceLocked12h } = computeLockoutDurationMs(nextAttempts);

  const updated: LoginRateLimitState = {
    failedAttempts: nextAttempts,
    lockedUntil: durationMs > 0 ? now + durationMs : 0,
    lastAttemptAt: now,
    isDeviceLocked12h,
  };

  writeState(scope, updated);
  return getLoginLockoutStatus(scope, now);
}

export function resetLoginAttempts(scope: LoginScope): void {
  const clean = defaultState();
  memoryState.delete(scope);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getStorageKey(scope));
  } catch {
    // Ignore storage unavailability
  }
  memoryState.set(scope, clean);
}
