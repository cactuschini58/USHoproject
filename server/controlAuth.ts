import crypto from 'node:crypto';

export type ControlKeySource = 'env' | 'claimed' | 'unconfigured';

export interface ControlAuthStatus {
  configured: boolean;
  source: ControlKeySource;
}

export interface ControlTokenResult {
  ok: true;
  token: string;
  expiresAt: number;
  source: Exclude<ControlKeySource, 'unconfigured'>;
}

export interface ControlAuthFailure {
  ok: false;
  status: 400 | 401 | 409 | 429;
  code:
    | 'invalid_input'
    | 'already_configured'
    | 'setup_required'
    | 'invalid_code'
    | 'rate_limited';
  message: string;
  retryAfterSec?: number;
}

export type ControlAuthOutcome = ControlTokenResult | ControlAuthFailure;

export interface VerifiedSession {
  valid: true;
  jti: string;
  expiresAt: number;
}

export interface InvalidSession {
  valid: false;
}

export type SessionCheckResult = VerifiedSession | InvalidSession;

export interface ControlAuthOptions {
  getEnvAccessKey?: () => string | undefined;
  sessionSecret?: string;
  now?: () => number;
  tokenTtlMs?: number;
  maxAttempts?: number;
  windowMs?: number;
}

interface StoredClaimedCredential {
  saltHex: string;
  hashHex: string;
}

interface AttemptBucket {
  timestamps: number[];
}

