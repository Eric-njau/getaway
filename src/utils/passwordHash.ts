export interface HashedPasswordRecord {
  saltHex: string;
  hashHex: string;
  iterations: number;
}

const PBKDF2_ITERATIONS = 120_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Derives a salted PBKDF2-HMAC-SHA256 password hash using the browser Web Crypto API
 * so plaintext passwords are never stored in memory or client state.
 */
export async function hashPasswordPBKDF2(password: string): Promise<HashedPasswordRecord> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser environment.');
  }
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);

  const encoder = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return {
    saltHex: toHex(salt),
    hashHex: toHex(new Uint8Array(derivedBits)),
    iterations: PBKDF2_ITERATIONS,
  };
}

export async function verifyPasswordPBKDF2(
  password: string,
  record: HashedPasswordRecord
): Promise<boolean> {
  if (!globalThis.crypto?.subtle) return false;
  const salt = fromHex(record.saltHex);
  const encoder = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: record.iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  const candidateHex = toHex(new Uint8Array(derivedBits));
  return constantTimeEqualHex(candidateHex, record.hashHex);
}