const DEFAULT_TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const DEFAULT_MAX_ATTEMPTS = 8;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MIN_PASSCODE_LENGTH = 8;
const MAX_PASSCODE_LENGTH = 128;

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const digestA = sha256Buffer(a);
  const digestB = sha256Buffer(b);
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPasscodeScrypt(passcode: string, saltHex: string): string {
  return crypto.scryptSync(passcode, saltHex, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
}

function verifyPasscodeScrypt(passcode: string, stored: StoredClaimedCredential): boolean {
  const candidateHex = hashPasscodeScrypt(passcode, stored.saltHex);
  const candidateBuf = Buffer.from(candidateHex, 'hex');
  const storedBuf = Buffer.from(stored.hashHex, 'hex');
  if (candidateBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

export function createControlAuthService(options: ControlAuthOptions = {}) {
  const getEnvAccessKey =
    options.getEnvAccessKey ?? (() => process.env.CONTROL_ROOM_ACCESS_KEY);
  const now = options.now ?? (() => Date.now());
  const tokenTtlMs = options.tokenTtlMs ?? DEFAULT_TOKEN_TTL_MS;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;

  const signingKey: Buffer =
    options.sessionSecret && options.sessionSecret.trim().length >= 16
      ? sha256Buffer(options.sessionSecret.trim())
      : process.env.CONTROL_ROOM_SESSION_SECRET &&
          process.env.CONTROL_ROOM_SESSION_SECRET.trim().length >= 16
        ? sha256Buffer(process.env.CONTROL_ROOM_SESSION_SECRET.trim())
        : crypto.randomBytes(32);

  let claimedCredential: StoredClaimedCredential | null = null;
  const attemptsByClient = new Map<string, AttemptBucket>();
  const revokedTokens = new Map<string, number>();

  function readConfiguredEnvKey(): string | null {
    const raw = getEnvAccessKey();
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  function pruneRevokedTokens(currentMs: number): void {
    for (const [jti, expiresAt] of revokedTokens.entries()) {
      if (expiresAt <= currentMs) {
        revokedTokens.delete(jti);
      }
    }
  }

  function checkRateLimit(clientKey: string, currentMs: number): { allowed: boolean; retryAfterSec: number } {
    const bucket = attemptsByClient.get(clientKey);
    if (!bucket) return { allowed: true, retryAfterSec: 0 };

    const recent = bucket.timestamps.filter((ts) => currentMs - ts < windowMs);
    if (recent.length === 0) {
      attemptsByClient.delete(clientKey);
      return { allowed: true, retryAfterSec: 0 };
    }
    bucket.timestamps = recent;

    if (recent.length >= maxAttempts) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - currentMs) / 1000));
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  function recordFailedAttempt(clientKey: string, currentMs: number): void {
    const existing = attemptsByClient.get(clientKey);
    const recent = existing
      ? existing.timestamps.filter((ts) => currentMs - ts < windowMs)
      : [];
    recent.push(currentMs);
    attemptsByClient.set(clientKey, { timestamps: recent });
  }

  function clearFailedAttempts(clientKey: string): void {
    attemptsByClient.delete(clientKey);
  }

  function signToken(currentMs: number): { token: string; expiresAt: number } {
    const jti = crypto.randomBytes(16).toString('base64url');
    const expiresAt = currentMs + tokenTtlMs;
    const payload = JSON.stringify({
      jti,
      iat: currentMs,
      exp: expiresAt,
      scope: 'control_room',
    });
    const payloadB64 = Buffer.from(payload, 'utf8').toString('base64url');
    const signatureB64 = crypto
      .createHmac('sha256', signingKey)
      .update(payloadB64)
      .digest('base64url');
    return {
      token: `${payloadB64}.${signatureB64}`,
      expiresAt,
    };
  }

  function getStatus(): ControlAuthStatus {
    if (readConfiguredEnvKey() !== null) {
      return { configured: true, source: 'env' };
    }
    if (claimedCredential !== null) {
      return { configured: true, source: 'claimed' };
    }
    return { configured: false, source: 'unconfigured' };
  }

  function setupInitialPasscode(rawPasscode: unknown): ControlAuthOutcome {
    const currentMs = now();
    if (readConfiguredEnvKey() !== null || claimedCredential !== null) {
      return {
        ok: false,
        status: 409,
        code: 'already_configured',
        message: 'Access key is already configured.',
      };
    }

    if (typeof rawPasscode !== 'string') {
      return {
        ok: false,
        status: 400,
        code: 'invalid_input',
        message: 'Please provide a valid access key.',
      };
    }

    const trimmed = rawPasscode.trim();
    if (trimmed.length < MIN_PASSCODE_LENGTH || trimmed.length > MAX_PASSCODE_LENGTH) {
      return {
        ok: false,
        status: 400,
        code: 'invalid_input',
        message: `Access key must be between ${MIN_PASSCODE_LENGTH} and ${MAX_PASSCODE_LENGTH} characters.`,
      };
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPasscodeScrypt(trimmed, saltHex);
    claimedCredential = { saltHex, hashHex };

    const { token, expiresAt } = signToken(currentMs);
    return {
      ok: true,
      token,
      expiresAt,
      source: 'claimed',
    };
  }

  function verifyAndIssueToken(rawPasscode: unknown, clientKey: string): ControlAuthOutcome {
    const currentMs = now();
    const rate = checkRateLimit(clientKey, currentMs);
    if (!rate.allowed) {
      return {
        ok: false,
        status: 429,
        code: 'rate_limited',
        message: 'Too many failed attempts. Please wait before trying again.',
        retryAfterSec: rate.retryAfterSec,
      };
    }

    const envKey = readConfiguredEnvKey();
    if (envKey === null && claimedCredential === null) {
      return {
        ok: false,
        status: 409,
        code: 'setup_required',
        message: 'Access key has not been configured yet.',
      };
    }

    if (typeof rawPasscode !== 'string') {
      recordFailedAttempt(clientKey, currentMs);
      return {
        ok: false,
        status: 400,
        code: 'invalid_input',
        message: 'Please enter an access code.',
      };
    }

    const trimmed = rawPasscode.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_PASSCODE_LENGTH) {
      recordFailedAttempt(clientKey, currentMs);
      return {
        ok: false,
        status: 401,
        code: 'invalid_code',
        message: 'Invalid access code. Please try again.',
      };
    }

    // Configured environment secret always takes precedence over any first-run claimed hash
    const isMatch =
      envKey !== null
        ? timingSafeStringMatch(trimmed, envKey)
        : verifyPasscodeScrypt(trimmed, claimedCredential as StoredClaimedCredential);

    if (!isMatch) {
      recordFailedAttempt(clientKey, currentMs);
      return {
        ok: false,
        status: 401,
        code: 'invalid_code',
        message: 'Invalid access code. Please try again.',
      };
    }

    clearFailedAttempts(clientKey);
    const { token, expiresAt } = signToken(currentMs);
    return {
      ok: true,
      token,
      expiresAt,
      source: envKey !== null ? 'env' : 'claimed',
    };
  }

  function verifyBearerHeader(authHeader: string | undefined): SessionCheckResult {
    if (typeof authHeader !== 'string') return { valid: false };
    const match = /^Bearer\s+([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(authHeader.trim());
    if (!match) return { valid: false };

    const [, payloadB64, providedSigB64] = match;
    const expectedSigB64 = crypto
      .createHmac('sha256', signingKey)
      .update(payloadB64)
      .digest('base64url');

    const providedBuf = Buffer.from(providedSigB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSigB64, 'utf8');
    if (providedBuf.length !== expectedBuf.length) return { valid: false };
    if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return { valid: false };

    try {
      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
        jti?: unknown;
        exp?: unknown;
        scope?: unknown;
      };
      if (
        typeof parsed.jti !== 'string' ||
        typeof parsed.exp !== 'number' ||
        parsed.scope !== 'control_room'
      ) {
        return { valid: false };
      }

      const currentMs = now();
      pruneRevokedTokens(currentMs);

      if (parsed.exp <= currentMs) return { valid: false };
      if (revokedTokens.has(parsed.jti)) return { valid: false };

      return {
        valid: true,
        jti: parsed.jti,
        expiresAt: parsed.exp,
      };
    } catch {
      return { valid: false };
    }
  }

  function revokeBearerHeader(authHeader: string | undefined): boolean {
    const check = verifyBearerHeader(authHeader);
    if (!check.valid) return false;
    revokedTokens.set(check.jti, check.expiresAt);
    return true;
  }

  return {
    getStatus,
    setupInitialPasscode,
    verifyAndIssueToken,
    verifyBearerHeader,
    revokeBearerHeader,
  };
}
